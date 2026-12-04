# Onboarding — spec delta

## Purpose

Defines how a first-time player is taught the game by playing it, and how
that teaching can be skipped, repeated and extended as levels introduce new
ideas.

## ADDED Requirements

### Requirement: First play starts with a tutorial (GR-027)
The first time Play is chosen on a device, the game SHALL run an interactive
tutorial before the first level. On later visits Play SHALL go straight to
the game.
Verification: Test — with no stored flag Play opens the tutorial; with the
flag set Play opens the level.

#### Scenario: New player
- **WHEN** a player with no stored history presses Play
- **THEN** the tutorial starts instead of level 1

#### Scenario: Returning player
- **WHEN** a player who has completed or skipped the tutorial presses Play
- **THEN** the game starts without the tutorial

### Requirement: The tutorial teaches by doing, one idea at a time (GR-028)
The tutorial SHALL present, in order, turning the shield, blocking a shot,
the blocked shot destroying its enemy, and the cost of a shot that gets
through. It SHALL show one short prompt at a time and SHALL advance past the
turning and blocking steps only when the player has performed the action.
Verification: Test — each step stays active until its completing action
occurs. Demonstration — play it through.

#### Scenario: Player has not acted yet
- **WHEN** the blocking step is showing and the player has not yet blocked a shot
- **THEN** the tutorial stays on that step, however long it takes

#### Scenario: Player blocks the shot
- **WHEN** the player blocks a shot in the blocking step
- **THEN** the reflected bullet destroys the enemy and the tutorial moves on

### Requirement: The tutorial cannot be lost (GR-029)
No action or inaction by the player during the tutorial SHALL end it in
failure. A shot the player fails to block SHALL be offered again. The one
lost life the tutorial shows SHALL be scripted by the game and restored
before the first level starts.
Verification: Test — let every tutorial shot through and confirm the tutorial
neither ends nor carries a reduced life count into level 1.

#### Scenario: Player misses the practice shot
- **WHEN** a shot in the blocking step passes the shield
- **THEN** no life is lost and the enemy winds up and fires again

#### Scenario: Tutorial ends
- **WHEN** the tutorial finishes and level 1 starts
- **THEN** the player has full lives

### Requirement: Prompts fit the input in use (GR-030)
Tutorial prompts SHALL describe the controls for the input the player is
using, touch or keyboard, and SHALL change if the player switches. Prompts
and markers SHALL be understandable without relying on colour alone.
Verification: Demonstration — run the tutorial on a touch device and with a
keyboard; switch input partway.

#### Scenario: Touch device
- **WHEN** the tutorial runs on a touch device
- **THEN** the turning prompt describes dragging, not arrow keys

#### Scenario: Player switches to the keyboard
- **WHEN** the player presses an arrow key while a touch prompt is showing
- **THEN** the prompt changes to the keyboard wording

### Requirement: The tutorial can be skipped and replayed (GR-031)
A Skip action SHALL be available throughout the tutorial, by pointer and by
keyboard, and SHALL take the player straight to the first level. The start
screen SHALL offer a "How to play" action that runs the tutorial again at any
time.
Verification: Demonstration — skip on the first step with each input; replay
from the start screen after completion.

#### Scenario: Skip on the first step
- **WHEN** the player chooses Skip as soon as the tutorial opens
- **THEN** level 1 starts and the tutorial is not shown automatically again

#### Scenario: Replay later
- **WHEN** a returning player chooses "How to play" on the start screen
- **THEN** the tutorial runs from its first step

### Requirement: Tutorial completion is remembered (GR-032)
Completing or skipping the tutorial SHALL be remembered on the device. When
that cannot be stored, the game SHALL still be fully playable and SHALL offer
the tutorial again on the next visit.
Verification: Test — flag set on completion and on skip; with storage that
throws, Play still works.

#### Scenario: Storage unavailable
- **WHEN** the device refuses to store data and the player finishes the tutorial
- **THEN** level 1 starts normally and no error is shown

### Requirement: New ideas in levels are introduced as they appear (GR-033)
When a level has an introduction line, the game SHALL show it at the start of
that level the first time the player plays it, without pausing play.
Verification: Test — the line is shown on the first play of such a level and
not on the second.

#### Scenario: First time on a level with something new
- **WHEN** the player starts, for the first time, a level that has an introduction line
- **THEN** the line is shown briefly while the level begins

#### Scenario: Replaying that level
- **WHEN** the player starts the same level again
- **THEN** the line is not shown
