# Adopt the features still missing from the 2015 branches

## Why

Four 2015 branches were never fully merged. Comparing each against `master`
(`e513f24`) shows two player-visible ideas that the current game still lacks;
everything else in those branches is already on `master` in a better form.

| Branch | What it added | State on `master` |
|---|---|---|
| `origin/saugat` | Favicon, meta tags | Fully merged (ancestor of `master`) |
| `origin/anuj` | HUD timer, circular shield movement | Superseded: countdown chip and orbit maths in `js/play.js` |
| `origin/Anuj` | Scrolling background (`tileSprite`, 1.4 MB `new-background.jpg`), shield anchor fix | ❌ Background missing; anchor fix present |
| `origin/prakash` | Lives that end the game; Game Over reports seconds survived | 🟡 Lives present (health ring); ❌ survival time missing |

## What Changes

- Add a slowly drifting background behind the play field, redrawn in the
  current flat theme instead of the 1.4 MB photograph the branch used.
- Show the time survived on the Game Over screen, next to the score, as the
  `prakash` branch did (seconds to one decimal place).
- Not carried over: the `prakash` branch replaced the centre score with the
  life count and subtracted lives in bulk on each spawn tick. `master` already
  shows lives as a ring and counts each missed bullet once, which is correct.

## Capabilities

### New Capabilities
- `ambient-background`: the moving backdrop behind gameplay and its motion and
  readability rules.
- `round-results`: what the player is told about a finished round beyond the
  score. Starts with time survived.

### Modified Capabilities

None. `openspec/specs/` is empty until `fix-gameplay-defects` is archived, and
neither feature changes a requirement from that change.

## Impact

- `js/play.js` (background layer, elapsed time passed to Game Over),
  `js/gameover.js` (extra row on the result card), `js/preload.js` (background
  texture drawn in code), `js/theme.js` (background tokens), `test/play-smoke.js`.
- No new image download. The branch's `new-background.jpg` is not adopted.
- The old branches themselves are left untouched; deleting them is the owner's
  call once this change lands.
