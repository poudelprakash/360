class Preload extends Phaser.Scene {
    constructor() {
        super('Preload');
    }

    preload() {
        const centerX = this.scale.width / 2;
        const centerY = this.scale.height / 2;
        const barWidth = 240;
        const barHeight = 8;

        themeText(this, centerX, centerY - THEME.spacing.large, 'Loading', 'caption', THEME.text.muted).setOrigin(0.5);

        const track = this.add.graphics();
        track.fillStyle(THEME.colors.track, 1);
        track.fillRoundedRect(centerX - barWidth / 2, centerY, barWidth, barHeight, barHeight / 2);

        const fill = this.add.graphics();
        this.load.on('progress', (progress) => {
            fill.clear();
            fill.fillStyle(THEME.colors.accent, 1);
            fill.fillRoundedRect(centerX - barWidth / 2, centerY, Math.max(barHeight, barWidth * progress), barHeight, barHeight / 2);
        });

        this.load.audio('hit', 'assets/audio/hit.wav');
        // Optional until the asset is added (task 3.1 of rebalance-threat-fairness);
        // a missing file only means no miss sound plays, like hit and music.
        this.load.audio('miss', 'assets/audio/miss.wav');
        this.load.audio('music', 'assets/audio/music.mp3');
    }

    create() {
        this.createFlatTextures();
        this.scene.start('GameStart');
    }

    // Flat sprites drawn in code, at the sizes of the original images so the
    // gameplay hit tests are unchanged.
    createFlatTextures() {
        const painter = this.make.graphics({ x: 0, y: 0 }, false);
        const paintCapsule = (key, width, height, color) => {
            painter.clear();
            painter.fillStyle(color, 1);
            painter.fillRoundedRect(0, 0, width, height, height / 2);
            painter.generateTexture(key, width, height);
        };

        paintCapsule('shield', 64, 16, THEME.colors.accent);
        paintCapsule('redBullet', 48, 10, THEME.colors.hostile);
        paintCapsule('blueBullet', 48, 10, THEME.colors.reflected);

        painter.clear();
        painter.fillStyle(THEME.colors.hostile, 1);
        painter.fillRoundedRect(0, 0, 12, 12, 3);
        painter.generateTexture('enemy', 12, 12);

        painter.destroy();
    }
}
