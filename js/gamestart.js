class GameStart extends Phaser.Scene {
    constructor() {
        super('GameStart');
    }

    create() {
        // Browsers block audio until the first user gesture; Phaser starts the
        // music as soon as the page is unlocked.
        if (!this.sound.get('music')) {
            this.sound.add('music', { loop: true }).play();
        }

        this.add.text(this.scale.width / 2, this.scale.height / 2, 'Play', {
            fontFamily: 'roboto_slabregular',
            fontSize: '40px',
            color: '#edc53f'
        })
            .setOrigin(0.5)
            .setInteractive({ useHandCursor: true })
            .on('pointerdown', () => this.scene.start('Play'));
    }
}
