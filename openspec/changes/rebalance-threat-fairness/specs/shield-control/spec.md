# Shield control — spec delta

## Purpose

Defines how the player steers the shield around the core with a pointer or
the keyboard, and keeps the two input methods equally capable.

## ADDED Requirements

### Requirement: Pointer aims the shield directly (GR-016)
While a pointer (touch or mouse button) is pressed on the play field, the
shield SHALL turn toward the direction of that pointer as seen from the core,
and SHALL keep following it while the pointer is dragged. This replaces
steering by holding the left or right half of the screen.
Verification: Test — with a pointer pressed at a known angle the shield's
angle converges on it. Demonstration — press and drag on a touch device.

#### Scenario: Press on the far side
- **WHEN** the player presses a point on the opposite side of the core from the shield
- **THEN** the shield turns until it sits between the core and that point, then stops

#### Scenario: Drag around the core
- **WHEN** the player drags the pressed pointer around the core
- **THEN** the shield keeps turning toward the pointer's current direction

#### Scenario: Pointer released
- **WHEN** the player releases the pointer
- **THEN** the shield stays where it is

### Requirement: Shield turns the shortest way at a bounded speed (GR-017)
When following a pointer the shield SHALL turn in whichever direction is
shorter, and SHALL never turn faster than the configured turn speed. That
speed SHALL be the same for pointer and keyboard steering.
Verification: Test — target 90° clockwise turns clockwise; target 90°
anticlockwise turns anticlockwise; angle covered per second matches the
configured speed for both input methods.

#### Scenario: Target is a quarter turn anticlockwise
- **WHEN** the pointer direction is 90° anticlockwise of the shield
- **THEN** the shield turns anticlockwise, not three quarters of a turn clockwise

#### Scenario: Pointer jumps across the circle
- **WHEN** the pointer direction changes by half a turn in one frame
- **THEN** the shield moves toward it at the configured turn speed and does not jump

### Requirement: Keyboard steering is unchanged (GR-018)
The left and right arrow keys SHALL turn the shield anticlockwise and
clockwise as they do today. While a pointer is pressed and an arrow key is
held, the arrow key SHALL take precedence.
Verification: Test — arrow keys change the shield angle in the expected
direction, with and without a pointer pressed.

#### Scenario: Arrow key held
- **WHEN** the player holds the left arrow key
- **THEN** the shield turns anticlockwise at the configured turn speed

#### Scenario: Key and pointer together
- **WHEN** an arrow key is held while a pointer is pressed elsewhere
- **THEN** the shield follows the arrow key
