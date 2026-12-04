// Smoke test for js/play.js logic using a minimal Phaser 4 stub.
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

// ---- Phaser 4 stubs. They must behave like the real API: destroy() removes
// a game object from its group, and timers count down from their delay.
function makeGameObject(x, y, width, height) {
    const gameObject = {
        x, y, rotation: 0, displayWidth: width, displayHeight: height, group: null,
        body: {
            enable: true,
            velocity: { x: 0, y: 0 },
            setVelocity(velocityX, velocityY) { this.velocity.x = velocityX; this.velocity.y = velocityY; }
        },
        scale: 1,
        setScale() { return gameObject; },
        setTint() { return gameObject; },
        setTintMode() { return gameObject; },
        setOrigin() { return gameObject; },
        destroy() {
            if (gameObject.group) gameObject.group.remove(gameObject);
            gameObject.isDestroyed = true;
        }
    };
    return gameObject;
}

const TEXTURE_SIZES = { enemy: [10, 10], redBullet: [48, 10], blueBullet: [48, 10], shield: [51, 13] };

function makeGroup() {
    const members = [];
    return {
        getChildren() { return members; },
        countActive() { return members.length; },
        create(x, y, textureKey) {
            const [width, height] = TEXTURE_SIZES[textureKey] || [10, 10];
            const member = makeGameObject(x, y, width, height);
            member.group = this;
            members.push(member);
            return member;
        },
        add(member) { member.group = this; members.push(member); },
        remove(member) {
            const index = members.indexOf(member);
            if (index !== -1) members.splice(index, 1);
        }
    };
}

function makeText(x, y, content) {
    const text = { x, y, content };
    text.setText = (newContent) => { text.content = String(newContent); return text; };
    text.setOrigin = () => text;
    text.setScale = () => text;
    text.setColor = (color) => { text.color = color; return text; };
    text.setDepth = () => text;
    return text;
}

class SceneStub {}
global.Phaser = {
    Scene: SceneStub,
    TintModes: { FILL: 1 },
    Math: {
        Angle: {
            Between: (fromX, fromY, toX, toY) => Math.atan2(toY - fromY, toX - fromX),
            // Phaser 4 wraps an angle into [-PI, PI) (WrapValue against that range).
            Wrap: (angle) => {
                const fullTurn = Math.PI * 2;
                return (((angle + Math.PI) % fullTurn) + fullTurn) % fullTurn - Math.PI;
            }
        },
        DegToRad: (degrees) => degrees * Math.PI / 180,
        Between: (minimum) => minimum
    }
};

// The browser scripts share one global scope; load them together, in page order.
global.window = { devicePixelRatio: 1, matchMedia: () => ({ matches: false }) };
const gameSources = ['theme.js', 'best-score.js', 'tuning.js', 'play.js']
    .map((fileName) => fileSystem.readFileSync(path.join(__dirname, '..', 'js', fileName), 'utf8'))
    .join('\n');
const { PlayScene, THEME_COLORS, DEFAULT_DIFFICULTY, shotReachabilityMarginMs } = new Function(gameSources + '\nreturn { PlayScene: Play, THEME_COLORS: THEME.colors, DEFAULT_DIFFICULTY, shotReachabilityMarginMs };')();

function makePlayScene() {
    const playScene = new PlayScene();
    const pendingCalls = [];
    playScene.scale = { width: 800, height: 600 };
    playScene.time = {
        now: 0,
        delayedCall(delayMs, callback, args, context) {
            const call = { dueAt: this.now + delayMs, callback, context, getRemaining: () => Math.max(0, call.dueAt - playScene.time.now) };
            pendingCalls.push(call);
            return call;
        },
        advance(elapsedMs) {
            this.now += elapsedMs;
            pendingCalls.filter((call) => call.dueAt <= this.now && !call.hasFired).forEach((call) => {
                call.hasFired = true;
                call.callback.call(call.context);
            });
        }
    };
    const graphics = {};
    ['clear', 'setDepth', 'fillStyle', 'fillCircle', 'fillRoundedRect', 'lineStyle', 'strokeCircle', 'lineBetween', 'beginPath', 'arc', 'strokePath']
        .forEach((methodName) => { graphics[methodName] = () => graphics; });
    playScene.add = {
        text: (x, y, content) => makeText(x, y, content),
        graphics: () => graphics,
        rectangle: (x, y, width, height) => makeGameObject(x, y, width, height),
        image: (x, y, textureKey) => {
            const [width, height] = TEXTURE_SIZES[textureKey];
            return makeGameObject(x, y, width, height);
        }
    };
    playScene.sound = { add: () => ({ play() {} }) };
    playScene.cameras = { main: { fadeIn() {}, shakeCount: 0, shake() { this.shakeCount++; } } };
    // Tweens finish at once in tests, so onComplete cleanup still runs.
    playScene.tweens = { add(config) { if (config.onComplete) config.onComplete(); }, killTweensOf() {} };
    playScene.cache = { audio: { exists: () => true } };
    playScene.physics = {
        add: { group: () => makeGroup(), collider() {} },
        moveTo(gameObject, targetX, targetY, speed) {
            const angle = Math.atan2(targetY - gameObject.y, targetX - gameObject.x);
            gameObject.body.velocity.x = Math.cos(angle) * speed;
            gameObject.body.velocity.y = Math.sin(angle) * speed;
        }
    };
    playScene.input = {
        keyboard: { createCursorKeys: () => ({ left: { isDown: false }, right: { isDown: false } }) },
        // Phaser 4 reports the pointer in world/camera coordinates with x, y
        // and isDown; the game only reads those three.
        activePointer: { isDown: false, x: 0, y: 0 }
    };
    playScene.scene = { starts: [], start(sceneKey, data) { this.starts.push({ sceneKey, data }); } };
    playScene.create();
    return playScene;
}

const frameMs = 1000 / 60;

// ---- GR-013: the reachability check catches unblockable tuning
// Scene geometry measured from a live scene: enemies spawn on a circle and
// the shield's outer face sits at its orbit plus half its thickness.
function sceneGeometry() {
    const playScene = makePlayScene();
    const orbitDistance = Math.hypot(playScene.shield.x - playScene.centerX, playScene.shield.y - playScene.centerY);
    return {
        enemySpawnRadius: playScene.enemyRadius,
        shieldOuterFaceRadius: orbitDistance + playScene.shield.displayHeight / 2
    };
}
{
    // Measured from master (e513f24): 500 px/s bullets with no wind-up at all.
    const preRebalanceDifficulty = Object.freeze({
        bulletSpeed: 500,
        warningMs: 0,
        minShotGapMs: 0,
        enemyCooldownMs: 1600,
        shieldTurnRadiansPerSecond: 12,
        reactionAllowanceMs: 300
    });
    const geometry = sceneGeometry();
    const oldMargin = shotReachabilityMarginMs(preRebalanceDifficulty, geometry);
    check('GR-013 margin is negative for the pre-rebalance values (500 px/s, no warning)', oldMargin < 0, oldMargin);

    const shippedMargins = [DEFAULT_DIFFICULTY].map((difficulty) => ({
        name: 'DEFAULT_DIFFICULTY',
        margin: shotReachabilityMarginMs(difficulty, geometry)
    }));
    const breakingSets = shippedMargins.filter((entry) => entry.margin < 0);
    check('GR-013 margin is non-negative for every shipped tuning set', breakingSets.length === 0, breakingSets);
}

// ---- GR-002: timer shows minutes:seconds
{
    const playScene = makePlayScene();
    playScene.updateTimer();
    check('GR-002 timer shows 1:00 at start', playScene.timerText.content === '1:00', playScene.timerText.content);
    playScene.time.advance(600);
    playScene.updateTimer();
    check('GR-002 timer shows 1:00 for 59.4s remaining (ceil)', playScene.timerText.content === '1:00', playScene.timerText.content);
    playScene.time.advance(29400);
    playScene.updateTimer();
    check('GR-002 timer shows 0:30 at 30s', playScene.timerText.content === '0:30', playScene.timerText.content);
}

// ---- Timer turns urgent in the last 10 seconds
{
    const playScene = makePlayScene();
    playScene.time.advance(49000);
    playScene.updateTimer();
    check('timer is not urgent at 0:11', playScene.timerText.color !== '#ff6b57', playScene.timerText.content);
    playScene.time.advance(1000);
    playScene.updateTimer();
    check('timer turns coral at 0:10', playScene.timerText.content === '0:10' && playScene.timerText.color === '#ff6b57');
}

// ---- GR-003: spawn ticks are stable and top up to the target
{
    const playScene = makePlayScene();
    playScene.spawnWave();
    check('GR-003 first wave spawns 1 enemy', playScene.enemies.countActive() === 1, playScene.enemies.countActive());
    const firstEnemy = playScene.enemies.getChildren()[0];
    const strayBullet = playScene.redBullets.create(0, 0, 'redBullet');
    playScene.time.advance(1900);
    playScene.spawnWave();
    check('GR-003 bullet survives spawn tick', playScene.redBullets.getChildren().includes(strayBullet));
    check('GR-003 enemy not repositioned', playScene.enemies.getChildren()[0] === firstEnemy);
    playScene.time.advance(30000);
    playScene.update(playScene.time.now, frameMs);
    check('GR-003 spawns up to target of 2 at 30s', playScene.enemies.countActive() === 2, playScene.enemies.countActive());
}

// ---- GR-012: every shot is telegraphed by a full wind-up
{
    const playScene = makePlayScene();
    const warningMs = playScene.difficulty.warningMs;
    playScene.spawnWave();
    const enemy = playScene.enemies.getChildren()[0];
    check('GR-012 no bullet on the spawn frame', playScene.redBullets.countActive() === 0, playScene.redBullets.countActive());

    // The wind-up starts on the next update, so the bullet must not exist
    // until a full warning time after that.
    playScene.update(0, frameMs);
    check('GR-012 enemy winds up instead of firing', enemy.fireState === 'windingUp' && playScene.redBullets.countActive() === 0);
    playScene.time.advance(warningMs - 100);
    playScene.update(playScene.time.now, frameMs);
    check('GR-012 no bullet before the warning time has elapsed', playScene.redBullets.countActive() === 0, playScene.redBullets.countActive());
    playScene.time.advance(150);
    playScene.update(playScene.time.now, frameMs);
    check('GR-012 bullet released after the full warning time', playScene.redBullets.countActive() === 1);

    // A surviving enemy shows the same wind-up before firing again.
    const cooldownMs = playScene.difficulty.enemyCooldownMs;
    playScene.time.advance(cooldownMs);
    playScene.update(playScene.time.now, frameMs);
    check('GR-012 surviving enemy winds up again, no instant shot',
        enemy.fireState === 'windingUp' && playScene.redBullets.countActive() === 1);
    playScene.time.advance(warningMs);
    playScene.update(playScene.time.now, frameMs);
    check('GR-012 second shot after a full second wind-up', playScene.redBullets.countActive() === 2);
}

// ---- GR-012: an enemy destroyed while winding up releases nothing
{
    const playScene = makePlayScene();
    playScene.spawnWave();
    playScene.update(0, frameMs);
    const enemy = playScene.enemies.getChildren()[0];
    check('enemy is winding up', enemy.fireState === 'windingUp');
    playScene.destroyEnemy(playScene.blueBullets.create(0, 0, 'blueBullet'), enemy);
    // Advance past the wind-up the enemy never finished; a replacement may
    // spawn, but the destroyed enemy must have released nothing.
    playScene.time.advance(playScene.difficulty.warningMs + 100);
    playScene.update(playScene.time.now, frameMs);
    check('GR-012 destroyed enemy releases no bullet', playScene.redBullets.countActive() === 0);
    check('GR-012 destroyed enemy is gone from the wind-up', !playScene.enemies.getChildren().includes(enemy));
}

// ---- GR-014: enemies alive together fire one at a time, gap enforced
{
    const playScene = makePlayScene();
    const minimumGapMs = playScene.difficulty.minShotGapMs;
    playScene.targetEnemyCount = 3;
    playScene.spawnWave();
    check('three enemies alive', playScene.enemies.countActive() === 3, playScene.enemies.countActive());

    const releaseTimesMs = [];
    let previousBulletCount = 0;
    for (let stepIndex = 0; stepIndex < 400; stepIndex++) {
        playScene.time.advance(50);
        playScene.update(playScene.time.now, frameMs);
        const bulletCount = playScene.redBullets.countActive();
        if (bulletCount > previousBulletCount) releaseTimesMs.push(playScene.time.now);
        previousBulletCount = bulletCount;
    }
    check('GR-014 several release cycles recorded', releaseTimesMs.length >= 4, releaseTimesMs.length);
    const tooClosePairs = releaseTimesMs
        .slice(1)
        .filter((releaseTime, releaseIndex) => releaseTime - releaseTimesMs[releaseIndex] < minimumGapMs);
    check('GR-014 every pair of releases is at least the minimum gap apart', tooClosePairs.length === 0, {
        releaseTimesMs,
        minimumGapMs
    });
}

// ---- GR-015: a lost life is marked with sound and shake, once per bullet
{
    const playScene = makePlayScene();
    let missSoundPlays = 0;
    playScene.missSound = { play() { missSoundPlays++; } };
    playScene.redBullets.create(400 + 30, 300, 'redBullet');
    playScene.redBullets.create(400 + 31, 300, 'redBullet');
    playScene.checkMissedBullets();
    check('GR-015 miss sound plays once per bullet that reaches the core', missSoundPlays === 2, missSoundPlays);
    check('GR-015 camera shakes once per lost life', playScene.cameras.main.shakeCount === 2, playScene.cameras.main.shakeCount);
    check('GR-015 health ring loses one segment per bullet', playScene.lives === 8, playScene.lives);
}

// ---- GR-015: reduced motion keeps the loss visible, drops the shake
{
    const originalMatchMedia = global.window.matchMedia;
    global.window.matchMedia = () => ({ matches: true });
    const playScene = makePlayScene();
    let missSoundPlays = 0;
    playScene.missSound = { play() { missSoundPlays++; } };
    playScene.redBullets.create(400 + 30, 300, 'redBullet');
    playScene.checkMissedBullets();
    global.window.matchMedia = originalMatchMedia;
    check('GR-015 reduced motion still shows and hears the loss without a shake',
        playScene.lives === 9 && missSoundPlays === 1 && playScene.cameras.main.shakeCount === 0);
}

// ---- GR-001: loss condition
{
    const playScene = makePlayScene();
    check('GR-001 starts with 10 lives', playScene.lives === 10);
    const bulletOutsideCircle = playScene.redBullets.create(400 + 100, 300, 'redBullet');
    playScene.checkMissedBullets();
    check('GR-001 bullet outside circle does not cost life', playScene.lives === 10 && !bulletOutsideCircle.isDestroyed);
    const bulletInsideCircle = playScene.redBullets.create(400 + 30, 300, 'redBullet'); // inside the 40px radius
    playScene.checkMissedBullets();
    check('GR-001 bullet inside circle costs a life', playScene.lives === 9 && bulletInsideCircle.isDestroyed);
    for (let missIndex = 0; missIndex < 9; missIndex++) {
        playScene.redBullets.create(400, 300, 'redBullet');
    }
    playScene.checkMissedBullets();
    const gameOverStarts = playScene.scene.starts.filter((start) => start.sceneKey === 'GameOver');
    check('GR-001 game ends once at 0 lives', playScene.lives === 0 && gameOverStarts.length === 1, gameOverStarts.length);
    check('Game Over is told the round ended on lives', gameOverStarts[0].data.reason === 'lives', gameOverStarts[0].data);
}

// ---- GR-004: bullets aimed at center coordinates
{
    const playScene = makePlayScene();
    playScene.fireBullet({ x: 400, y: 100 });
    const velocity = playScene.redBullets.getChildren()[0].body.velocity;
    check('GR-004 bullet velocity points at center', Math.abs(velocity.x) < 1e-9 && velocity.y > 0, velocity);
}

// ---- GR-016/GR-017: pointer aim turns the shortest way at a bounded speed
{
    const playScene = makePlayScene();
    const targetAngle = -Math.PI / 2; // a quarter turn anticlockwise of the shield at 0
    playScene.input.activePointer = { isDown: true, x: 400, y: 300 - 200 };
    playScene.moveShield(frameMs);
    check('GR-017 a quarter turn anticlockwise turns anticlockwise, not three quarters clockwise',
        playScene.shieldAngle < 0 && playScene.shieldAngle > -Math.PI / 2, playScene.shieldAngle);

    for (let frame = 0; frame < 600; frame++) playScene.moveShield(frameMs);
    check('GR-016 shield converges on the pressed point and stops there',
        Math.abs(playScene.shieldAngle - targetAngle) < 1e-9, playScene.shieldAngle);
    const arrivedAngle = playScene.shieldAngle;
    playScene.moveShield(frameMs);
    check('GR-016 shield stays put once it has arrived', playScene.shieldAngle === arrivedAngle);

    // Drag around the core: the shield keeps turning toward the new direction.
    playScene.input.activePointer = { isDown: true, x: 400 + 200, y: 300 };
    playScene.moveShield(frameMs);
    check('GR-016 dragged pointer keeps the shield turning', playScene.shieldAngle > arrivedAngle, playScene.shieldAngle);

    // Release: the shield stays where it is.
    playScene.input.activePointer = { isDown: false, x: 0, y: 0 };
    const releasedAngle = playScene.shieldAngle;
    playScene.moveShield(frameMs);
    check('GR-016 released pointer leaves the shield where it is', playScene.shieldAngle === releasedAngle);
}

{
    // A pointer jump of half a turn must not snap the shield.
    const playScene = makePlayScene();
    const turnSpeed = playScene.difficulty.shieldTurnRadiansPerSecond;
    playScene.input.activePointer = { isDown: true, x: 400 - 200, y: 300 }; // opposite side
    playScene.moveShield(frameMs);
    check('GR-017 pointer jumping half a turn moves one bounded step, not a jump',
        Math.abs(Math.abs(playScene.shieldAngle) - turnSpeed * (frameMs / 1000)) < 1e-9, playScene.shieldAngle);
}

{
    // Pointer and keyboard share the same maximum turn speed.
    const pointerScene = makePlayScene();
    const keyScene = makePlayScene();
    const turnSpeed = pointerScene.difficulty.shieldTurnRadiansPerSecond;
    // Target a whole half turn away, far enough that neither input arrives
    // and stops within the ten frames.
    pointerScene.input.activePointer = { isDown: true, x: 400 - 200, y: 300 };
    keyScene.cursorKeys.left.isDown = true;
    for (let frame = 0; frame < 10; frame++) {
        pointerScene.moveShield(frameMs);
        keyScene.moveShield(frameMs);
    }
    const pointerTurn = Math.abs(pointerScene.shieldAngle);
    const keyTurn = Math.abs(keyScene.shieldAngle);
    check('GR-017 pointer turn per second matches the configured speed', Math.abs(pointerTurn - keyTurn) < 1e-9, [pointerTurn, keyTurn]);
    check('GR-017 configured speed is honoured per second', Math.abs(keyTurn - turnSpeed * (10 * frameMs / 1000)) < 1e-9, keyTurn);
}

// ---- GR-018: keyboard steering unchanged, and it wins over a pressed pointer
{
    const playScene = makePlayScene();
    playScene.cursorKeys.left.isDown = true;
    playScene.moveShield(frameMs);
    check('GR-018 left arrow turns anticlockwise', playScene.shieldAngle < 0);
    playScene.cursorKeys.left.isDown = false;
    playScene.cursorKeys.right.isDown = true;
    const angleBeforeRightArrow = playScene.shieldAngle;
    playScene.moveShield(frameMs);
    check('GR-018 right arrow turns clockwise', playScene.shieldAngle > angleBeforeRightArrow);

    // Pointer pressed on the clockwise side, arrow key held anticlockwise.
    playScene.cursorKeys.left.isDown = true;
    playScene.input.activePointer = { isDown: true, x: 400 + 200, y: 300 };
    const beforePrecedence = playScene.shieldAngle;
    playScene.moveShield(frameMs);
    check('GR-018 arrow key takes precedence over a pressed pointer', playScene.shieldAngle < beforePrecedence);

    const at60Hz = makePlayScene();
    const at120Hz = makePlayScene();
    at60Hz.cursorKeys.right.isDown = true;
    at120Hz.cursorKeys.right.isDown = true;
    for (let frame = 0; frame < 60; frame++) at60Hz.moveShield(1000 / 60);
    for (let frame = 0; frame < 120; frame++) at120Hz.moveShield(1000 / 120);
    check('shield turns at the same speed at 60 Hz and 120 Hz',
        Math.abs(at60Hz.shieldAngle - at120Hz.shieldAngle) < 1e-9, [at60Hz.shieldAngle, at120Hz.shieldAngle]);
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
    const gameOverData = secondRound.scene.starts[0].data;
    check('GR-007 GameOver receives score and best', gameOverData.score === 3 && gameOverData.bestScore === 5, gameOverData);
    check('a lower score is not a new best', gameOverData.isNewBest === false, gameOverData);
    const thirdRound = makePlayScene();
    thirdRound.score = 9;
    thirdRound.endGame('time');
    const thirdData = thirdRound.scene.starts[0].data;
    check('a higher score is a new best, ended on time', thirdData.isNewBest === true && thirdData.reason === 'time', thirdData);
}

// ---- Regression: enemies keep spawning after a kill
{
    const playScene = makePlayScene();
    playScene.spawnWave();
    const enemy = playScene.enemies.getChildren()[0];
    playScene.destroyEnemy(playScene.blueBullets.create(0, 0, 'blueBullet'), enemy);
    check('enemy killed', playScene.enemies.countActive() === 0 && playScene.score === 1);
    playScene.time.advance(1700);
    playScene.update(playScene.time.now, frameMs);
    check('new enemy spawns after a kill', playScene.enemies.countActive() === 1, playScene.enemies.countActive());
}

// ---- Regression: a surviving enemy keeps firing through its own cycle
{
    const playScene = makePlayScene();
    playScene.spawnWave();
    for (let stepIndex = 0; stepIndex < 100; stepIndex++) {
        playScene.time.advance(50);
        playScene.update(playScene.time.now, frameMs);
    }
    check('surviving enemy keeps firing over several seconds',
        playScene.enemies.countActive() === 1 && playScene.redBullets.countActive() >= 2,
        playScene.redBullets.countActive());
}

// ---- Regression: shield blocks bullets as drawn, at any angle and speed
function makeShieldScene(shieldAngle) {
    const playScene = makePlayScene();
    playScene.shieldAngle = shieldAngle;
    playScene.placeShield();
    return playScene;
}
function makeIncomingBullet(playScene, centerDistance, approachAngle) {
    const bullet = playScene.redBullets.create(
        400 + Math.cos(approachAngle) * centerDistance, 300 + Math.sin(approachAngle) * centerDistance, 'redBullet');
    playScene.physics.moveTo(bullet, 400, 300, 500);
    return bullet;
}
{
    const diagonal = Math.PI / 4;
    const playScene = makeShieldScene(diagonal);
    const shieldDistance = Math.hypot(playScene.shield.x - 400, playScene.shield.y - 300);
    const bullet = makeIncomingBullet(playScene, shieldDistance + 24 + 5, diagonal + 0.2);
    playScene.reflectBulletsHittingShield(frameMs);
    check('diagonal shield reflects a bullet whose tip touches it',
        bullet.isDestroyed && playScene.blueBullets.countActive() === 1);
}
{
    const playScene = makeShieldScene(0);
    const shieldDistance = Math.hypot(playScene.shield.x - 400, playScene.shield.y - 300);
    // Tip already 6px past the shield's inner edge: it skipped it this frame.
    const bullet = makeIncomingBullet(playScene, shieldDistance - 6.5 - 6 + 24, 0);
    playScene.reflectBulletsHittingShield(frameMs);
    check('fast bullet that skipped over the shield is still reflected', bullet.isDestroyed);
}
{
    const playScene = makeShieldScene(0);
    const bullet = makeIncomingBullet(playScene, 200, Math.PI); // opposite side
    playScene.reflectBulletsHittingShield(frameMs);
    check('bullet on the far side is not reflected', !bullet.isDestroyed);
}

// ---- Health ring colour follows remaining lives
{
    const playScene = makePlayScene();
    const colorAt = (lives) => { playScene.lives = lives; return playScene.healthColor(); };
    check('health ring is green at 10 and 8 lives', colorAt(10) === THEME_COLORS.healthFull && colorAt(8) === THEME_COLORS.healthFull);
    check('health ring is yellow at 7 and 5 lives', colorAt(7) === THEME_COLORS.healthGood && colorAt(5) === THEME_COLORS.healthGood);
    check('health ring is orange at 4 and 3 lives', colorAt(4) === THEME_COLORS.healthLow && colorAt(3) === THEME_COLORS.healthLow);
    check('health ring is red at 2 and 1 lives', colorAt(2) === THEME_COLORS.healthCritical && colorAt(1) === THEME_COLORS.healthCritical);
}

// ---- Enemies never spawn behind the timer chip at the top
{
    const playScene = makePlayScene();
    const originalBetween = global.Phaser.Math.Between;
    let spawnedUnderChip = 0;
    for (let degrees = 0; degrees <= 309; degrees++) {
        global.Phaser.Math.Between = () => degrees;
        const position = playScene.randomPointOnCircle(272);
        const angleFromCenter = Math.atan2(position.y - 300, position.x - 400) * 180 / Math.PI;
        const offTopDegrees = Math.abs(angleFromCenter + 90);
        if (offTopDegrees < 25) spawnedUnderChip++;
    }
    global.Phaser.Math.Between = originalBetween;
    check('no spawn angle falls within 25 degrees of straight up', spawnedUnderChip === 0, spawnedUnderChip);
}

// ---- Stopwatch hand ticks: still within a second, one twelfth turn per second
{
    const playScene = makePlayScene();
    const tickAngle = Math.PI * 2 / 12;
    const pointingUp = -Math.PI / 2;
    const near = (actual, expected) => Math.abs(actual - expected) < 1e-9;
    check('hand points up at the start', near(playScene.stopwatchHandAngle(0), pointingUp));
    check('hand holds still late in a second', near(playScene.stopwatchHandAngle(2500), playScene.stopwatchHandAngle(2900)));
    check('hand has made 3 ticks after 3.5s', near(playScene.stopwatchHandAngle(3500), pointingUp + 3 * tickAngle));
    check('hand is mid-snap just after a second starts',
        playScene.stopwatchHandAngle(3030) > pointingUp + 2 * tickAngle && playScene.stopwatchHandAngle(3030) < pointingUp + 3 * tickAngle);
}

// ---- A destroyed enemy leaves play at once and can't be hit twice
{
    const playScene = makePlayScene();
    playScene.spawnWave();
    const enemy = playScene.enemies.getChildren()[0];
    playScene.destroyEnemy(playScene.blueBullets.create(0, 0, 'blueBullet'), enemy);
    check('destroyed enemy is out of the enemy group and its body is off',
        !playScene.enemies.getChildren().includes(enemy) && enemy.body.enable === false);
    check('destroyed enemy is removed once its burst finishes', enemy.isDestroyed === true);
    check('the kill scores exactly one point', playScene.score === 1, playScene.score);
}

// ---- Game still runs when its sounds failed to load
{
    const playScene = makePlayScene();
    playScene.cache.audio.exists = () => false;
    playScene.create();
    playScene.shieldAngle = 0;
    playScene.placeShield();
    const shieldDistance = Math.hypot(playScene.shield.x - 400, playScene.shield.y - 300);
    const bullet = playScene.redBullets.create(400 + shieldDistance + 24 + 3, 300, 'redBullet');
    playScene.physics.moveTo(bullet, 400, 300, 500);
    let threw = false;
    try { playScene.reflectBulletsHittingShield(1000 / 60); } catch { threw = true; }
    check('reflecting without a hit sound does not throw', !threw && bullet.isDestroyed);
}

console.log(failureCount === 0 ? '\nALL TESTS PASSED' : `\n${failureCount} FAILURE(S)`);
process.exit(failureCount === 0 ? 0 : 1);
