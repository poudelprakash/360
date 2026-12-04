# Tasks — add-first-run-onboarding

Prerequisite: `rebalance-threat-fairness` is implemented. Section 3 also
needs `add-level-progression`.

## 1. Shared play behaviour

- [ ] 1.1 Extract shield steering, enemy firing cycle and bullet reflection from `js/play.js` so a second scene can use them; existing smoke tests pass unchanged; commit separately

## 2. Tutorial scene (GR-027 to GR-032)

- [ ] 2.1 Add the tutorial scene in its own file with the step sequencer from design.md D2
- [ ] 2.2 Step 1: marked target position on the orbit; complete on arrival
- [ ] 2.3 Steps 2 and 3: slow repeating enemy; missed shots are harmless; complete on enemy destroyed
- [ ] 2.4 Step 4: scripted miss, ring segment lost then restored
- [ ] 2.5 Prompt wording follows the last input used
- [ ] 2.6 Skip action for pointer and keyboard, visible from the first frame
- [ ] 2.7 Stored "tutorial seen" flag, tolerant of storage that throws
- [ ] 2.8 Start screen: route first Play to the tutorial; add "How to play"
- [ ] 2.9 Register the script in `index.html`
- [ ] 2.10 Tests: first-run routing; each step waits for its action; missed practice shots cost nothing; full lives into level 1; skip and completion both set the flag; storage failure

## 3. Level hints (GR-033)

- [ ] 3.1 Show a level's intro line on its first play only, without pausing
- [ ] 3.2 Tests: shown first time, not second

## 4. Verify

- [ ] 4.1 `npm run check` passes
- [ ] 4.2 Read `~/.agents/policy/design-guidelines.md`; play the tutorial in a browser with keyboard and on a real touch device, with reduced motion on and off; check prompt contrast; note here what was and was not checked
- [ ] 4.3 Watch one person who has never played go through it without help; record where they hesitated
- [ ] 4.4 Update `README.md` How to Play
