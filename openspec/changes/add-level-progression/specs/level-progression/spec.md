# Level progression — spec delta

## Purpose

Defines how the game is divided into levels of rising difficulty, how a level
is won or lost, and how the player's progress is rewarded, remembered and
shown.

## ADDED Requirements

### Requirement: The game is played as ordered levels (GR-019)
The game SHALL be organised as an ordered set of levels. Each level SHALL
define its own difficulty settings and its own length, and a round SHALL be
played with the settings of exactly one level.
Verification: Test — starting two different levels produces rounds whose
length and difficulty settings match each level's definition.

#### Scenario: Starting a level
- **WHEN** the player starts level 3
- **THEN** the round uses level 3's length and difficulty settings and the HUD timer starts from level 3's length

### Requirement: A level is won by surviving it (GR-020)
A level SHALL be won when its timer expires with at least one life remaining,
and lost when all lives are gone before then. The result screen SHALL state
which of the two happened in words.
Verification: Test — end a level each way and check the outcome passed to and
shown by the result screen.

#### Scenario: Timer expires with lives left
- **WHEN** the level timer reaches zero and the player has at least one life
- **THEN** the level is recorded as won and the result screen says so

#### Scenario: Lives run out
- **WHEN** the last life is lost before the timer reaches zero
- **THEN** the level ends at once as lost and nothing is unlocked

### Requirement: The first level is easy and difficulty rises gradually (GR-021)
The first level SHALL have a single enemy and the most forgiving settings of
any level. No level SHALL be more forgiving than the first in any difficulty
setting, and every level SHALL satisfy the reachability rule of GR-013.
Verification: Test — an automated check over the level definitions confirms
the first level's settings bound all others and every level passes the
reachability check.

#### Scenario: A player's first round
- **WHEN** a player who has never played starts the game
- **THEN** they face one enemy at a time with the slowest bullets and longest warning the game uses

#### Scenario: Level definitions are checked
- **WHEN** the automated checks run
- **THEN** they fail if any level is easier than level 1 in some setting or breaks the reachability rule

### Requirement: Wins are rated with stars (GR-022)
A won level SHALL be rated one, two or three stars according to the lives
remaining, using thresholds defined for that level. Any win SHALL earn at
least one star. The rating SHALL be shown with a count or shapes, not by
colour alone.
Verification: Test — winning with lives at, above and below each threshold
yields the expected rating.

#### Scenario: Flawless win
- **WHEN** the player wins a level with lives at or above its three-star threshold
- **THEN** the result screen shows three stars

#### Scenario: Narrow win
- **WHEN** the player wins a level with one life left
- **THEN** the result screen shows one star

### Requirement: Winning unlocks the next level (GR-023)
Level 1 SHALL be available from the first visit. Every other level SHALL
become available when the level before it has been won at least once. A
locked level SHALL NOT be startable.
Verification: Test — with no progress only level 1 can start; after winning
level 1, level 2 can start and level 3 cannot.

#### Scenario: First win
- **WHEN** the player wins level 1 for the first time
- **THEN** level 2 becomes available and the result screen offers it as the main action

#### Scenario: Locked level chosen
- **WHEN** the player selects a level that is still locked
- **THEN** the level does not start and the screen shows that it is locked

### Requirement: Progress is kept on the device (GR-024)
The game SHALL keep, on the device and across visits, each level's best star
rating and best score. A later, worse result SHALL NOT lower a stored best.
When stored progress is missing or unreadable the game SHALL start with only
level 1 available and SHALL remain playable.
Verification: Test — win, reload, confirm the bests persist; replay with a
worse result and confirm they are unchanged; corrupt the stored data and
confirm the game starts at level 1.

#### Scenario: Reload after progress
- **WHEN** the player reloads the page after winning levels 1 and 2
- **THEN** levels 1 to 3 are available and the earlier stars are shown

#### Scenario: Worse replay
- **WHEN** the player replays a three-star level and wins with one star
- **THEN** the stored rating stays at three stars

#### Scenario: Stored progress is unreadable
- **WHEN** the stored progress cannot be read
- **THEN** the game opens with only level 1 available and no error is shown to the player

### Requirement: Level select and continue (GR-025)
The game SHALL provide a level-select screen listing every level with its
number, its best star rating and whether it is locked. The start screen's
main action SHALL begin the furthest available level, and the level-select
screen SHALL be reachable from the start screen and from the result screen.
All of it SHALL be operable with the keyboard alone.
Verification: Demonstration — reach level select from both screens, start a
level with pointer and with keyboard only.

#### Scenario: Returning player presses Play
- **WHEN** a player with levels 1 to 4 available presses Play on the start screen
- **THEN** level 4 starts

#### Scenario: Replaying an earlier level
- **WHEN** the player opens level select and chooses an available earlier level
- **THEN** that level starts

### Requirement: Endless mode after the last level (GR-026)
When the last level has been won, the game SHALL offer an endless mode in
which difficulty keeps rising until all lives are lost, without ever breaking
the reachability rule of GR-013.
Verification: Test — endless is unavailable before and available after the
last level is won; difficulty settings tighten over time and never fail the
reachability check.

#### Scenario: Last level won
- **WHEN** the player wins the last level
- **THEN** endless mode becomes available from level select

#### Scenario: Long endless run
- **WHEN** an endless run continues for several minutes
- **THEN** it becomes steadily harder and every shot still satisfies the reachability rule

### Requirement: Endless mode keeps the overall best score (GR-026b)
The game SHALL keep and show a best score for endless mode. A best score
stored on the device before levels existed SHALL be kept as its starting
value.
Verification: Test — an endless run that beats the best replaces it; an
earlier stored best appears as the endless best.

#### Scenario: Player with an older best score
- **WHEN** a player who had a best score before levels existed first sees endless mode
- **THEN** that score is shown as their endless best

#### Scenario: New endless best
- **WHEN** an endless run ends with a score above the stored endless best
- **THEN** the new score is stored and shown as the best
