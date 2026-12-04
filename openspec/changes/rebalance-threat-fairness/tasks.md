# Tasks — rebalance-threat-fairness

## 1. Tuning set and reachability check (GR-013)

- [ ] 1.1 Create a tuning module holding every difficulty number now in `js/play.js`; replace the file-level constants and the elapsed-time `if` chain with reads from it
- [ ] 1.2 Add a pure function returning the reachability margin for a tuning set and the scene geometry
- [ ] 1.3 Test: the margin is negative for today's values (500 px/s, no warning) — proves the check detects the current defect
- [ ] 1.4 Test: the margin is non-negative for every shipped tuning set

## 2. Firing cycle (GR-012, GR-014)

- [ ] 2.1 Give each enemy a firing state (arriving, winding up, cooling down) and remove firing from the spawn step
- [ ] 2.2 Add the scheduler that releases one wind-up at a time and enforces the minimum gap
- [ ] 2.3 Draw the wind-up (enemy swell plus aim line); static full-length line under reduced motion
- [ ] 2.4 Cancel the wind-up when its enemy is destroyed
- [ ] 2.5 Tests: no bullet on the spawn frame; no bullet before the warning time; release times at least the gap apart with three enemies; destroyed enemy releases nothing

## 3. Hit feedback (GR-015)

- [ ] 3.1 Add a miss sound asset with a compatible licence and record its source in `README.md`
- [ ] 3.2 Flash the core and shake the camera on a lost life; no shake under reduced motion
- [ ] 3.3 Test: losing a life triggers the feedback once per bullet

## 4. Direct aim (GR-016, GR-017, GR-018)

- [ ] 4.1 Replace half-screen steering with turn-toward-pointer using the shortest direction and the shared turn speed
- [ ] 4.2 Keep arrow keys, taking precedence over a pressed pointer
- [ ] 4.3 Extend the test doubles so the pointer reports position and pressed state the way Phaser 4 does
- [ ] 4.4 Tests: shortest-direction choice both ways, bounded speed, convergence and stop, release holds position, key precedence
- [ ] 4.5 Update the controls hint in `js/gamestart.js` and the How to Play text in `README.md`

## 5. Verify

- [ ] 5.1 `npm run check` passes
- [ ] 5.2 Play in a browser with keyboard, mouse and a real touch device; note in this file which were actually tried
- [ ] 5.3 Play-test the proposed starting values in design.md D3 and record the values finally chosen
- [ ] 5.4 After `fix-gameplay-defects` is archived, add the REMOVED delta for GR-006 (design.md, Migration Plan)
