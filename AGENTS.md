# 360 — coding standards for humans and agents

These rules apply to every change, whoever writes it (Claude, Codex, Pi,
opencode or a person). `npm run check` enforces the mechanical ones; review
enforces the rest.

## Before you finish

- Run `npm run check` (lint + tests). A change is not done while it fails.
- Play the change in a browser (`python3 -m http.server` from the repo root)
  when it touches gameplay. Logic tests alone have missed real bugs here.
- Never edit `js/phaser*.js`: it is the vendored upstream build.

## Naming — readable names only

- **Name things for what they are.** `playScene`, `redBullet`, `enemyCount`,
  `remainingMs` — never `p`, `s`, `b`, `e`, `g`, `tmp`, `data2`.
- **No single-letter names**, including loop counters and callback
  parameters. Use `index`, `enemy`, `bullet`, `event`, `error`.
  The only exceptions are the coordinates `x` and `y`.
- **No unexplained abbreviations.** `offsetX` not `dx`, `button` not `btn`,
  `position` not `pos`. Well-known domain words are fine (`fps`, `hud`, `url`).
- **Units in the name** when a number has one: `spawnDelayMs`,
  `rotationSpeedPerFrame`, `circleRadius` (pixels is the default).
- **Booleans read as yes/no questions**: `isAlive`, `hasEnded`, `canFire`.
- **Functions are verbs**: `spawnWave`, `fireBullet`, `updateTimer`.
- Tests follow the same rules — test code is read more than it is written.

## Code

- No magic numbers in game logic: name them (`const MAX_LIVES = 10`) or keep
  them as named properties set in one place (`this.circleRadius`).
- One source of truth for each value; never duplicate a literal.
- Comments explain *why*, not *what*. Note Phaser quirks where they bite
  (e.g. Phaser 2 `group.length` counts dead children — use `countLiving()`).
- Prefer `const`, then `let`; never `var` in new code.
- Keep functions small and single-purpose; one scene per file.

## Tests

- Every bug fix adds a regression test that fails on the old code.
  Prove it fails before you trust it.
- Test doubles must behave like the real API, including its awkward parts.
  A stub that is kinder than Phaser hides bugs.

## Git

- Small, focused commits with a message that says what changed and why.
- Never push, force-push or merge to `master` without the owner's go-ahead.
