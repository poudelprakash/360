# 360
360 is an arcade 2D game developed using [Phaser 4](https://phaser.io/). Defend yourself against enemy bullets by reflecting them back with the shield that you control. Last 60 seconds — but each bullet that reaches the center costs you a life, and lose all 10 and the game is over.

Play the game [here](https://360.sharmaprakash.com.np/).

**Note:** This game is a clone of [Reflektor](http://divideby5.com/games/reflektor).

### How to Play
Use your left and right cursor keys to control the shield — or press and
drag on the play field to turn the shield toward that point. Enemies show a
wind-up before every shot. Reflect bullets to destroy the enemies that fire
them; your best score is saved on this device. Enjoy!
### Third-party code
`js/phaser.min.js` is the unmodified `dist/phaser-arcade-physics.min.js` from
[Phaser 4.2.1](https://github.com/phaserjs/phaser/releases/tag/v4.2.1) (MIT),
identical to the copy in the npm package `phaser@4.2.1`.

SHA-256: `744c12f756dde342f2d9721e7e5b7e6c49f2b15c3a1dc1b09813d183aa9f3626`

To verify it against the official release:

```sh
gh release download v4.2.1 -R phaserjs/phaser -p phaser-arcade-physics.min.js -O - | shasum -a 256
shasum -a 256 js/phaser.min.js
```
