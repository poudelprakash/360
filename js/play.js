var play = function(game) {

};

play.prototype = {
    create: function() {
        this.score = 0;
        this.maxLife = 10;
        this.life = this.maxLife;
        this.spawnDelay = 1600;
        this.spawnTimer = this.time.time;
        this.enemyRadius = this.world.height / 2.2;

        // Single source of truth for geometry: the defended circle and the
        // shield's orbit radius.
        this.circleRadius = 40; // drawn radius (Phaser 2 drawCircle takes a diameter)
        this.shieldRadius = 75;
        this.centerX = this.world.centerX;
        this.centerY = this.world.centerY;

        this.timer = this.time.create(false);
        this.timer.add(60000, this.endGame, this);
        this.timer.start();

        this.timerText = this.add.text(16, 16, '00:00', {
            font: '32px roboto_slabregular',
            fill: '#fff'
        });

        this.circle = this.add.graphics(this.centerX, this.centerY);
        this.circle.beginFill(0xbbada0, 1.0);
        this.circle.drawCircle(0, 0, this.circleRadius * 2);

        this.scoreText = this.add.text(this.centerX, this.centerY, '', {
            font: '32px roboto_slabregular',
            fill: '#fff'
        });
        this.scoreText.anchor.setTo(0.5);
        this.scoreText.align = 'center';

        this.lifeText = this.add.text(this.world.width - 16, 16,
            this.life + ' / ' + this.maxLife, {
            font: '32px roboto_slabregular',
            fill: '#fff'
        });
        this.lifeText.anchor.setTo(1, 0);

        this.hit = this.add.audio('hit');
        this.hit.volume = -0.3;

        this.physics.startSystem(Phaser.Physics.ARCADE);

        this.enemies = this.add.group();
        this.enemiesTotal = 1;
        this.redBullets = this.add.group();
        this.redBullets.enableBody = true;
        this.redBullets.physicsBodyType = Phaser.Physics.ARCADE;
        this.blueBullets = this.add.group();

        this.shield = this.add.sprite(this.centerX + this.shieldRadius, this.centerY, 'shield');
        this.physics.arcade.enable(this.shield);

        this.shield.angle = 0;
        this.shield.radius = this.shieldRadius;
        this.shield.scale.x = 0.8;
        this.shield.scale.y = 0.8;
        this.shield.anchor.setTo(0.5, 0.5);

        this.rotation = 0;
        this.rotationSpeed = 0.20;

        this.cursor = this.input.keyboard.createCursorKeys();
    },

    update: function() {
        this.scoreText.setText(this.score);
        this.moveShield();
        this.updateTimer();

        this.reflectBulletsHittingShield();
        this.physics.arcade.collide(this.blueBullets, this.enemies, this.deathHandler, null, this);
        this.checkMissedBullets();

        if (this.time.time > this.spawnTimer) {
            // Difficulty ramps over the round: 1 enemy for the first 20s,
            // 2 for the middle 20s, 3 for the final 20s.
            var elapsed = 60000 - this.timer.duration;
            if (elapsed <= 20000) {
                this.enemiesTotal = 1;
            } else if (elapsed <= 40000) {
                this.enemiesTotal = 2;
            } else {
                this.enemiesTotal = 3;
            }
            this.spawnWave();
        }
    },

    // A red bullet that reaches the defended circle costs one life.
    checkMissedBullets: function() {
        var radiusSquared = this.circleRadius * this.circleRadius;
        this.redBullets.forEachAlive(function(bullet) {
            var offsetX = bullet.x - this.centerX;
            var offsetY = bullet.y - this.centerY;
            if (offsetX * offsetX + offsetY * offsetY < radiusSquared) {
                bullet.kill();
                this.life--;
                this.lifeText.setText(this.life + ' / ' + this.maxLife);
                if (this.life <= 0) {
                    this.endGame();
                }
            }
        }, this);
    },

    deathHandler: function(blueBullet, enemy) {
        this.score++;
        blueBullet.kill();
        enemy.kill();
    },

    // Every spawn tick each surviving enemy fires again, then new enemies
    // top up to the difficulty target. In-flight bullets and enemy positions
    // are left alone across ticks.
    spawnWave: function() {
        this.enemies.forEachAlive(function(enemy) {
            this.fireBullet(enemy);
        }, this);

        while (this.enemies.countLiving() < this.enemiesTotal) {
            var enemyPosition = this.circlePoints(this.enemyRadius);
            var enemy = this.add.sprite(enemyPosition.x, enemyPosition.y, 'enemy');
            enemy.rotation = this.physics.arcade.angleToXY(enemy, this.centerX, this.centerY);
            enemy.scale.x = 3.5;
            enemy.scale.y = 3.5;
            enemy.anchor.setTo(0.5, 0.5);
            this.physics.arcade.enable(enemy);

            this.enemies.add(enemy);
            this.fireBullet(enemy);
        }

        this.spawnTimer = this.time.time + this.spawnDelay;
    },

    fireBullet: function(enemy) {
        var redBullet = this.add.sprite(enemy.x, enemy.y, 'redBullet');
        redBullet.anchor.setTo(0.5, 0.5);
        this.physics.arcade.enable(redBullet);
        redBullet.rotation = this.physics.arcade.angleToXY(redBullet, this.centerX, this.centerY);
        this.physics.arcade.moveToXY(redBullet, this.centerX, this.centerY, 500);
        this.redBullets.add(redBullet);
    },

    // Arcade physics boxes ignore rotation, so a rotated shield let bullets
    // through its corners. Test each bullet's leading tip against the shield
    // as drawn (rotated), and test the whole path travelled since the last
    // frame so a fast bullet cannot skip over the thin shield.
    reflectBulletsHittingShield: function() {
        var shield = this.shield;
        var halfLength = shield.width / 2;
        var halfThickness = shield.height / 2;
        var cosine = Math.cos(-shield.rotation);
        var sine = Math.sin(-shield.rotation);
        var frameSeconds = this.time.physicsElapsed || 1 / 60;

        var toShieldSpace = function(worldX, worldY) {
            var offsetX = worldX - shield.x;
            var offsetY = worldY - shield.y;
            return {
                along: offsetX * cosine - offsetY * sine,
                across: offsetX * sine + offsetY * cosine
            };
        };

        this.redBullets.forEachAlive(function(bullet) {
            var velocity = bullet.body.velocity;
            var speed = Math.sqrt(velocity.x * velocity.x + velocity.y * velocity.y);
            if (speed === 0) return;

            var tipDistance = bullet.width / 2;
            var tipX = bullet.x + velocity.x / speed * tipDistance;
            var tipY = bullet.y + velocity.y / speed * tipDistance;
            var tipNow = toShieldSpace(tipX, tipY);
            var tipBefore = toShieldSpace(tipX - velocity.x * frameSeconds, tipY - velocity.y * frameSeconds);

            var acrossMin = Math.min(tipNow.across, tipBefore.across);
            var acrossMax = Math.max(tipNow.across, tipBefore.across);
            var crossesThickness = acrossMax >= -halfThickness && acrossMin <= halfThickness;
            var withinLength = Math.abs(tipNow.along) <= halfLength || Math.abs(tipBefore.along) <= halfLength;

            if (crossesThickness && withinLength) {
                this.reflectBack(shield, bullet);
            }
        }, this);
    },

    reflectBack: function(shield, redBullet) {
        redBullet.kill();
        this.hit.play();

        var blueBullet = this.add.sprite(redBullet.position.x, redBullet.position.y, 'blueBullet');
        this.physics.arcade.enable(blueBullet);

        blueBullet.anchor.setTo(0.5, 0.5);
        blueBullet.rotation = redBullet.rotation;
        blueBullet.body.velocity.x = -2 * redBullet.body.velocity.x;
        blueBullet.body.velocity.y = -2 * redBullet.body.velocity.y;

        this.blueBullets.add(blueBullet);
    },

    updateTimer: function() {
        // Countdown displayed as minutes:seconds.
        var totalSeconds = Math.ceil(this.timer.duration / 1000);
        var minutes = Math.floor(totalSeconds / 60);
        var seconds = totalSeconds % 60;

        if (minutes < 10) minutes = '0' + minutes;
        if (seconds < 10) seconds = '0' + seconds;
        this.timerText.setText(minutes + ':' + seconds);
    },

    moveShield: function() {
        var pointer = this.input.activePointer;
        var pointerLeft = pointer.isDown && pointer.x < this.world.width / 2;
        var pointerRight = pointer.isDown && pointer.x >= this.world.width / 2;

        if (this.cursor.left.isDown || pointerLeft) {
            this.rotation -= this.rotationSpeed;
        } else if (this.cursor.right.isDown || pointerRight) {
            this.rotation += this.rotationSpeed;
        }

        this.shield.rotation = this.rotation + Math.PI / 2;
        this.shield.x = this.centerX + Math.cos(this.rotation) * (this.shield.radius + this.shield.height / 2);
        this.shield.y = this.centerY + Math.sin(this.rotation) * (this.shield.radius + this.shield.height / 2);
    },

    circlePoints: function(radius) {
        var angle = this.rnd.integerInRange(0, 360);
        var x = radius * Math.cos(this.math.degToRad(angle)) + this.centerX;
        var y = radius * Math.sin(this.math.degToRad(angle)) + this.centerY;

        return {
            x: x,
            y: y
        };
    },

    endGame: function() {
        var best = parseInt(localStorage.getItem('360-best') || '0', 10) || 0;
        if (this.score > best) {
            best = this.score;
            localStorage.setItem('360-best', String(best));
        }
        this.state.start('GameOver', true, false, this.score, best);
    }
};