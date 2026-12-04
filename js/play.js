const ROUND_DURATION_MS = 60000;
const MAX_LIVES = 10;
const REFLECTED_SPEED_FACTOR = 2;
const CIRCLE_RADIUS = 40;
const SHIELD_ORBIT_RADIUS = 75;
const SHIELD_SCALE = 0.8;
const ENEMY_SCALE = 3.5;
const SOUND_VOLUME = 0.3;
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
        this.nextSpawnAtMs = this.time.now;
        this.hasEnded = false;

        // Difficulty numbers live in one frozen set so a later change can
        // vary them per level (see js/tuning.js).
        this.difficulty = DEFAULT_DIFFICULTY;
        this.lastShotReleasedAtMs = -Infinity;
        this.windUpGraphics = this.add.graphics();

        this.roundTimer = this.time.delayedCall(ROUND_DURATION_MS, this.endGame, ['time'], this);

        fadeSceneIn(this);
        this.createTimerChip();


        // Health ring around the core: one segment per life.
        this.healthRing = this.add.graphics();
        this.core = this.add.graphics({ x: this.centerX, y: this.centerY });
        this.drawCore(THEME.colors.core);

        this.scoreText = themeText(this, this.centerX, this.centerY, '0', 'heading', THEME.text.onCore).setOrigin(0.5);
        this.updateHealth();

        // Sound is optional: if it failed to load, the game still runs.
        this.hitSound = this.cache.audio.exists('hit') ? this.sound.add('hit', { volume: SOUND_VOLUME }) : null;
        this.missSound = this.cache.audio.exists('miss') ? this.sound.add('miss', { volume: SOUND_VOLUME }) : null;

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
        this.updateEnemyFiring();
        this.reflectBulletsHittingShield(delta);
        this.checkMissedBullets();
        this.removeOffscreenBullets();

        if (this.time.now >= this.nextSpawnAtMs) {
            const elapsedMs = ROUND_DURATION_MS - this.roundTimer.getRemaining();
            this.targetEnemyCount = this.enemyCountForElapsedMs(elapsedMs);
            this.spawnWave();
            this.nextSpawnAtMs = this.time.now + this.difficulty.enemyCooldownMs;
        }
    }

    // Enemy count target once the given round time has elapsed, from the
    // tuning table rather than a chain of if statements.
    enemyCountForElapsedMs(elapsedMs) {
        let targetCount = 0;
        this.difficulty.enemyCountByElapsedMs.forEach((stage) => {
            if (elapsedMs >= stage.afterElapsedMs) {
                targetCount = stage.count;
            }
        });
        return targetCount;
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
                this.playLifeLostFeedback();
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
        // Leaving the group also cancels any wind-up: the firing update only
        // walks the group, so a destroyed enemy can never release a bullet.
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

    // Tops up to the difficulty target. New enemies start as 'arriving' and
    // never fire on the frame they appear; the firing scheduler below gives
    // each enemy its own wind-up. In-flight bullets and enemy positions are
    // left alone across spawn ticks.
    spawnWave() {
        while (this.enemies.countActive(true) < this.targetEnemyCount) {
            const position = this.randomPointOnCircle(this.enemyRadius);
            const enemy = this.enemies.create(position.x, position.y, 'enemy');
            enemy.setScale(ENEMY_SCALE).setOrigin(0.5);
            enemy.rotation = Phaser.Math.Angle.Between(enemy.x, enemy.y, this.centerX, this.centerY);
            enemy.fireState = 'arriving';
        }
    }

    // Each enemy runs its own cycle: arriving, winding up, cooling down.
    // The scheduler starts one wind-up at a time and keeps releases at least
    // minShotGapMs apart, so enemies never fire in the same instant (GR-014).
    updateEnemyFiring() {
        this.advanceWindUps();
        this.startNextWindUp();
    }

    advanceWindUps() {
        this.windUpGraphics.clear();
        this.enemies.getChildren().forEach((enemy) => {
            if (enemy.fireState !== 'windingUp') return;
            const elapsedWarningMs = this.time.now - enemy.windUpStartedAtMs;
            const progress = Math.min(1, elapsedWarningMs / this.difficulty.warningMs);
            this.drawWindUp(enemy, progress);
            if (progress >= 1) {
                this.releaseShot(enemy);
            }
        });
    }

    startNextWindUp() {
        const hasWindingUpEnemy = this.enemies.getChildren().some((enemy) => enemy.fireState === 'windingUp');
        if (hasWindingUpEnemy) return;
        const isGapSatisfied = this.time.now - this.lastShotReleasedAtMs >= this.difficulty.minShotGapMs;
        if (!isGapSatisfied) return;
        const readyEnemy = this.enemies.getChildren().find((enemy) => this.canStartWindUp(enemy));
        if (!readyEnemy) return;
        readyEnemy.fireState = 'windingUp';
        readyEnemy.windUpStartedAtMs = this.time.now;
    }

    canStartWindUp(enemy) {
        if (enemy.fireState === 'arriving') return true;
        return enemy.fireState === 'coolingDown' && this.time.now >= enemy.cooldownUntilMs;
    }

    releaseShot(enemy) {
        enemy.setScale(ENEMY_SCALE);
        enemy.fireState = 'coolingDown';
        enemy.cooldownUntilMs = this.time.now + this.difficulty.enemyCooldownMs;
        this.lastShotReleasedAtMs = this.time.now;
        this.fireBullet(enemy);
    }

    // Telegraph by shape and motion, not colour alone (GR-012): the enemy
    // swells while a thin hostile line grows from it toward the core over the
    // warning time. Reduced motion shows the full line at once and no swell.
    drawWindUp(enemy, progress) {
        const isReducedMotion = prefersReducedMotion();
        const drawnProgress = isReducedMotion ? 1 : progress;
        if (!isReducedMotion) {
            const swellScale = ENEMY_SCALE * (1 + (THEME.windUp.enemySwellScale - 1) * progress);
            enemy.setScale(swellScale);
        }
        const angle = Phaser.Math.Angle.Between(enemy.x, enemy.y, this.centerX, this.centerY);
        const distanceToCore = Math.hypot(this.centerX - enemy.x, this.centerY - enemy.y);
        const lineLength = Math.max(0, distanceToCore - CIRCLE_RADIUS) * drawnProgress;
        this.windUpGraphics.lineStyle(THEME.windUp.lineWidth, THEME.colors.hostile, 1);
        this.windUpGraphics.lineBetween(enemy.x, enemy.y,
            enemy.x + Math.cos(angle) * lineLength,
            enemy.y + Math.sin(angle) * lineLength);
    }

    fireBullet(enemy) {
        const redBullet = this.redBullets.create(enemy.x, enemy.y, 'redBullet');
        redBullet.setOrigin(0.5);
        redBullet.rotation = Phaser.Math.Angle.Between(redBullet.x, redBullet.y, this.centerX, this.centerY);
        this.physics.moveTo(redBullet, this.centerX, this.centerY, this.difficulty.bulletSpeed);
    }

    // A lost life must be unmistakable (GR-015): flash the core in the
    // critical colour, shake the camera, and play a miss sound distinct from
    // the reflect. Reduced motion drops the shake, keeps flash and sound.
    playLifeLostFeedback() {
        if (this.missSound) this.missSound.play();
        this.flashCore();
        if (!prefersReducedMotion()) {
            this.cameras.main.shake(THEME.lifeLost.cameraShakeMs, THEME.lifeLost.cameraShakeIntensity);
        }
    }

    flashCore() {
        this.drawCore(THEME.colors.healthCritical);
        this.time.delayedCall(THEME.lifeLost.coreFlashMs, () => this.drawCore(THEME.colors.core));
    }

    drawCore(color) {
        this.core.clear();
        this.core.fillStyle(color, 1);
        this.core.fillCircle(0, 0, CIRCLE_RADIUS);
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

    // Arrow keys take precedence (GR-018); otherwise a pressed pointer aims
    // the shield at that point (GR-016). Both turn at the same bounded speed
    // (GR-017).
    moveShield(delta) {
        const frameSeconds = (delta || FRAME_MS_AT_60_HZ) / 1000;
        const maxTurnRadians = this.difficulty.shieldTurnRadiansPerSecond * frameSeconds;
        const pointer = this.input.activePointer;

        if (this.cursorKeys.left.isDown) {
            this.shieldAngle -= maxTurnRadians;
        } else if (this.cursorKeys.right.isDown) {
            this.shieldAngle += maxTurnRadians;
        } else if (pointer.isDown) {
            const pointerAngle = Phaser.Math.Angle.Between(this.centerX, this.centerY, pointer.x, pointer.y);
            this.turnToward(pointerAngle, maxTurnRadians);
        }
        this.placeShield();
    }

    // Turn toward targetAngle by the shortest way round, never by more than
    // maxTurnRadians, and stop on arrival.
    turnToward(targetAngle, maxTurnRadians) {
        const angleDifference = Phaser.Math.Angle.Wrap(targetAngle - this.shieldAngle);
        const clampedTurn = Math.max(-maxTurnRadians, Math.min(maxTurnRadians, angleDifference));
        this.shieldAngle += clampedTurn;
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
