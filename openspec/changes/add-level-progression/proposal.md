# Add levels with a gentle start and a rising difficulty curve

## Why

The game is one 60-second round whose only variation is the enemy count
stepping 1 → 2 → 3 at 20 s and 40 s. A new player meets the same speed and
pace as an expert, there is nothing to unlock, and surviving the full minute
is reported as "Time's up" — the same screen family as losing. There is no
reason to come back after the first few rounds.

Short levels that start easy, add one new pressure at a time and record
progress give players a first win within a minute and a next goal after it.

## What Changes

- **BREAKING**: the single 60-second round is replaced by an ordered set of
  levels, each with its own difficulty settings and length.
- Surviving a level's timer with lives left is a win, shown as such. Running
  out of lives is a loss.
- A win earns one to three stars from the lives remaining and unlocks the next
  level.
- Level 1 is deliberately easy: one enemy, the slowest bullets, a short timer.
  Each later level raises one pressure at a time.
- A level-select screen shows every level, its stars, and which are locked.
  Play on the start screen continues at the furthest unlocked level.
- Progress (unlocked levels, best stars and best score per level) is kept on
  the device.
- After the last level an endless mode opens, where difficulty keeps rising
  until lives run out. It is the home of the overall best score.

## Capabilities

### New Capabilities
- `level-progression`: levels, their outcomes, star ratings, unlocking, stored
  progress, level select and the endless mode.

### Modified Capabilities

None can be declared yet (`openspec/specs/` is empty). This change alters the
round structure described by GR-001 and GR-007 of `fix-gameplay-defects`:
lives still end a round, but the fixed 60 seconds and the single best score
become per-level. Deltas against `gameplay` are a task once that change is
archived.

## Impact

- Depends on `rebalance-threat-fairness`: levels are tuning sets, and each one
  must pass that change's reachability check (GR-013).
- New: level definitions module, progress storage module, level-select scene.
  Changed: `js/play.js` (takes a level), `js/gameover.js` (win and loss
  results, next level), `js/gamestart.js`, `js/best-score.js`, `index.html`
  (script tags), `test/play-smoke.js`, `README.md`.
- Stored data: a new progress record in `localStorage` beside `360-best`.
