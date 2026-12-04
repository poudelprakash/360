# Tasks — add-level-progression

Prerequisite: `rebalance-threat-fairness` is implemented (tuning set and
reachability check exist).

## 1. Level definitions (GR-019, GR-021)

- [ ] 1.1 Add the level table from design.md D2 as data, each level with a stable id, tuning values, length, star thresholds and optional intro line
- [ ] 1.2 Test: every level passes the reachability check
- [ ] 1.3 Test: no level is more forgiving than level 1 in any setting
- [ ] 1.4 Make the Play scene take a level and read length and tuning from it; remove the fixed round length

## 2. Outcomes and stars (GR-020, GR-022)

- [ ] 2.1 Report win or loss from Play instead of `time` / `lives`
- [ ] 2.2 Compute stars from lives remaining and the level's thresholds
- [ ] 2.3 Tests: both outcomes; star rating at each threshold boundary

## 3. Progress storage (GR-023, GR-024)

- [ ] 3.1 Add the versioned progress record and its read/write module; derive unlocking from stars
- [ ] 3.2 Seed the endless best from `360-best` on first creation without modifying that key
- [ ] 3.3 Tests: bests never decrease; unlock chain; missing data; corrupt JSON; storage that throws on write

## 4. Screens (GR-025)

- [ ] 4.1 Read `~/.agents/policy/design-guidelines.md`, then build the level-select scene in its own file from theme tokens and `createButton`
- [ ] 4.2 Start screen: Play continues at the furthest available level; add a Levels action
- [ ] 4.3 Result screen: win and loss headings, stars, Next level / Try again, Levels
- [ ] 4.4 Keyboard operation for level select and both result states; visible focus
- [ ] 4.5 Register the new scripts in `index.html`

## 5. Endless mode (GR-026, GR-026b)

- [ ] 5.1 Add the endless ramp formula, clamped by the reachability rule
- [ ] 5.2 Offer endless from level select once the last level is won; keep and show its best score
- [ ] 5.3 Tests: availability gate; settings tighten over time; margin never negative across a long simulated run

## 6. Verify

- [ ] 6.1 `npm run check` passes
- [ ] 6.2 Play levels 1 to 3, a loss, a replay and level select in a browser with keyboard and with touch; check reduced motion and text contrast on the new screens; note here what was and was not checked
- [ ] 6.3 Play-test the curve with someone who has not played before; record tries needed for levels 1 to 3 and the values finally chosen
- [ ] 6.4 Update `README.md` (how the game is structured, what is stored on the device)
- [ ] 6.5 Once `fix-gameplay-defects` is archived, add deltas for the `gameplay` requirements this change alters (GR-001 round length, GR-007 best score)
