# Teach the game by playing: first-run tutorial and in-level hints

## Why

A first-time player gets one sentence on the start screen ("Reflect every
shot. Survive 60 seconds.") and a one-line controls hint, then a full-speed
round. Nothing in the game shows that the centre is what they defend, that a
blocked bullet flies back and destroys the enemy, or that the ring is their
lives. They learn each of those by losing.

Players who do not understand a game in its first minute rarely give it a
second one, so the first minute should be a guided win.

## What Changes

- The first time someone presses Play on a device, a short interactive
  tutorial runs before level 1.
- It teaches four things by having the player do them, one at a time: turn
  the shield, block a bullet, see the reflected bullet destroy the enemy, and
  see what a missed bullet costs.
- Nothing can be lost during the tutorial, and each step waits for the player.
- Prompts match the input in use (touch or keyboard) and never rely on colour
  alone.
- The tutorial can be skipped at any time and replayed from the start screen
  through a "How to play" action.
- When a level introduces something new, a one-line hint appears as it begins.

## Capabilities

### New Capabilities
- `onboarding`: the first-run tutorial, its replay and skip behaviour, and
  first-time hints inside levels.

### Modified Capabilities

None.

## Impact

- Depends on `rebalance-threat-fairness` (telegraphed shots and direct aim are
  what the tutorial teaches). Level hints depend on `add-level-progression`;
  the tutorial itself does not.
- New: tutorial scene. Changed: `js/gamestart.js` (first-run routing, How to
  play action), `js/play.js` (level intro hint), `index.html`,
  `test/play-smoke.js`, `README.md`.
- Stored data: one "tutorial seen" flag on the device.
