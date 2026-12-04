class Preload extends Phaser.Scene {
    constructor() {
        super('Preload');
    }

    preload() {
        const centerX = this.scale.width / 2;
        const centerY = this.scale.height / 2;

        this.add.text(centerX, centerY - 30, 'Loading', {
            fontFamily: 'roboto_slabregular',
            fontSize: '28px',
            color: '#fff'
        }).setOrigin(0.5);

        // Reveal the loading bar left to right as files arrive (the Phaser 2
        // version did this with setPreloadSprite).
        const loading = this.add.image(centerX, centerY, 'loading').setOrigin(0.5);
        loading.setCrop(0, 0, 0, loading.height);
        this.load.on('progress', (value) => {
            loading.setCrop(0, 0, loading.width * value, loading.height);
        });

        this.load.image('shield', 'assets/images/reflector.png');
        this.load.image('redBullet', 'assets/images/red-bullet.png');
        this.load.image('blueBullet', 'assets/images/blue-bullet.png');
        this.load.image('enemy', 'assets/images/enemy.png');

        this.load.audio('hit', 'assets/audio/hit.wav');
        this.load.audio('music', 'assets/audio/music.mp3');
    }

    create() {
        // Audio is decoded before the loader completes, so no decode polling.
        this.scene.start('GameStart');
    }
}
