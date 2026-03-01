const LAT = 61.4991;
const LON = 23.7871;
const TZ = "Europe/Helsinki";
const API_BASE = "https://api.open-meteo.com/v1/forecast";

let store = {
    currentView: 'view-1',
    timespans: {
        'view-2': '1w',
        'view-3': '1w'
    },
    v1Options: {
        measurement: 'temperature_2m',
        startDate: null,
        endDate: null
    },
    charts: {
        view1: null,
        view2: null,
        view3: null
    }
};

const DAYS_BY_SPAN = {
    '24h': 1,
    '48h': 2,
    '72h': 3,
    '1w': 7,
    '1m': 30
};

const METRIC_CONFIG = {
    'temperature_2m': { label: 'Temperature (°C)', color: 'rgba(239, 68, 68, 1)' },
    'rain':           { label: 'Rain (mm)',         color: 'rgba(56, 189, 248, 1)' },
    'wind_speed_10m': { label: 'Wind Speed (km/h)', color: 'rgba(167, 139, 250, 1)' }
};

document.addEventListener('DOMContentLoaded', () => {
    initNavigation();
    initDateBadge();
    initInteractions();

    const currentDate = new Date();
    let weekAgo = new Date();
    weekAgo.setDate(currentDate.getDate() - 7);

    document.getElementById('v1-start-date').value = weekAgo.toISOString().split('T')[0];
    document.getElementById('v1-end-date').value = currentDate.toISOString().split('T')[0];

    loadView1();
    loadView2();
    loadView3();
});

function updateDateBadge() {
    let currentTime = new Date();
    const dateFormat = { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' };
    document.getElementById('current-date-badge').textContent = currentTime.toLocaleString('en-US', dateFormat);
}

function initDateBadge() {
    updateDateBadge();
    setInterval(updateDateBadge, 60000);
}

function initNavigation() {
    const navLinks = document.querySelectorAll('.nav-item');
    navLinks.forEach(link => {
        link.addEventListener('click', () => {
            navLinks.forEach(el => el.classList.remove('active'));
            document.querySelectorAll('.view-section').forEach(sec => sec.classList.remove('active'));

            link.classList.add('active');
            const viewId = link.getAttribute('data-target');
            document.getElementById(viewId).classList.add('active');
            store.currentView = viewId;
        });
    });
}

function initInteractions() {
    document.querySelectorAll('.timespan-select').forEach(sel => {
        sel.addEventListener('change', (e) => {
            let panelId = e.target.getAttribute('data-view');
            store.timespans[panelId] = e.target.value;

            if (panelId === 'view-2') loadView2();
            else if (panelId === 'view-3') loadView3();
        });
    });

    document.getElementById('v1-update-btn').addEventListener('click', () => {
        store.v1Options.measurement = document.getElementById('v1-measure-select').value;
        store.v1Options.startDate = document.getElementById('v1-start-date').value;
        store.v1Options.endDate = document.getElementById('v1-end-date').value;
        loadView1();
    });
}

function buildApiUrl(metric, pastDays, forecastDays, fromDate, toDate) {
    let paramStr = Array.isArray(metric) ? metric.join(',') : metric;
    let apiUrl = `${API_BASE}?latitude=${LAT}&longitude=${LON}&hourly=${paramStr}&timezone=${encodeURIComponent(TZ)}`;

    if (fromDate && toDate) {
        apiUrl += `&start_date=${fromDate}&end_date=${toDate}`;
    } else {
        apiUrl += `&past_days=${pastDays || 1}&forecast_days=${forecastDays || 0}`;
    }
    return apiUrl;
}

function formatTime(isoStr) {
    let dt = new Date(isoStr);
    return dt.toLocaleDateString('en-GB') + ' ' + dt.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

function renderChart(canvasId, chartKey, xLabels, dataPoints, label, color) {
    let canvas = document.getElementById(canvasId).getContext('2d');

    if (store.charts[chartKey]) {
        store.charts[chartKey].destroy();
    }

    let fillGradient = canvas.createLinearGradient(0, 0, 0, 400);
    fillGradient.addColorStop(0, color);
    fillGradient.addColorStop(1, 'rgba(0,0,0,0)');

    store.charts[chartKey] = new Chart(canvas, {
        type: 'line',
        data: {
            labels: xLabels,
            datasets: [{
                label: label,
                data: dataPoints,
                borderColor: color,
                backgroundColor: fillGradient,
                borderWidth: 2,
                fill: true,
                pointRadius: 0,
                pointHoverRadius: 6,
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
                mode: 'index',
                intersect: false,
            },
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: 'rgba(255, 255, 255, 0.97)',
                    titleColor: '#0f172a',
                    bodyColor: '#0f172a',
                    borderColor: 'rgba(0,0,0,0.1)',
                    borderWidth: 1,
                    padding: 12
                }
            },
            scales: {
                x: {
                    grid: { color: 'rgba(0,0,0,0.06)' },
                    ticks: { color: '#64748b', maxTicksLimit: 8 }
                },
                y: {
                    grid: { color: 'rgba(0,0,0,0.06)' },
                    ticks: { color: '#64748b' }
                }
            }
        }
    });
}

function renderStatsBlock(elId, values, unit) {
    let el = document.getElementById(elId);
    if (!el) return;

    let avg = calculateMean(values);
    let med = calculateMedian(values);
    let modeVal = calculateMode(values);
    let spread = calculateRange(values);
    let deviation = calculateStandardDeviation(values);
    let bounds = calculateMinMax(values);

    el.innerHTML = `
        <div class="stat-card stat-mean">
            <span class="stat-label">Mean</span>
            <div><span class="stat-value">${avg}</span><span class="stat-unit">${unit}</span></div>
        </div>
        <div class="stat-card stat-median">
            <span class="stat-label">Median</span>
            <div><span class="stat-value">${med}</span><span class="stat-unit">${unit}</span></div>
        </div>
        <div class="stat-card stat-mode">
            <span class="stat-label">Mode</span>
            <div><span class="stat-value">${modeVal}</span><span class="stat-unit">${unit}</span></div>
        </div>
        <div class="stat-card stat-range">
            <span class="stat-label">Range</span>
            <div><span class="stat-value">${spread}</span><span class="stat-unit">${unit}</span></div>
        </div>
        <div class="stat-card stat-std">
            <span class="stat-label">Std Dev</span>
            <div><span class="stat-value">${deviation}</span><span class="stat-unit">${unit}</span></div>
        </div>
        <div class="stat-card stat-minmax">
            <span class="stat-label">Min / Max</span>
            <div><span class="stat-value">${bounds.min} / ${bounds.max}</span><span class="stat-unit">${unit}</span></div>
        </div>
    `;
}

async function loadView1() {
    let tbody = document.querySelector('#view1-table tbody');
    let metric = store.v1Options.measurement;

    let fromDate = store.v1Options.startDate || document.getElementById('v1-start-date').value;
    let toDate = store.v1Options.endDate || document.getElementById('v1-end-date').value;

    let apiUrl;
    if (fromDate && toDate) {
        apiUrl = buildApiUrl(metric, null, null, fromDate, toDate);
    } else {
        apiUrl = buildApiUrl(metric, 7, 0);
    }

    tbody.innerHTML = '<tr><td colspan="2" class="empty-state"><div class="loader"></div> Loading...</td></tr>';

    try {
        let res = await fetch(apiUrl);
        let payload = await res.json();

        let times = payload.hourly.time;
        let vals = payload.hourly[metric];

        let lastTimes = times.slice(-20);
        let lastVals = vals.slice(-20);

        let metricInfo = METRIC_CONFIG[metric];
        document.querySelector('#view1-table thead th:nth-child(2)').textContent = metricInfo.label;

        tbody.innerHTML = '';
        for (let i = 0; i < lastTimes.length; i++) {
            let tr = document.createElement('tr');
            tr.innerHTML = `<td>${formatTime(lastTimes[i])}</td><td><strong>${lastVals[i]}</strong></td>`;
            tbody.appendChild(tr);
        }

        let xLabels = times.map(t => {
            let dt = new Date(t);
            return `${dt.getDate()}/${dt.getMonth() + 1} ${dt.getHours()}:00`;
        });
        renderChart('view1Chart', 'view1', xLabels, vals, metricInfo.label, metricInfo.color);

    } catch (error) {
        console.error("View 1 error:", error);
        tbody.innerHTML = '<tr><td colspan="2" class="empty-state">Failed to load data.</td></tr>';
    }
}

async function loadView2() {
    let tbody = document.querySelector('#view2-table tbody');
    tbody.innerHTML = '<tr><td colspan="2" class="empty-state"><div class="loader"></div> Loading...</td></tr>';

    let span = store.timespans['view-2'];
    let days = DAYS_BY_SPAN[span] || 7;

    try {
        let apiUrl = buildApiUrl('rain', days, 0);
        let res = await fetch(apiUrl);
        let payload = await res.json();

        let times = payload.hourly.time;
        let rainfall = payload.hourly.rain;

        let lastTimes = times.slice(-20);
        let lastRain = rainfall.slice(-20);

        tbody.innerHTML = '';
        for (let i = 0; i < lastTimes.length; i++) {
            let tr = document.createElement('tr');
            tr.innerHTML = `<td>${formatTime(lastTimes[i])}</td><td><strong>${lastRain[i]} mm</strong></td>`;
            tbody.appendChild(tr);
        }

        let xLabels = times.map(t => {
            let dt = new Date(t);
            if (days > 3) return `${dt.getDate()}/${dt.getMonth() + 1}`;
            return `${dt.getDate()}/${dt.getMonth() + 1} ${dt.getHours()}:00`;
        });
        renderChart('view2Chart', 'view2', xLabels, rainfall, 'Rain (mm)', 'rgba(56, 189, 248, 1)');

        renderStatsBlock('v2-stats', rainfall, 'mm');

    } catch (error) {
        console.error("View 2 error:", error);
        tbody.innerHTML = '<tr><td colspan="2" class="empty-state">Failed to load data.</td></tr>';
    }
}

async function loadView3() {
    let tbody = document.querySelector('#view3-table tbody');
    tbody.innerHTML = '<tr><td colspan="2" class="empty-state"><div class="loader"></div> Loading...</td></tr>';

    let span = store.timespans['view-3'];
    let days = DAYS_BY_SPAN[span] || 7;

    try {
        let apiUrl = buildApiUrl('wind_speed_10m', days, 0);
        let res = await fetch(apiUrl);
        let payload = await res.json();

        let times = payload.hourly.time;
        let windSpeed = payload.hourly.wind_speed_10m;

        let lastTimes = times.slice(-20);
        let lastWind = windSpeed.slice(-20);

        tbody.innerHTML = '';
        for (let i = 0; i < lastTimes.length; i++) {
            let tr = document.createElement('tr');
            tr.innerHTML = `<td>${formatTime(lastTimes[i])}</td><td><strong>${lastWind[i]} km/h</strong></td>`;
            tbody.appendChild(tr);
        }

        let xLabels = times.map(t => {
            let dt = new Date(t);
            if (days > 3) return `${dt.getDate()}/${dt.getMonth() + 1}`;
            return `${dt.getDate()}/${dt.getMonth() + 1} ${dt.getHours()}:00`;
        });
        renderChart('view3Chart', 'view3', xLabels, windSpeed, 'Wind Speed (km/h)', 'rgba(167, 139, 250, 1)');

        renderStatsBlock('v3-stats', windSpeed, 'km/h');

    } catch (error) {
        console.error("View 3 error:", error);
        tbody.innerHTML = '<tr><td colspan="2" class="empty-state">Failed to load data.</td></tr>';
    }
}
