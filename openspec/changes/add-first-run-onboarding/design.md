# Design — add-first-run-onboarding

## Context

As built, `GameStart` starts `Play` directly and shows a device-appropriate
controls caption chosen from `this.sys.game.device.input.touch`. There is no
tutorial and no stored flag other than `360-best`.

Prerequisites, both ❌ not built: `rebalance-threat-fairness` (wind-up before
shots, pointer aim) and, for level hints only, `add-level-progression`.

## Goals / Non-Goals

**Goals**
- A new player blocks a bullet and destroys an enemy within the first half
  minute, without reading more than a line at a time.
- The tutorial uses the real shield, bullets and enemies, so what is learned
  transfers to level 1 unchanged.

**Non-Goals**
- A written manual or a help page.
- Teaching scoring strategy, stars or endless mode. Those are explained where
  they first appear.
- Tracking how many players finish the tutorial (no analytics exist yet).

## Decisions

### D1. A separate tutorial scene that reuses the play objects
The tutorial is its own scene driving the same shield, enemy and bullet
behaviour as `Play`, with a small step sequencer. *Alternative considered:* a
"tutorial mode" flag inside `Play`. Rejected: `Play` is already 386 lines and
the project rule is small single-purpose scenes; flags for "no lives lost" and
"wait for the player" would thread through most of its methods. The shared
behaviour is extracted so both scenes call it, not copied.

### D2. Four steps, each completed by doing
| Step | Prompt | Completes when |
|---|---|---|
| 1 Turn | "Drag to turn the shield" / "← → to turn the shield" | The shield reaches a marked position on the orbit |
| 2 Block | "Block the shot" | The player reflects one bullet; an enemy winds up slowly and repeats until blocked |
| 3 Return | "Blocked shots fly back" | The reflected bullet destroys the enemy (follows from step 2 without further input) |
| 4 Miss | "A shot that gets through costs a life" | One bullet is let through on purpose with the shield held away, the ring loses a segment, then refills |

Then "You're ready" and level 1 starts. Step 4 is shown, not failed: the game
lets the bullet through so the player sees the cost without being blamed.

### D3. Bullets in step 2 that miss are harmless
A missed tutorial bullet fades at the core and the enemy fires again after its
normal wind-up. No life is lost outside the scripted step 4.

### D4. Prompt follows the last input used
Start from the device hint (`device.input.touch`), then switch the wording
when the other kind of input is used, since many devices have both.

### D5. One stored flag, set on completion or skip
A boolean under its own key. If storage is unavailable the tutorial is offered
on each visit and Skip is one press away.

### D6. Level hints are data on the level
A level's optional intro line (from `add-level-progression`) is shown as a
caption for the first seconds of the level, the first time it is played, and
does not pause the game.

## Risks / Trade-offs

- [Experienced players are forced through it] → Skip is always visible and
  works from the first frame.
- [Shared play behaviour is extracted badly and `Play` regresses] → Do the
  extraction as its own commit with the existing smoke tests passing before
  the tutorial is added.
- [Prompt text is too small or low-contrast on phones] → Use theme sizes and
  check contrast in the finish gate (task 4.2).

## Resolved Questions

Decided by the owner on 2026-12-04:

- The tutorial is complete: all four steps in D2 stay, including the scripted
  miss in step 4. No lesson is left for level 1 to teach by losing.
