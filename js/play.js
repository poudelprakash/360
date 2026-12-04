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
const TIMER_RING_RADIUS = CIRCLE_RADIUS + 14;
const LIFE_PIP_RADIUS = 6;
const LIFE_PIP_GAP = 8;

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
        const edge = THEME.spacing.extraLarge;

        this.timerText = themeText(this, edge, edge - 8, '01:00', 'heading').setOrigin(0, 0);
        themeText(this, edge, edge + 40, 'TIME', 'caption', THEME.text.muted).setOrigin(0, 0);

        this.livesPips = this.add.graphics();
        this.livesText = themeText(this, this.scale.width - edge, edge + 40, '', 'caption', THEME.text.muted).setOrigin(1, 0);
        this.updateLivesText();

        // Countdown ring around the core: drains as the round runs out.
        this.timerRing = this.add.graphics();
        this.add.graphics({ x: this.centerX, y: this.centerY })
            .fillStyle(THEME.colors.core, 1)
            .fillCircle(0, 0, CIRCLE_RADIUS);

        this.scoreText = themeText(this, this.centerX, this.centerY, '0', 'heading', THEME.text.onCore).setOrigin(0.5);

        this.hitSound = this.sound.add('hit', { volume: 0.3 });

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

    // Lives as pips (filled = left, outlined = lost) plus a text label, so
    // the count never depends on colour alone.
    updateLivesText() {
        const edge = THEME.spacing.extraLarge;
        const pipStep = LIFE_PIP_RADIUS * 2 + LIFE_PIP_GAP;
        const firstPipX = this.scale.width - edge - LIFE_PIP_RADIUS - (MAX_LIVES - 1) * pipStep;
        const pipY = edge + 12;

        this.livesPips.clear();
        for (let lifeIndex = 0; lifeIndex < MAX_LIVES; lifeIndex++) {
            const pipX = firstPipX + lifeIndex * pipStep;
            if (lifeIndex < this.lives) {
                this.livesPips.fillStyle(THEME.colors.core, 1);
                this.livesPips.fillCircle(pipX, pipY, LIFE_PIP_RADIUS);
            } else {
                this.livesPips.lineStyle(2, THEME.colors.track, 1);
                this.livesPips.strokeCircle(pipX, pipY, LIFE_PIP_RADIUS - 1);
            }
        }
        this.livesText.setText(this.lives + ' / ' + MAX_LIVES + ' LIVES');
    }

    drawTimerRing(remainingFraction) {
        const startAngle = -Math.PI / 2;
        this.timerRing.clear();
        this.timerRing.lineStyle(4, THEME.colors.track, 1);
        this.timerRing.strokeCircle(this.centerX, this.centerY, TIMER_RING_RADIUS);
        if (remainingFraction > 0) {
            this.timerRing.lineStyle(4, THEME.colors.core, 1);
            this.timerRing.beginPath();
            this.timerRing.arc(this.centerX, this.centerY, TIMER_RING_RADIUS,
                startAngle, startAngle + remainingFraction * Math.PI * 2);
            this.timerRing.strokePath();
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
                this.updateLivesText();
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
        enemy.destroy();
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
        this.hitSound.play();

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

    updateTimer() {
        const remainingMs = this.roundTimer.getRemaining();
        this.drawTimerRing(remainingMs / ROUND_DURATION_MS);
        const totalSeconds = Math.ceil(remainingMs / 1000);
        const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
        const seconds = String(totalSeconds % 60).padStart(2, '0');
        this.timerText.setText(minutes + ':' + seconds);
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

    randomPointOnCircle(radius) {
        const angle = Phaser.Math.DegToRad(Phaser.Math.Between(0, 360));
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
