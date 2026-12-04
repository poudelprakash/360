// One place for every difficulty number the game ships, shaped so a later
// change can supply its own frozen set per level without touching play code.
// Values are the starting points from design.md D3 of rebalance-threat-fairness;
// they are chosen to satisfy the reachability rule below, not play-tested.
const DEFAULT_DIFFICULTY = Object.freeze({
    // Speed of a hostile bullet toward the core, pixels per second.
    bulletSpeed: 260,
    // Telegraph time an enemy shows before releasing a bullet, milliseconds.
    warningMs: 600,
    // Minimum gap between any two bullet releases, milliseconds.
    minShotGapMs: 450,
    // Time an enemy waits between its own shots, milliseconds.
    enemyCooldownMs: 1800,
    // Shield turn speed, radians per second; shared by pointer and keyboard.
    shieldTurnRadiansPerSecond: 12,
    // Time a player may take to notice a shot before turning, milliseconds.
    reactionAllowanceMs: 300,
    // Enemy count target as the round elapsed time grows.
    enemyCountByElapsedMs: Object.freeze([
        Object.freeze({ afterElapsedMs: 0, count: 1 }),
        Object.freeze({ afterElapsedMs: 20000, count: 2 }),
        Object.freeze({ afterElapsedMs: 40000, count: 3 })
    ])
});

// Reachability margin in milliseconds (GR-013): time from the start of an
// enemy's wind-up until its bullet would pass the shield, minus the shield's
// half turn and the reaction allowance. A negative margin means the shot is
// unblockable by reacting, and no set with a negative margin may ship.
// geometry: { enemySpawnRadius, shieldOuterFaceRadius }, pixels from the core.
function shotReachabilityMarginMs(difficulty, geometry) {
    const flightDistance = geometry.enemySpawnRadius - geometry.shieldOuterFaceRadius;
    const flightMs = (flightDistance / difficulty.bulletSpeed) * 1000;
    const halfTurnMs = (Math.PI / difficulty.shieldTurnRadiansPerSecond) * 1000;
    return difficulty.warningMs + flightMs - halfTurnMs - difficulty.reactionAllowanceMs;
}