# Make every shot blockable: telegraphs, staggered fire, direct aim

## Why

The game feels tough because most shots cannot be blocked by reacting, however
good the player is. Measured from `js/play.js` on `master` (`e513f24`):

- A bullet's tip starts about 249 px from the centre and meets the shield's
  outer face at about 88 px. At 500 px/s that is **0.32 s** of flight.
- The shield turns at 12 radians per second, so half a turn takes **0.26 s**.
- An enemy fires the instant it appears, with no warning.

A shot from the far side leaves about 0.06 s to notice it and choose a
direction. Allowing a quarter of a second to react, only shots within roughly
±67° of the shield can be reached: a little over a third of the circle. The
rest cost a life regardless of skill. From 20 s onward two or three enemies
fire in the same instant every 1.6 s, and a 35°-wide shield can stop only one
of them unless they happen to sit together.

Steering adds to it: holding half the screen to turn left or right is indirect
on touch, where the player would rather point at the threat.

Levels and onboarding (separate changes) both need a fair core to build on, so
this goes first.

## What Changes

- Enemies wind up visibly before every shot, including their first. No shot
  is released on the frame an enemy appears.
- Tuning is checked against a reachability rule: warning time plus flight time
  is never shorter than a half turn of the shield plus a reaction allowance.
- Enemies alive together fire one after another, not in the same instant.
- A life lost is marked with clear visual and audible feedback. Today only a
  ring segment changes colour.
- **BREAKING** (controls): pressing or dragging on the play field turns the
  shield toward that point by the shortest way. This replaces "hold the left
  or right half of the screen" (GR-006 in `fix-gameplay-defects`). Arrow keys
  are unchanged.
- All difficulty numbers move into one named parameter set so later changes
  can vary them per level.

## Capabilities

### New Capabilities
- `threat-fairness`: the guarantees that make incoming shots readable and
  reachable — telegraphing, reaction window, staggered fire, hit feedback.
- `shield-control`: how the player steers the shield with pointer and keyboard.

### Modified Capabilities

None can be declared yet: `openspec/specs/` is empty because
`fix-gameplay-defects` is complete but not archived. `shield-control` replaces
that change's GR-006. See design.md, Migration Plan, for the sequencing.

## Impact

- `js/play.js` (firing, spawning, steering, hit feedback), `js/gamestart.js`
  (controls hint text), `js/theme.js` (wind-up and hit-feedback tokens), a new
  tuning module, `test/play-smoke.js`, `README.md` (controls).
- Scores will rise and stop being comparable with bests stored under the
  current rules. The stored best is kept anyway (design.md,
  Resolved Questions).
