class GameStart extends Phaser.Scene {
    constructor() {
        super('GameStart');
    }

    create() {
        fadeSceneIn(this);

        // Browsers block audio until the first user gesture; Phaser starts the
        // music as soon as the page is unlocked.
        if (!this.sound.get('music')) {
            this.sound.add('music', { loop: true, volume: 0.6 }).play();
        }

        const centerX = this.scale.width / 2;
        const bestScore = readBestScore();

        this.drawOrbitMotif(centerX, 190);
        themeText(this, centerX, 190, '360', 'display').setOrigin(0.5);
        themeText(this, centerX, 324, 'Reflect every shot. Survive 60 seconds.', 'body', THEME.text.muted).setOrigin(0.5);

        createButton(this, centerX, 404, 'Play', () => this.scene.start('Play'), ['ENTER', 'SPACE']);

        if (!this.sys.game.device.input.touch) {
            themeText(this, centerX, 470, 'Press Enter to start', 'caption', THEME.text.muted).setOrigin(0.5);
        }
        themeText(this, centerX, 540, '← → to turn the shield  ·  on touch, hold either side', 'caption', THEME.text.muted)
            .setOrigin(0.5);

        if (bestScore > 0) {
            themeText(this, centerX, 572, 'Best ' + bestScore, 'caption', THEME.text.accent).setOrigin(0.5);
        }
    }

    // A ring with a shield arc behind the title: the game in one glance.
    drawOrbitMotif(centerX, centerY) {
        const ringRadius = 96;
        const motif = this.add.graphics();
        motif.lineStyle(4, THEME.colors.track, 1);
        motif.strokeCircle(centerX, centerY, ringRadius);
        motif.lineStyle(8, THEME.colors.accent, 1);
        motif.beginPath();
        motif.arc(centerX, centerY, ringRadius, Phaser.Math.DegToRad(-60), Phaser.Math.DegToRad(-20));
        motif.strokePath();
    }
}
