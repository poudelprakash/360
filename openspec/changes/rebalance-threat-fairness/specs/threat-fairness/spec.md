# Threat fairness — spec delta

## Purpose

Guarantees that every incoming shot can be seen coming and reached by a player
who reacts in time, so that lost lives are the result of play and not of
timing the player could never meet.

## ADDED Requirements

### Requirement: Every shot is telegraphed (GR-012)
An enemy SHALL show a visible wind-up before each shot it fires, lasting at
least the configured warning time. This includes the first shot of a newly
appeared enemy: no shot SHALL be released at the moment an enemy appears. The
wind-up SHALL be recognisable by shape or motion, not by colour alone.
Verification: Test — no bullet exists for an enemy until its warning time has
elapsed. Demonstration — the wind-up is visible on each shot.

#### Scenario: Enemy appears
- **WHEN** a new enemy appears on the play field
- **THEN** it fires no bullet until it has shown its wind-up for the full warning time

#### Scenario: Surviving enemy fires again
- **WHEN** an enemy that has already fired is about to fire again
- **THEN** it shows the same wind-up for the full warning time before the bullet is released

#### Scenario: Enemy destroyed while winding up
- **WHEN** an enemy is destroyed during its wind-up
- **THEN** the wind-up disappears with it and no bullet is released

### Requirement: Every shot is reachable (GR-013)
For every difficulty setting the game ships, the warning time plus the
bullet's flight time to the shield SHALL be at least the time the shield needs
for half a turn plus the configured reaction allowance.
Verification: Test — an automated check computes this margin for every shipped
difficulty setting and fails when any margin is negative.

#### Scenario: Shot from the far side
- **WHEN** an enemy directly opposite the shield begins its wind-up and the player turns toward it after the reaction allowance
- **THEN** the shield arrives in front of the bullet before the bullet passes the shield's orbit

#### Scenario: A setting that breaks the rule
- **WHEN** a difficulty setting is added whose bullets arrive sooner than the rule allows
- **THEN** the automated check fails and names that setting

### Requirement: Enemies do not fire in the same instant (GR-014)
When more than one enemy is alive, their shots SHALL be released one at a
time, with at least the configured minimum gap between any two releases.
Verification: Test — with three enemies alive, record release times over
several cycles and confirm every pair is at least the minimum gap apart.

#### Scenario: Three enemies alive
- **WHEN** three enemies are alive and all are ready to fire
- **THEN** their bullets are released in sequence, each at least the minimum gap after the one before

### Requirement: A lost life is unmistakable (GR-015)
When a bullet reaches the core, the game SHALL mark the loss with visual
feedback on the core and a sound distinct from the reflect sound, in addition
to updating the health ring. Under reduced motion the feedback SHALL contain
no shaking or sliding movement.
Verification: Demonstration — let a bullet through with sound on; repeat with
reduced motion on.

#### Scenario: Bullet reaches the core
- **WHEN** a hostile bullet reaches the core
- **THEN** the core visibly reacts, a miss sound plays, and the health ring loses one segment

#### Scenario: Reduced motion is requested
- **WHEN** a bullet reaches the core while the system asks for reduced motion
- **THEN** the loss is still shown and heard, with no shake
