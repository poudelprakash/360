# Design — add-level-progression

## Context

As built, `Play` reads file-level constants and runs one fixed round;
`GameOver` receives `{ score, bestScore, isNewBest, reason }`;
`js/best-score.js` stores one integer under `360-best`. Scenes are plain
script tags in `index.html`, one scene per file, no build step.

`rebalance-threat-fairness` (prerequisite, ❌ not built) introduces a tuning
set and a reachability check. This design assumes both exist.

## Goals / Non-Goals

**Goals**
- A level is data. Adding or retuning one touches the level table only.
- A first-time player wins level 1 on the first or second try.
- Progress survives a reload and survives new levels being added later.

**Non-Goals**
- New enemy kinds, power-ups, boss levels. The first set varies only the
  numbers the tuning set already has.
- Accounts, cloud save, leaderboards.
- Lives or energy that refill over time, or anything paid.

## Decisions

### D1. A level is a tuning set plus a goal
Each entry in the level table holds: tuning values, level length, star
thresholds (lives remaining for two and three stars) and an optional one-line
intro. `Play` receives the level and reads everything from it.
*Alternative considered:* one formula producing difficulty from the level
number. Rejected for the hand-made levels because a formula cannot say "this
level introduces a second enemy and eases speed to compensate"; it is used
for endless mode, where no hand-tuning is possible.

### D2. Starting curve
⚠️ Unvalidated starting values. Nobody has played them; they exist so
implementation has a concrete first table to tune from. Every row must pass
the reachability check.

| Level | Length (s) | Enemies | Bullet speed (px/s) | Warning (ms) | What is new |
|---|---|---|---|---|---|
| 1 | 30 | 1 | 200 | 800 | Nothing: learn to block |
| 2 | 30 | 1 | 240 | 700 | Slightly faster |
| 3 | 40 | 2 | 220 | 700 | Second enemy, speed eased |
| 4 | 40 | 2 | 260 | 650 | Faster |
| 5 | 45 | 2 | 300 | 600 | Shorter gaps between shots |
| 6 | 45 | 3 | 260 | 600 | Third enemy, speed eased |
| 7 | 50 | 3 | 300 | 550 | Faster |
| 8 | 50 | 3 | 340 | 500 | Shorter warning |
| 9 | 60 | 3 | 380 | 450 | Longer level |
| 10 | 60 | 4 | 340 | 450 | Fourth enemy, speed eased |

The pattern is the point, not the numbers: when a level adds a new pressure it
relaxes another, and the next level tightens it again.

### D3. Win is surviving the timer
Kept because the timer chip, the urgent last-ten-seconds state and the lives
ring already exist and explain themselves. *Alternative considered:* "destroy
N enemies" goals. Deferred: with telegraphed, reflect-to-kill enemies the kill
rate is nearly fixed by the cooldown, so it would not play differently from a
timer yet. Worth revisiting when enemy kinds vary.

### D4. Stars come from lives remaining
Three stars for a near-flawless level, two for a comfortable one, one for any
win; thresholds per level. Lives are already the visible measure of how well
the level went, so no new counter is needed.

### D5. Progress storage
One JSON record under a new key, with a version number, holding per-level best
stars and best score keyed by a stable level id (not by position), plus the
endless best. Unlocking is derived: a level is unlocked when the one before it
has at least one star. Reading tolerates missing or corrupt data by falling
back to "only level 1 unlocked". `360-best` is left untouched and seeds the
endless best the first time the record is created.

### D6. Scenes
`LevelSelect` is a new scene in its own file. `GameOver` becomes the level
result screen for both outcomes; on a win its primary button is "Next level",
on a loss "Try again", with "Levels" as the secondary action in both.

### D7. Endless mode
Opens when the last level has a star. Starts at the last level's settings and
tightens one parameter every fixed interval, by formula, never past the
reachability rule: once a step would break it, that parameter stops and the
enemy count or shot gap moves instead.

## Risks / Trade-offs

- [The starting curve is wrong] → Certain to some degree. Task 6.3 is a
  play-test pass; record how many tries levels 1–3 take a first-time player.
- [Ten levels are finished in ten minutes] → Endless mode is the long tail for
  now. More levels are cheap once the table exists.
- [Level select is a new screen to design] → Use the existing theme tokens and
  `createButton`; read `~/.agents/policy/design-guidelines.md` first.
- [Stored progress breaks when levels are reordered] → Stable ids, D5.

## Migration Plan

1. Land `rebalance-threat-fairness` first.
2. Ship levels; existing players start at level 1 with their old best carried
   into endless.
3. Rollback: revert. The new storage key is ignored by the old code and
   `360-best` was never modified.

## Open Questions

- How many levels in the first release: the ten above, or fewer and better
  tuned?
- Should a lost level cost nothing (retry freely), as designed here? This is
  the kind choice for onboarding; it is also the one hit mobile games
  deliberately do differently.
