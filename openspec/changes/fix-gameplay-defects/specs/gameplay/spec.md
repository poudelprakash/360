# Gameplay — spec delta

## ADDED Requirements

### Requirement: Loss condition via missed bullets (GR-001)
The game SHALL end before the 60-second timer expires when a red bullet
reaches the defended circle. Each such bullet SHALL cost one life; the game
SHALL end when all 10 lives are lost. The HUD SHALL display remaining lives.
Verification: Test — let a bullet reach the circle and confirm life
decreases; lose 10 lives and confirm early transition to Game Over.

#### Scenario: A bullet reaches the defended circle
- **WHEN** a red bullet's position comes within the circle radius of the world center
- **THEN** that bullet is removed, remaining lives decrease by one, and the HUD life counter updates

#### Scenario: All lives lost before the timer ends
- **WHEN** the tenth bullet reaches the defended circle
- **THEN** the game transitions to the Game Over state immediately, before the 60-second timer expires

### Requirement: Countdown HUD (GR-002)
The HUD timer SHALL display remaining time as `minutes:seconds`
(e.g. `01:00` → `00:59`), with zero-padded fields.
Verification: Test — observe HUD at round start and after 30 s.

#### Scenario: HUD at round start
- **WHEN** the Play state starts
- **THEN** the HUD timer displays `01:00` and counts down as `00:59`, `00:58`, …

### Requirement: Stable enemy and bullet state across spawn ticks (GR-003)
Spawn ticks SHALL NOT kill in-flight red bullets or reposition existing
enemies. A spawn tick SHALL only add enemies up to the current difficulty
target (1 → 2 → 3 over the round).
Verification: Demonstration — observe bullets crossing the field across a
spawn tick without disappearing; enemies stay put until killed.

#### Scenario: Spawn tick with bullets in flight
- **WHEN** a spawn tick fires while red bullets are traveling toward the circle
- **THEN** those bullets continue their flight unharmed and surviving enemies keep their positions

#### Scenario: Difficulty target not yet reached
- **WHEN** a spawn tick fires and fewer enemies are alive than the current difficulty target
- **THEN** exactly enough new enemies are spawned to reach the target, each firing one bullet

### Requirement: Bullets aimed at an explicit center point (GR-004)
Enemy bullets SHALL be aimed and moved toward explicit world center
coordinates, not toward a display object used as a positional proxy.
Verification: Inspection — no `moveToObject`/`angleBetween` call targets a
Graphics object.

#### Scenario: Enemy fires at the circle
- **WHEN** an enemy fires a bullet
- **THEN** the bullet's velocity is computed toward the explicit center coordinates (`centerX`, `centerY`)

### Requirement: Unified circle and shield geometry (GR-005)
The defended circle radius and the shield orbit radius SHALL be defined once
as named constants; the shield SHALL orbit the drawn circle at its configured
orbit radius.
Verification: Inspection — single source of truth for both radii.

#### Scenario: Geometry read at create time
- **WHEN** the Play state draws the circle and positions the shield
- **THEN** both use the same named radius constants, with no duplicated literals

### Requirement: Pointer/touch steering (GR-006)
The shield SHALL be steerable by pointer/touch: pressing the left half of the
game area SHALL rotate the shield counter-clockwise, the right half
clockwise, while keyboard controls continue to work.
Verification: Demonstration — touch/mouse-hold on each half rotates the
shield; cursor keys still work.

#### Scenario: Touch hold on left half
- **WHEN** the player holds a pointer/touch on the left half of the game area
- **THEN** the shield rotates counter-clockwise around the circle

#### Scenario: Keyboard still works
- **WHEN** the player uses the left/right cursor keys
- **THEN** the shield rotates as before

### Requirement: Best-score persistence (GR-007)
The game SHALL persist the highest score achieved in `localStorage` and
display both the final score and the best score on the Game Over screen.
Verification: Test — score a kill, end the round, reload, confirm best score
persists and displays.

#### Scenario: New best score
- **WHEN** a round ends with a score higher than the stored best
- **THEN** the new best is written to `localStorage` and shown alongside the final score

#### Scenario: Reload after playing
- **WHEN** the player reloads the page after finishing a round
- **THEN** the Game Over screen (after the next round) shows the persisted best score

### Requirement: Documentation accuracy (GR-008)
The README's loss-condition description SHALL match the implemented behavior
of GR-001, and controls documentation SHALL include touch controls.
Verification: Inspection — README matches spec.

#### Scenario: README reviewed against behavior
- **WHEN** the README is read after this change
- **THEN** it describes the 10-missed-bullets loss condition accurately and documents both keyboard and touch controls
