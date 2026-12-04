# Ambient background — spec delta

## Purpose

Defines the moving backdrop shown behind gameplay, and the limits that keep it
from hurting readability, accessibility or page weight.

## ADDED Requirements

### Requirement: Drifting background during play (GR-009)
The Play screen SHALL show a background layer that drifts continuously in one
direction for the whole round, behind every gameplay object and the HUD.
Verification: Demonstration — start a round and watch the backdrop move while
enemies, bullets, shield and timer stay drawn on top of it.

#### Scenario: Round in progress
- **WHEN** a round is being played
- **THEN** the background moves steadily and no gameplay object or HUD element is drawn beneath it

#### Scenario: Frame rate differs between devices
- **WHEN** the same round runs at 60 Hz and at 120 Hz
- **THEN** the background covers the same distance per second on both

### Requirement: Background never competes with gameplay (GR-010)
The background SHALL be drawn from theme colours only, SHALL stay visibly
dimmer than bullets, enemies and the shield, and SHALL add no image file to the
page download. When the player's system asks for reduced motion the background
SHALL be shown without movement.
Verification: Inspection — no new image asset is loaded and the colours come
from the theme. Demonstration — with reduced motion enabled the backdrop is
still.

#### Scenario: Reduced motion is requested
- **WHEN** the system setting for reduced motion is on and a round starts
- **THEN** the background is visible but does not move

#### Scenario: Bullet crosses the background
- **WHEN** a hostile or reflected bullet travels across the play field
- **THEN** the bullet remains clearly distinguishable from the background along its whole path
