# Round results — spec delta

## Purpose

Defines what the player is told about a finished round in addition to the
score, so that a round lost early still reports visible progress.

## ADDED Requirements

### Requirement: Time survived on the Game Over screen (GR-011)
The Game Over screen SHALL show how long the round lasted, in seconds to one
decimal place, alongside the score. A round that ran to the end of its timer
SHALL show the full round length.
Verification: Test — end a round by losing all lives partway through and by
letting the timer expire; check the value passed to and shown by Game Over.

#### Scenario: Lives run out partway through
- **WHEN** the last life is lost 23.4 seconds into a round
- **THEN** the Game Over screen shows a survived time of 23.4 seconds together with the score

#### Scenario: Timer runs out
- **WHEN** the round timer expires with lives remaining
- **THEN** the Game Over screen shows the full round length as the survived time
