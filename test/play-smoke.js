// Smoke test for js/play.js logic using a minimal Phaser 2 stub.
// Run: npm test
const fileSystem = require('fs');
const path = require('path');

let failureCount = 0;
function check(name, passed, detail) {
    if (passed) {
        console.log('PASS', name);
        return;
    }
    failureCount++;
    console.log('FAIL', name, detail === undefined ? '' : JSON.stringify(detail));
}

// ---- localStorage stub
const storage = {};
global.localStorage = {
    getItem: (key) => (key in storage ? storage[key] : null),
    setItem: (key, value) => { storage[key] = String(value); }
};

// ---- Phaser 2 stubs. They must behave like the real API, awkward parts included.
function makeGroup() {
    return {
        children: [],
        // Real Phaser 2: length counts dead children too; countLiving() does not.
        get length() { return this.children.length; },
        countLiving() { return this.children.filter((sprite) => sprite.alive).length; },
        add(sprite) { this.children.push(sprite); },
        // Real Phaser 2: forEach visits dead children too; forEachAlive skips them.
        forEach(callback, context) {
            this.children.slice().forEach((sprite) => callback.call(context || sprite, sprite));
        },
        forEachAlive(callback, context) {
            this.children.filter((sprite) => sprite.alive).forEach((sprite) => callback.call(context || sprite, sprite));
        },
        kill() {}
    };
}

function makeSprite(x, y) {
    return {
        x, y, alive: true, rotation: 0, angle: 0, scale: { x: 1, y: 1 },
        height: 50, radius: 0, anchor: { setTo() {} },
        body: { velocity: { x: 0, y: 0 } },
        inWorld: true,
        kill() { this.alive = false; },
        events: { onInputDown: { add() {} } }
    };
}

function makeText(x, y, content) {
    return { x, y, content, anchor: { setTo() {} }, setText(newContent) { this.content = String(newContent); } };
}

function makePlayScene() {
    const playScene = Object.create(global.play.prototype);
    let roundTimer = null;
    playScene.time = {
        time: 0,
        tick(elapsedMs) { if (roundTimer) roundTimer.tick(elapsedMs); },
        create: () => (roundTimer = {
            duration: 60000,
            add(durationMs, callback, context) { this.onComplete = { callback, context }; },
            start() {},
            tick(elapsedMs) {
                playScene.time.time += elapsedMs;
                if (this.duration > 0) this.duration = Math.max(0, this.duration - elapsedMs);
                if (this.duration === 0 && this.onComplete) this.onComplete.callback.call(this.onComplete.context);
            }
        })
    };
    playScene.world = { width: 800, height: 600, centerX: 400, centerY: 300 };
    playScene.add = {
        graphics: () => ({ beginFill() {}, drawCircle() {} }),
        text: (x, y, content) => makeText(x, y, content),
        audio: () => ({ volume: 0, play() {} }),
        sprite: (x, y) => makeSprite(x, y),
        group: () => makeGroup()
    };
    playScene.physics = {
        startSystem() {},
        arcade: {
            enable() {},
            overlap() {},
            collide() {},
            angleToXY: (sprite, x, y) => Math.atan2(y - sprite.y, x - sprite.x),
            moveToXY(sprite, x, y, speed) {
                const angle = Math.atan2(y - sprite.y, x - sprite.x);
                sprite.body.velocity.x = Math.cos(angle) * speed;
                sprite.body.velocity.y = Math.sin(angle) * speed;
            }
        }
    };
    playScene.input = {
        keyboard: { createCursorKeys: () => ({ left: { isDown: false }, right: { isDown: false } }) },
        activePointer: { isDown: false, x: 0 }
    };
    playScene.rnd = { integerInRange: (minimum) => minimum };
    playScene.math = { degToRad: (degrees) => degrees * Math.PI / 180 };
    playScene.state = { starts: [], start(stateName, ...stateArgs) { this.starts.push([stateName, stateArgs]); } };
    playScene.create();
    return playScene;
}

// ---- load play.js (it declares `var play = ...`)
global.Phaser = { Physics: { ARCADE: 0 } };
const playSource = fileSystem.readFileSync(path.join(__dirname, '..', 'js', 'play.js'), 'utf8');
global.play = new Function(playSource + '\nreturn play;')();

// ---- GR-002: timer shows minutes:seconds
{
    const playScene = makePlayScene();
    playScene.updateTimer();
    check('GR-002 timer shows 01:00 at start', playScene.timerText.content === '01:00', playScene.timerText.content);
    playScene.timer.duration = 59400;
    playScene.updateTimer();
    check('GR-002 timer shows 01:00 for 59.4s remaining (ceil)', playScene.timerText.content === '01:00', playScene.timerText.content);
    playScene.timer.duration = 30000;
    playScene.updateTimer();
    check('GR-002 timer shows 00:30 at 30s', playScene.timerText.content === '00:30', playScene.timerText.content);
}

// ---- GR-003: spawn ticks are stable
{
    const playScene = makePlayScene();
    playScene.spawnWave(); // spawn tick 1: 1 enemy
    check('GR-003 first wave spawns 1 enemy', playScene.enemies.countLiving() === 1, playScene.enemies.countLiving());
    const firstEnemy = playScene.enemies.children[0];
    const firstBullet = playScene.redBullets.children[0];
    playScene.time.tick(1600);
    playScene.update(); // spawn tick 2 while the bullet is in flight
    check('GR-003 bullet survives spawn tick', firstBullet.alive === true);
    check('GR-003 enemy not repositioned',
        playScene.enemies.countLiving() === 1 && playScene.enemies.children[0] === firstEnemy);
    playScene.timer.duration = 30000; // 30s elapsed -> target of 2 enemies
    playScene.time.tick(1600);
    playScene.update();
    check('GR-003 spawns up to target of 2', playScene.enemies.countLiving() === 2, playScene.enemies.countLiving());
}

// ---- GR-001: loss condition
{
    const playScene = makePlayScene();
    check('GR-001 starts with 10 lives', playScene.life === 10 && playScene.maxLife === 10);
    const bulletOutsideCircle = makeSprite(400 + 100, 300);
    playScene.redBullets.add(bulletOutsideCircle);
    playScene.checkMissedBullets();
    check('GR-001 bullet outside circle does not cost life', playScene.life === 10 && bulletOutsideCircle.alive);
    const bulletInsideCircle = makeSprite(400 + 30, 300); // inside the drawn 40px radius
    playScene.redBullets.add(bulletInsideCircle);
    playScene.checkMissedBullets();
    check('GR-001 bullet inside circle costs a life', playScene.life === 9 && !bulletInsideCircle.alive);
    check('GR-001 HUD life text updates', playScene.lifeText.content === '9 / 10', playScene.lifeText.content);
    for (let missIndex = 0; missIndex < 9; missIndex++) {
        playScene.redBullets.add(makeSprite(400, 300));
    }
    playScene.checkMissedBullets();
    check('GR-001 game ends at 0 lives',
        playScene.life === 0 && playScene.state.starts.some((stateStart) => stateStart[0] === 'GameOver'));
}

// ---- GR-004: bullets aimed at center coordinates
{
    const playScene = makePlayScene();
    const enemyAboveCenter = makeSprite(400, 100);
    playScene.fireBullet(enemyAboveCenter);
    const velocity = playScene.redBullets.children[0].body.velocity;
    check('GR-004 bullet velocity points at center', Math.abs(velocity.x) < 1e-9 && velocity.y > 0, velocity);
}

// ---- GR-006: pointer steering
{
    const playScene = makePlayScene();
    const startRotation = playScene.rotation;
    playScene.input.activePointer = { isDown: true, x: 100 }; // left half
    playScene.moveShield();
    check('GR-006 pointer left rotates CCW', playScene.rotation < startRotation);
    const rotationAfterLeft = playScene.rotation;
    playScene.input.activePointer = { isDown: true, x: 700 }; // right half
    playScene.moveShield();
    check('GR-006 pointer right rotates CW', playScene.rotation > rotationAfterLeft);
    playScene.input.activePointer = { isDown: false, x: 0 };
    const restingRotation = playScene.rotation;
    playScene.moveShield();
    check('GR-006 no input holds rotation', playScene.rotation === restingRotation);
}

// ---- GR-007: best score persistence
{
    const firstRound = makePlayScene();
    firstRound.score = 5;
    firstRound.endGame();
    check('GR-007 best score stored', storage['360-best'] === '5', storage);
    const secondRound = makePlayScene();
    secondRound.score = 3;
    secondRound.endGame();
    check('GR-007 lower score does not overwrite best', storage['360-best'] === '5', storage);
    const gameOverStart = secondRound.state.starts[secondRound.state.starts.length - 1];
    const gameOverArgs = gameOverStart[1];
    check('GR-007 GameOver receives score and best',
        gameOverStart[0] === 'GameOver' && gameOverArgs[2] === 3 && gameOverArgs[3] === 5, gameOverArgs);
}

// ---- Regression: enemies keep spawning after a kill
{
    const playScene = makePlayScene();
    playScene.spawnWave();
    playScene.deathHandler(makeSprite(0, 0), playScene.enemies.children[0]);
    check('enemy killed', playScene.enemies.countLiving() === 0);
    playScene.time.tick(1700);
    playScene.update();
    check('new enemy spawns after a kill', playScene.enemies.countLiving() === 1, playScene.enemies.countLiving());
}

// ---- Regression: surviving enemies keep firing every spawn tick
{
    const playScene = makePlayScene();
    playScene.spawnWave();
    const firstVolleyCount = playScene.redBullets.countLiving();
    playScene.time.tick(1700);
    playScene.update();
    check('surviving enemy fires again on next tick',
        playScene.enemies.countLiving() === 1 && playScene.redBullets.countLiving() === firstVolleyCount + 1,
        playScene.redBullets.countLiving());
}

// ---- Regression: shield blocks bullets as drawn, at any angle and speed
function makeShieldScene(shieldAngle) {
    const playScene = makePlayScene();
    const orbitRadius = 80;
    playScene.shield.width = 51; // 64x16 image at 0.8 scale
    playScene.shield.height = 13;
    playScene.shield.x = 400 + Math.cos(shieldAngle) * orbitRadius;
    playScene.shield.y = 300 + Math.sin(shieldAngle) * orbitRadius;
    playScene.shield.rotation = shieldAngle + Math.PI / 2;
    playScene.time.physicsElapsed = 1 / 60;
    return playScene;
}
function makeIncomingBullet(playScene, centerDistance, approachAngle) {
    const bullet = makeSprite(400 + Math.cos(approachAngle) * centerDistance, 300 + Math.sin(approachAngle) * centerDistance);
    bullet.width = 48;
    bullet.position = { x: bullet.x, y: bullet.y };
    playScene.physics.arcade.moveToXY(bullet, 400, 300, 500);
    playScene.redBullets.add(bullet);
    return bullet;
}
{
    const diagonal = Math.PI / 4;
    const playScene = makeShieldScene(diagonal);
    // Tip just touching the far edge of the shield, slightly off-centre along it.
    const bullet = makeIncomingBullet(playScene, 80 + 24 + 5, diagonal + 0.2);
    playScene.reflectBulletsHittingShield();
    check('diagonal shield reflects a bullet whose tip touches it', !bullet.alive);
}
{
    const playScene = makeShieldScene(0);
    // Tip already 6px past the shield's inner edge: it skipped it this frame.
    const bullet = makeIncomingBullet(playScene, 80 - 6.5 - 6 + 24, 0);
    playScene.reflectBulletsHittingShield();
    check('fast bullet that skipped over the shield is still reflected', !bullet.alive);
}
{
    const playScene = makeShieldScene(0);
    const bullet = makeIncomingBullet(playScene, 200, Math.PI); // opposite side
    playScene.reflectBulletsHittingShield();
    check('bullet on the far side is not reflected', bullet.alive);
}

console.log(failureCount === 0 ? '\nALL TESTS PASSED' : `\n${failureCount} FAILURE(S)`);
process.exit(failureCount === 0 ? 0 : 1);
