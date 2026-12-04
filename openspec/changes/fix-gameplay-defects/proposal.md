# Fix gameplay defects

## Why

Audit of the current Phaser 2 code (`js/play.js`) found defects that make the
game either unwinnable-as-advertised or visibly broken:

- The README promises "last 60 seconds without missing 10 bullets", but
  `this.life` is set to 10 and never decremented or checked. There is no loss
  condition; the round always ends on the timer.
- `updateTimer()` labels milliseconds as seconds (`seconds:milliseconds`), so
  the HUD shows a bogus readout like `00:74`.
- `spawnEnemy()` calls `clearEnemies()` on every 1.6 s spawn tick, which kills
  all in-flight red bullets and teleports surviving enemies — threats vanish
  mid-flight and enemies jump position.
- Bullets are aimed with `moveToObject(bullet, this.center)` where
  `this.center` is a `Phaser.Graphics` display object, not a point; the empty
  graphics object exists only to be a target.
- The shield orbits at radius 75 while the defended circle is drawn at radius
  80 — an unexplained 5 px mismatch.
- Keyboard-only: no touch/pointer controls, and no high-score persistence
  across sessions.

## What changes

- Add a real loss condition: a red bullet reaching the defended circle costs
  one life; 10 misses ends the game early. Lives shown in the HUD.
- Fix the HUD timer to display `minutes:seconds` countdown.
- Stop wiping enemies/bullets each spawn tick; spawn up to the difficulty
  target and leave in-flight bullets and positioned enemies alone.
- Aim bullets at an explicit center point (`centerX`/`centerY`) instead of a
  Graphics object.
- Unify circle/shield geometry under named constants.
- Add pointer/touch steering (hold left/right half of the screen) and
  persist a best score in `localStorage`, shown on the Game Over screen.
- Correct the README claim to match implemented behavior.

## Out of scope

- The enemy-count ramp direction was re-traced and is correct (1 enemy for the
  first 20 s → 3 in the final 20 s); only its clarity/structure changes.
- Phaser 2 → 3 migration, rendering/perf work, audio changes.
