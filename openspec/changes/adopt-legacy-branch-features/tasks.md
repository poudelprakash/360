# Tasks — adopt-legacy-branch-features

## 1. Ambient background (GR-009, GR-010)

- [ ] 1.1 Add background tokens to `THEME` (colour, drift speed in pixels per second) so no literal is repeated in scenes
- [ ] 1.2 Draw a tileable flat background texture in code in `js/preload.js`; confirm the tiling object exists in the vendored Phaser 4.2.1 build before relying on it
- [ ] 1.3 Add the layer to the Play scene at the lowest depth and advance it by elapsed time, not per frame
- [ ] 1.4 Hold it still when `prefersReducedMotion()` is true
- [ ] 1.5 Add smoke tests: drift distance is frame-rate independent; no drift under reduced motion

## 2. Time survived (GR-011)

- [ ] 2.1 Pass elapsed round time from `Play.endGame` to the Game Over scene
- [ ] 2.2 Show it on the result card in seconds to one decimal place, keeping the card's equal top and bottom padding
- [ ] 2.3 Add smoke tests for both end reasons (lives lost early, timer expired)

## 3. Verify

- [ ] 3.1 `npm run check` passes
- [ ] 3.2 Play a round in a browser: backdrop readable behind bullets, Game Over shows the right time; repeat with reduced motion on
