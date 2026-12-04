const ROUND_DURATION_MS = 60000;
const MAX_LIVES = 10;
const SPAWN_DELAY_MS = 1600;
const BULLET_SPEED = 500;
const REFLECTED_SPEED_FACTOR = 2;
const CIRCLE_RADIUS = 40;
const SHIELD_ORBIT_RADIUS = 75;
const SHIELD_SCALE = 0.8;
const ENEMY_SCALE = 3.5;
// Radians per 60 Hz frame (the Phaser 2 timing); scaled by elapsed time.
const SHIELD_SPEED_PER_FRAME = 0.20;
const FRAME_MS_AT_60_HZ = 1000 / 60;
const URGENT_SECONDS = 10;
const TIMER_CHIP = { width: 156, height: 56, top: 24, iconRadius: 12 };
const TIMER_BLOCKED_HALF_ARC_DEGREES = 25;
// The stopwatch hand ticks once a second, a twelfth of a turn per tick,
// snapping into place over the first part of each second.
const HAND_TICKS_PER_TURN = 12;
const HAND_SNAP_MS = 120;
const ENEMY_BURST = { durationMs: 360, shardCount: 8, shardSize: 9, shardDistance: 64, growScale: 1.5 };
const HUD_DEPTH = 10;
const HEALTH_RING_RADIUS = CIRCLE_RADIUS + 14;
const HEALTH_SEGMENT_GAP_RADIANS = 0.08;

class Play extends Phaser.Scene {
    constructor() {
        super('Play');
    }

    create() {
        this.centerX = this.scale.width / 2;
        this.centerY = this.scale.height / 2;
        this.enemyRadius = this.scale.height / 2.2;

        this.score = 0;
        this.lives = MAX_LIVES;
        this.targetEnemyCount = 1;
        this.nextSpawnAt = this.time.now;
        this.hasEnded = false;

        this.roundTimer = this.time.delayedCall(ROUND_DURATION_MS, this.endGame, ['time'], this);

        fadeSceneIn(this);
        this.createTimerChip();


        // Health ring around the core: one segment per life.
        this.healthRing = this.add.graphics();
        this.add.graphics({ x: this.centerX, y: this.centerY })
            .fillStyle(THEME.colors.core, 1)
            .fillCircle(0, 0, CIRCLE_RADIUS);

        this.scoreText = themeText(this, this.centerX, this.centerY, '0', 'heading', THEME.text.onCore).setOrigin(0.5);
        this.updateHealth();

        // Sound is optional: if it failed to load, the game still runs.
        this.hitSound = this.cache.audio.exists('hit') ? this.sound.add('hit', { volume: 0.3 }) : null;

        this.enemies = this.physics.add.group();
        this.redBullets = this.physics.add.group();
        this.blueBullets = this.physics.add.group();
        this.physics.add.collider(this.blueBullets, this.enemies, this.destroyEnemy, null, this);

        this.shieldAngle = 0;
        this.shield = this.add.image(0, 0, 'shield').setScale(SHIELD_SCALE).setOrigin(0.5);
        this.placeShield();

        this.cursorKeys = this.input.keyboard.createCursorKeys();
    }

    update(time, delta) {
        this.moveShield(delta);
        this.updateTimer();
        this.reflectBulletsHittingShield(delta);
        this.checkMissedBullets();
        this.removeOffscreenBullets();

        if (this.time.now > this.nextSpawnAt) {
            const elapsedMs = ROUND_DURATION_MS - this.roundTimer.getRemaining();
            if (elapsedMs <= 20000) {
                this.targetEnemyCount = 1;
            } else if (elapsedMs <= 40000) {
                this.targetEnemyCount = 2;
            } else {
                this.targetEnemyCount = 3;
            }
            this.spawnWave();
        }
    }

    // Lives are shown only by the health ring around the core.
    updateHealth() {
        this.drawHealthRing();
    }

    healthColor() {
        if (this.lives >= 8) return THEME.colors.healthFull;
        if (this.lives >= 5) return THEME.colors.healthGood;
        if (this.lives >= 3) return THEME.colors.healthLow;
        return THEME.colors.healthCritical;
    }

    // Ten segments clockwise from the top: remaining lives in the health
    // colour, lost ones in the track colour.
    drawHealthRing() {
        const segmentAngle = (Math.PI * 2) / MAX_LIVES;
        const topAngle = -Math.PI / 2;
        this.healthRing.clear();
        for (let segmentIndex = 0; segmentIndex < MAX_LIVES; segmentIndex++) {
            const isRemaining = segmentIndex < this.lives;
            const startAngle = topAngle + segmentIndex * segmentAngle + HEALTH_SEGMENT_GAP_RADIANS / 2;
            const endAngle = startAngle + segmentAngle - HEALTH_SEGMENT_GAP_RADIANS;
            this.healthRing.lineStyle(6, isRemaining ? this.healthColor() : THEME.colors.track, 1);
            this.healthRing.beginPath();
            this.healthRing.arc(this.centerX, this.centerY, HEALTH_RING_RADIUS, startAngle, endAngle);
            this.healthRing.strokePath();
        }
    }

    popScore() {
        this.scoreText.setText(String(this.score));
        if (prefersReducedMotion()) return;
        this.tweens.killTweensOf(this.scoreText);
        this.scoreText.setScale(1.15);
        this.tweens.add({ targets: this.scoreText, scale: 1, duration: THEME.motion.fastMs, ease: 'Cubic.easeOut' });
    }

    // A red bullet that reaches the defended circle costs one life.
    checkMissedBullets() {
        const radiusSquared = CIRCLE_RADIUS * CIRCLE_RADIUS;
        this.redBullets.getChildren().slice().forEach((bullet) => {
            if (this.hasEnded) return;
            const offsetX = bullet.x - this.centerX;
            const offsetY = bullet.y - this.centerY;
            if (offsetX * offsetX + offsetY * offsetY < radiusSquared) {
                bullet.destroy();
                this.lives--;
                this.updateHealth();
                if (this.lives <= 0) {
                    this.endGame('lives');
                }
            }
        });
    }

    destroyEnemy(blueBullet, enemy) {
        this.score++;
        this.popScore();
        blueBullet.destroy();
        // Take the enemy out of play now (no more hits or shots), then animate.
        this.enemies.remove(enemy);
        enemy.body.enable = false;
        this.playEnemyBurst(enemy);
    }

    // Short, flat break-up: the enemy flashes, swells and fades while shards
    // fly outward. Reduced motion removes it at once.
    playEnemyBurst(enemy) {
        if (prefersReducedMotion()) {
            enemy.destroy();
            return;
        }

        enemy.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
        this.tweens.add({
            targets: enemy,
            scale: enemy.scale * ENEMY_BURST.growScale,
            alpha: 0,
            duration: ENEMY_BURST.durationMs,
            ease: 'Cubic.easeOut',
            onComplete: () => enemy.destroy()
        });

        for (let shardIndex = 0; shardIndex < ENEMY_BURST.shardCount; shardIndex++) {
            const direction = (Math.PI * 2 * shardIndex) / ENEMY_BURST.shardCount + enemy.rotation;
            const shard = this.add.rectangle(enemy.x, enemy.y, ENEMY_BURST.shardSize, ENEMY_BURST.shardSize, THEME.colors.hostile);
            shard.rotation = direction;
            this.tweens.add({
                targets: shard,
                x: enemy.x + Math.cos(direction) * ENEMY_BURST.shardDistance,
                y: enemy.y + Math.sin(direction) * ENEMY_BURST.shardDistance,
                scale: 0.5,
                alpha: 0,
                duration: ENEMY_BURST.durationMs,
                ease: 'Cubic.easeOut',
                onComplete: () => shard.destroy()
            });
        }
    }

    // Every spawn tick each surviving enemy fires again, then new enemies
    // top up to the difficulty target. In-flight bullets and enemy positions
    // are left alone across ticks.
    spawnWave() {
        this.enemies.getChildren().forEach((enemy) => this.fireBullet(enemy));

        while (this.enemies.countActive(true) < this.targetEnemyCount) {
            const position = this.randomPointOnCircle(this.enemyRadius);
            const enemy = this.enemies.create(position.x, position.y, 'enemy');
            enemy.setScale(ENEMY_SCALE).setOrigin(0.5);
            enemy.rotation = Phaser.Math.Angle.Between(enemy.x, enemy.y, this.centerX, this.centerY);
            this.fireBullet(enemy);
        }

        this.nextSpawnAt = this.time.now + SPAWN_DELAY_MS;
    }

    fireBullet(enemy) {
        const redBullet = this.redBullets.create(enemy.x, enemy.y, 'redBullet');
        redBullet.setOrigin(0.5);
        redBullet.rotation = Phaser.Math.Angle.Between(redBullet.x, redBullet.y, this.centerX, this.centerY);
        this.physics.moveTo(redBullet, this.centerX, this.centerY, BULLET_SPEED);
    }

    // Test each bullet's leading tip against the shield as drawn (rotated),
    // over the whole path travelled since the last frame, so a fast bullet
    // cannot slip past the shield's corners or skip over it.
    reflectBulletsHittingShield(delta) {
        const shield = this.shield;
        const halfLength = shield.displayWidth / 2;
        const halfThickness = shield.displayHeight / 2;
        const cosine = Math.cos(-shield.rotation);
        const sine = Math.sin(-shield.rotation);
        const frameSeconds = (delta || FRAME_MS_AT_60_HZ) / 1000;

        const toShieldSpace = (worldX, worldY) => {
            const offsetX = worldX - shield.x;
            const offsetY = worldY - shield.y;
            return {
                along: offsetX * cosine - offsetY * sine,
                across: offsetX * sine + offsetY * cosine
            };
        };

        this.redBullets.getChildren().slice().forEach((bullet) => {
            const velocity = bullet.body.velocity;
            const speed = Math.hypot(velocity.x, velocity.y);
            if (speed === 0) return;

            const tipDistance = bullet.displayWidth / 2;
            const tipX = bullet.x + velocity.x / speed * tipDistance;
            const tipY = bullet.y + velocity.y / speed * tipDistance;
            const tipNow = toShieldSpace(tipX, tipY);
            const tipBefore = toShieldSpace(tipX - velocity.x * frameSeconds, tipY - velocity.y * frameSeconds);

            const acrossMin = Math.min(tipNow.across, tipBefore.across);
            const acrossMax = Math.max(tipNow.across, tipBefore.across);
            const crossesThickness = acrossMax >= -halfThickness && acrossMin <= halfThickness;
            const withinLength = Math.abs(tipNow.along) <= halfLength || Math.abs(tipBefore.along) <= halfLength;

            if (crossesThickness && withinLength) {
                this.reflectBullet(bullet);
            }
        });
    }

    reflectBullet(redBullet) {
        const { x, y, rotation } = redBullet;
        const velocityX = redBullet.body.velocity.x;
        const velocityY = redBullet.body.velocity.y;

        redBullet.destroy();
        if (this.hitSound) this.hitSound.play();

        const blueBullet = this.blueBullets.create(x, y, 'blueBullet');
        blueBullet.setOrigin(0.5);
        blueBullet.rotation = rotation;
        blueBullet.body.setVelocity(-REFLECTED_SPEED_FACTOR * velocityX, -REFLECTED_SPEED_FACTOR * velocityY);
    }

    // Reflected bullets that leave the world are removed so they don't pile up.
    removeOffscreenBullets() {
        const margin = 50;
        this.blueBullets.getChildren().slice().forEach((bullet) => {
            const isOffscreen = bullet.x < -margin || bullet.x > this.scale.width + margin
                || bullet.y < -margin || bullet.y > this.scale.height + margin;
            if (isOffscreen) {
                bullet.destroy();
            }
        });
    }

    // Timer chip, top centre: a stopwatch icon whose hand sweeps with the
    // remaining time, then the countdown. Coral in the last 10 seconds.
    createTimerChip() {
        const chipLeft = this.centerX - TIMER_CHIP.width / 2;
        const chipCenterY = TIMER_CHIP.top + TIMER_CHIP.height / 2;
        this.add.graphics()
            .setDepth(HUD_DEPTH)
            .fillStyle(THEME.colors.surface, 1)
            .fillRoundedRect(chipLeft, TIMER_CHIP.top, TIMER_CHIP.width, TIMER_CHIP.height, TIMER_CHIP.height / 2);

        this.timerIconCenter = { x: chipLeft + THEME.spacing.large + TIMER_CHIP.iconRadius, y: chipCenterY + 2 };
        this.timerIcon = this.add.graphics().setDepth(HUD_DEPTH);
        const textLeft = this.timerIconCenter.x + TIMER_CHIP.iconRadius + THEME.spacing.medium;
        this.timerText = themeText(this, textLeft, chipCenterY, '1:00', 'hud').setOrigin(0, 0.5).setDepth(HUD_DEPTH);
    }

    // Angle of the ticking hand for the time elapsed in the round.
    stopwatchHandAngle(elapsedMs) {
        const tickAngle = (Math.PI * 2) / HAND_TICKS_PER_TURN;
        const completedTicks = Math.floor(elapsedMs / 1000);
        const intoTickMs = elapsedMs % 1000;
        const snapProgress = prefersReducedMotion() ? 1 : Math.min(1, intoTickMs / HAND_SNAP_MS);
        const easedSnap = 1 - Math.pow(1 - snapProgress, 3);
        const ticks = completedTicks === 0 ? 0 : completedTicks - 1 + easedSnap;
        return -Math.PI / 2 + ticks * tickAngle;
    }

    drawTimerIcon(elapsedMs, color) {
        const { x, y } = this.timerIconCenter;
        const radius = TIMER_CHIP.iconRadius;
        const handAngle = this.stopwatchHandAngle(elapsedMs);
        this.timerIcon.clear();
        this.timerIcon.lineStyle(3, color, 1);
        this.timerIcon.strokeCircle(x, y, radius);
        this.timerIcon.fillStyle(color, 1);
        this.timerIcon.fillRoundedRect(x - 4, y - radius - 7, 8, 4, 2);
        this.timerIcon.lineBetween(x, y, x + Math.cos(handAngle) * (radius - 4), y + Math.sin(handAngle) * (radius - 4));
    }

    updateTimer() {
        const remainingMs = this.roundTimer.getRemaining();
        const totalSeconds = Math.ceil(remainingMs / 1000);
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = String(totalSeconds % 60).padStart(2, '0');
        const isUrgent = totalSeconds <= URGENT_SECONDS;

        this.timerText.setText(minutes + ':' + seconds);
        this.timerText.setColor(isUrgent ? THEME.text.hostile : THEME.text.primary);
        this.drawTimerIcon(ROUND_DURATION_MS - remainingMs, isUrgent ? THEME.colors.hostile : THEME.colors.core);
    }

    // Keyboard arrows, or hold the left/right half of the screen.
    moveShield(delta) {
        const pointer = this.input.activePointer;
        const isPointerLeft = pointer.isDown && pointer.x < this.scale.width / 2;
        const isPointerRight = pointer.isDown && pointer.x >= this.scale.width / 2;
        const step = SHIELD_SPEED_PER_FRAME * ((delta || FRAME_MS_AT_60_HZ) / FRAME_MS_AT_60_HZ);

        if (this.cursorKeys.left.isDown || isPointerLeft) {
            this.shieldAngle -= step;
        } else if (this.cursorKeys.right.isDown || isPointerRight) {
            this.shieldAngle += step;
        }
        this.placeShield();
    }

    placeShield() {
        const orbit = SHIELD_ORBIT_RADIUS + this.shield.displayHeight / 2;
        this.shield.rotation = this.shieldAngle + Math.PI / 2;
        this.shield.x = this.centerX + Math.cos(this.shieldAngle) * orbit;
        this.shield.y = this.centerY + Math.sin(this.shieldAngle) * orbit;
    }

    // Any angle except the arc behind the timer chip at the top, so enemies
    // never hide under the HUD. 270 degrees is straight up.
    randomPointOnCircle(radius) {
        const blockedStart = 270 - TIMER_BLOCKED_HALF_ARC_DEGREES;
        const blockedWidth = TIMER_BLOCKED_HALF_ARC_DEGREES * 2;
        let degrees = Phaser.Math.Between(0, 359 - blockedWidth);
        if (degrees >= blockedStart) {
            degrees += blockedWidth;
        }
        const angle = Phaser.Math.DegToRad(degrees);
        return {
            x: radius * Math.cos(angle) + this.centerX,
            y: radius * Math.sin(angle) + this.centerY
        };
    }

    // reason: 'time' when the round timer runs out, 'lives' when lives do.
    endGame(reason) {
        if (this.hasEnded) return;
        this.hasEnded = true;

        const previousBest = readBestScore();
        const bestScore = saveBestScore(this.score);
        this.scene.start('GameOver', {
            score: this.score,
            bestScore,
            isNewBest: this.score > previousBest,
            reason: reason === 'lives' ? 'lives' : 'time'
        });
    }
}
