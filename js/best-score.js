// Best score kept on this device across visits.
const BEST_SCORE_KEY = '360-best';

function readBestScore() {
    return parseInt(localStorage.getItem(BEST_SCORE_KEY) || '0', 10) || 0;
}

// Saves the score if it beats the stored best; returns the best afterwards.
function saveBestScore(score) {
    const bestScore = Math.max(score, readBestScore());
    localStorage.setItem(BEST_SCORE_KEY, String(bestScore));
    return bestScore;
}
