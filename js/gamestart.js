// Start screen layout (800x600), top to bottom: title block, action block,
// footer. Each block's gaps come from THEME.spacing.
const START_LAYOUT = {
    motifCenterY: 168,
    motifRadius: 112,
    taglineY: 336,
    buttonY: 424,
    bestY: 488,
    footerY: 548
};

class GameStart extends Phaser.Scene {
    constructor() {
        super('GameStart');
    }

    create() {
        fadeSceneIn(this);

        // Browsers block audio until the first user gesture; Phaser starts the
        // music as soon as the page is unlocked.
        // Music is optional: if it failed to load, the game still runs.
        if (this.cache.audio.exists('music') && !this.sound.get('music')) {
            this.sound.add('music', { loop: true, volume: 0.6 }).play();
        }

        const centerX = this.scale.width / 2;
        const layout = START_LAYOUT;
        const bestScore = readBestScore();
        const isTouch = this.sys.game.device.input.touch;

        // Title block
        this.drawOrbitMotif(centerX, layout.motifCenterY, layout.motifRadius);
        themeText(this, centerX, layout.motifCenterY, '360', 'title').setOrigin(0.5);
        themeText(this, centerX, layout.taglineY, 'Reflect every shot. Survive 60 seconds.', 'body', THEME.text.muted)
            .setOrigin(0.5);

        // Action block
        createButton(this, centerX, layout.buttonY, 'Play', () => this.scene.start('Play'), ['ENTER', 'SPACE']);
        if (bestScore > 0) {
            themeText(this, centerX, layout.bestY, 'Best  ' + bestScore, 'body', THEME.text.accent).setOrigin(0.5);
        }

        // Footer: how to play, for the input this device has.
        const controlsHint = isTouch
            ? 'Press and drag toward where you want the shield'
            : 'Enter to start  ·  ← → or press and drag to aim the shield';
        themeText(this, centerX, layout.footerY, controlsHint, 'caption', THEME.text.muted).setOrigin(0.5);
    }

    // A ring with a shield arc around the title: the game in one glance.
    drawOrbitMotif(centerX, centerY, ringRadius) {
        const motif = this.add.graphics();
        motif.lineStyle(4, THEME.colors.track, 1);
        motif.strokeCircle(centerX, centerY, ringRadius);
        motif.lineStyle(8, THEME.colors.accent, 1);
        motif.beginPath();
        motif.arc(centerX, centerY, ringRadius, Phaser.Math.DegToRad(-62), Phaser.Math.DegToRad(-24));
        motif.strokePath();
    }
}
