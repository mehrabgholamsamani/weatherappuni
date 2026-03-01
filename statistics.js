function calculateMean(nums) {
    if (!nums || nums.length === 0) return 'N/A';
    let runningSum = nums.reduce((acc, val) => acc + val, 0);
    return (runningSum / nums.length).toFixed(2);
}

function calculateMedian(nums) {
    if (!nums || nums.length === 0) return 'N/A';
    let ordered = [...nums].sort((a, b) => a - b);
    let pivot = Math.floor(ordered.length / 2);

    if (ordered.length % 2 === 0) {
        return ((ordered[pivot - 1] + ordered[pivot]) / 2).toFixed(2);
    }
    return ordered[pivot].toFixed(2);
}

function calculateMode(nums) {
    if (!nums || nums.length === 0) return 'N/A';

    let tally = {};
    let peak = 0;
    let winner = null;

    nums.forEach(val => {
        let bucket = Number(val).toFixed(1);
        tally[bucket] = (tally[bucket] || 0) + 1;

        if (tally[bucket] > peak) {
            peak = tally[bucket];
            winner = bucket;
        }
    });

    return winner;
}

function calculateRange(nums) {
    if (!nums || nums.length === 0) return 'N/A';
    return (Math.max(...nums) - Math.min(...nums)).toFixed(2);
}

function calculateStandardDeviation(nums) {
    if (!nums || nums.length === 0) return 'N/A';
    let avg = Number(calculateMean(nums));
    let deltas = nums.map(val => Math.pow(val - avg, 2));
    let variance = deltas.reduce((a, b) => a + b, 0) / deltas.length;
    return Math.sqrt(variance).toFixed(2);
}

function calculateMinMax(nums) {
    if (!nums || nums.length === 0) return { min: 'N/A', max: 'N/A' };
    return {
        min: Math.min(...nums).toFixed(2),
        max: Math.max(...nums).toFixed(2)
    };
}

function calculateVariance(nums) {
    if (!nums || nums.length === 0) return 'N/A';
    let sd = Number(calculateStandardDeviation(nums));
    return (sd * sd).toFixed(2);
}
