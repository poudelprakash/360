class Boot extends Phaser.Scene {
    constructor() {
        super('Boot');
    }

    preload() {
        this.load.image('loading', 'assets/images/loading.png');
    }

    create() {
        this.scene.start('Preload');
    }
}
