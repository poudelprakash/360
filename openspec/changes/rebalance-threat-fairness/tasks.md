# Tasks — rebalance-threat-fairness

## 1. Tuning set and reachability check (GR-013)

- [x] 1.1 Create a tuning module holding every difficulty number now in `js/play.js`; replace the file-level constants and the elapsed-time `if` chain with reads from it
- [x] 1.2 Add a pure function returning the reachability margin for a tuning set and the scene geometry
- [x] 1.3 Test: the margin is negative for today's values (500 px/s, no warning) — proves the check detects the current defect
- [x] 1.4 Test: the margin is non-negative for every shipped tuning set

## 2. Firing cycle (GR-012, GR-014)

- [x] 2.1 Give each enemy a firing state (arriving, winding up, cooling down) and remove firing from the spawn step
- [x] 2.2 Add the scheduler that releases one wind-up at a time and enforces the minimum gap
- [x] 2.3 Draw the wind-up (enemy swell plus aim line); static full-length line under reduced motion
- [x] 2.4 Cancel the wind-up when its enemy is destroyed
- [x] 2.5 Tests: no bullet on the spawn frame; no bullet before the warning time; release times at least the gap apart with three enemies; destroyed enemy releases nothing

## 3. Hit feedback (GR-015)

- [x] 3.1 Add a miss sound asset with a compatible licence and record its source in `README.md` (synthesised original; ⚠️ not yet listened to in the game)
- [x] 3.2 Flash the core and shake the camera on a lost life; no shake under reduced motion
- [x] 3.3 Test: losing a life triggers the feedback once per bullet

## 4. Direct aim (GR-016, GR-017, GR-018)

- [x] 4.1 Replace half-screen steering with turn-toward-pointer using the shortest direction and the shared turn speed
- [x] 4.2 Keep arrow keys, taking precedence over a pressed pointer
- [x] 4.3 Extend the test doubles so the pointer reports position and pressed state the way Phaser 4 does
- [x] 4.4 Tests: shortest-direction choice both ways, bounded speed, convergence and stop, release holds position, key precedence
- [x] 4.5 Update the controls hint in `js/gamestart.js` and the How to Play text in `README.md`

## 5. Verify

- [x] 5.1 `npm run check` passes
- [ ] 5.2 Play in a browser with keyboard, mouse and a real touch device; note in this file which were actually tried
- [ ] 5.3 Play-test the proposed starting values in design.md D3 and record the values finally chosen
- [ ] 5.4 After `fix-gameplay-defects` is archived, add the REMOVED delta for GR-006 (design.md, Migration Plan)

## 6. Fixes from review of 8194ea0 (2026-12-04)

- [ ] 6.1 Scheduler picks the enemy that has been ready longest, not the first in spawn order (design.md D1b). Regression test first: with four enemies over 30 simulated seconds every enemy fires, and their shot counts differ by at most one
- [ ] 6.2 Let wind-ups overlap: reserve release times at least `minShotGapMs` apart instead of allowing one wind-up at a time (design.md D1b). Tests: with three ready enemies two are winding up at the same moment; consecutive releases are `minShotGapMs` apart, not `minShotGapMs + warningMs`; every shot still gets its full warning time; a destroyed enemy's reserved release is dropped and releases nothing
- [ ] 6.3 Tighten the GR-014 test so it would fail on the old one-at-a-time behaviour: assert the shot rate with three enemies is above one per second as well as the minimum gap
- [ ] 6.4 Give the spawn tick its own `spawnDelayMs` in the tuning set; stop reusing `enemyCooldownMs` for it
- [ ] 6.5 Reachability check measures flight from the bullet's leading tip at release, not the enemy's centre; take the tip offset from the scene, do not hard-code it
- [ ] 6.6 Pointer pressed within the core's radius leaves the shield where it is (the direction is undefined there). Test first
- [ ] 6.7 `npm run check` passes; update the "optional until the asset is added" comment in `js/preload.js` now that `miss.wav` exists
