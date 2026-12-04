# Design — rebalance-threat-fairness

## Context

See proposal.md, Why, for the measurements. As built, `Play.spawnWave` runs on
a fixed 1.6 s tick: every living enemy fires, then new enemies are created and
fire at once. Difficulty lives in file-level constants in `js/play.js`
(`BULLET_SPEED`, `SPAWN_DELAY_MS`, `SHIELD_SPEED_PER_FRAME`) and a three-step
`if` on elapsed time in `update`.

A reflected bullet returns along its own path at twice the speed toward a
stationary enemy, so every successful block is a kill. That stays as it is.

## Goals / Non-Goals

**Goals**
- No shot that a player who reacts in time cannot reach.
- One place for difficulty numbers, shaped so a level can supply its own.
- Keyboard and pointer players get the same maximum turn speed.

**Non-Goals**
- Levels, stars, tutorial (later changes). After this change there is still
  one 60-second round.
- New enemy kinds, power-ups, moving enemies.
- Final tuning values. This change makes tuning possible and safe; the numbers
  below are starting points for play-testing.

## Decisions

### D1. A per-enemy firing cycle replaces the global tick
Each enemy goes through `arriving → winding up → fired → cooling down`. A
round-level scheduler decides which enemy may start winding up next and
enforces the gap between shots. *Alternative considered:* keep the global tick
and add a delay per enemy. Rejected: stagger and "no shot on arrival" then
become special cases bolted onto a tick that assumes everyone fires together.

### D1b. Wind-ups may overlap; only releases are spaced
Added after review on 2026-12-04. The first build let one enemy wind up at a
time. Measured in the smoke harness, that fixes releases at
`minShotGapMs + warningMs` (1,050 ms) apart whatever the enemy count: 0.42
shots per second with one enemy, 0.83 with two, 0.95 with three. A third or
fourth enemy then adds almost no pressure, and `add-level-progression` relies
on enemy count for its curve.

The scheduler therefore reserves release times, not wind-ups. An enemy that is
ready may start winding up when its release (now plus `warningMs`) falls at
least `minShotGapMs` after the latest release already reserved. Several
enemies can be winding up at once; GR-014 is unchanged and still holds.

When more than one enemy is ready, the one that has been ready longest goes
first. The first build picked by spawn order, which starved a fourth enemy
completely (10 / 9 / 9 / 0 shots over 30 simulated seconds).

GR-013 is a per-shot rule. It does not promise that two shots 450 ms apart
from opposite sides are both reachable; that pressure is intended at high
enemy counts and is tuned through `minShotGapMs` per level.

### D2. The wind-up is drawn on the enemy and along its line of fire
The enemy grows and a thin line in the hostile colour extends from it toward
the core over the warning time. Shape and motion carry the signal, so it does
not depend on colour alone. Under reduced motion the line appears at full
length with no animation. *Alternative considered:* a marker on the shield's
orbit only. Rejected for now: it reads well but hides where the enemy is,
which the player needs for anticipating repeat shots.

### D3. A tuning object with a reachability check
One module exports a frozen parameter set:

| Parameter | Today | Proposed start |
|---|---|---|
| `bulletSpeed` (px/s) | 500 | 260 |
| `warningMs` | 0 | 600 |
| `minShotGapMs` | 0 | 450 |
| `enemyCooldownMs` | 1600 (global tick) | 1800 |
| `shieldTurnRadiansPerSecond` | 12 | 12 |
| `reactionAllowanceMs` | — | 300 |
| `enemyCountByElapsedMs` | 1 / 2 / 3 at 0 / 20 / 40 s | unchanged |

The "Proposed start" column is ⚠️ unvalidated: nobody has played these values.
They are chosen to satisfy the rule below with room to spare, not measured.

A pure function computes, for a parameter set and the scene geometry,
`warningMs + flightMs − (halfTurnMs + reactionAllowanceMs)`. The smoke test
fails if it is negative for any shipped parameter set. This is what stops a
later level from quietly reintroducing unblockable shots.

### D4. Pointer aim turns toward a target angle at the same bounded speed
While a pointer is pressed, the target angle is the angle from the core to the
pointer; the shield turns toward it by the shortest way at
`shieldTurnRadiansPerSecond`, and stops when it arrives. *Alternative
considered:* snap the shield to the pointer instantly. Rejected: it makes
pointer play far stronger than keyboard play and removes the turning skill
that the game is about.

### D5. Hit feedback
On a lost life: brief flash of the core in the critical colour, a short camera
shake, and a sound distinct from the reflect sound. Reduced motion drops the
shake and keeps the flash and sound. ❌ No such sound asset exists yet; only
`hit.wav` and `music.mp3` are in `assets/audio/`.

## Risks / Trade-offs

- [Game becomes too easy at the current enemy counts] → Expected for a first
  round; `add-level-progression` supplies the ramp. Until then the 1/2/3
  schedule stays.
- [Stored best scores stop being comparable] → Accepted; see Resolved Questions.
- [Pointer aim under a finger hides the shield on small screens] → The aim
  point may be anywhere along the ray from the core, so players can press
  further out. Check on a real phone before sign-off.
- [Test doubles drift from Phaser] → `test/play-smoke.js` stubs must model
  pointer position and time the way Phaser 4 reports them (AGENTS.md, Tests).

## Migration Plan

1. Archive `fix-gameplay-defects` first so the `gameplay` capability exists in
   `openspec/specs/`. That change is complete; archiving it is the owner's
   decision and is not part of this change.
2. When this change is archived, GR-006 in `gameplay` must be removed in
   favour of `shield-control` GR-016. Add that REMOVED delta to this change
   once step 1 has happened; it cannot be validated before then.
3. Rollback is a plain revert: no stored data changes shape.

## Resolved Questions

Decided by the owner on 2026-12-04:

- Best score after rebalancing: the stored value and its `360-best` key are
  kept as they are.
- Mouse: the shield follows the pointer only while a button is pressed, as
  GR-016 requires. No hover-follow is added.
