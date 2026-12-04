# Tasks — fix-gameplay-defects

- [x] 1. GR-004 + GR-005: Replace `this.center` Graphics proxy with explicit
  `centerX`/`centerY`; unify circle (80) and shield-orbit radii as named
  constants; switch to `moveToXY`/`angleToXY`. *(js/play.js)*
- [x] 2. GR-002: Fix `updateTimer()` to display `minutes:seconds` countdown.
  *(js/play.js)*
- [x] 3. GR-003: Remove per-tick `clearEnemies()`; spawn only up to the
  difficulty target so bullets and enemies keep their state. *(js/play.js)*
- [x] 4. GR-001: Implement loss condition — bullet reaching the circle costs
  a life, 10 misses ends the game, lives shown in HUD. *(js/play.js)*
- [x] 5. GR-006: Add pointer/touch steering alongside keyboard. *(js/play.js)*
- [x] 6. GR-007: Persist best score in `localStorage`; show final + best on
  Game Over screen. *(js/play.js, js/gameover.js)*
- [x] 7. GR-008: Update README (loss condition wording, touch controls).
- [x] 8. Verify each fix. Evidence:
  - `node test/play-smoke.js` — 19/19 logic assertions pass (timer format,
    spawn stability, loss condition + HUD, center-aimed bullets, pointer
    steering, best-score persistence incl. GameOver payload).
  - `node --check` passes on all five state files.
  - Browser smoke (browse tab, localhost:8036): page loads with Phaser 2.3.0,
    800×600 canvas, no JS errors. Full gameplay UAT not performed (background
    tabs throttle the RAF game loop) — manual play check recommended.
