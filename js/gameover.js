class GameOver extends Phaser.Scene {
    constructor() {
        super('GameOver');
    }

    init(data) {
        this.score = data.score;
        this.bestScore = typeof data.bestScore === 'number' ? data.bestScore : data.score;
    }

    create() {
        const centerX = this.scale.width / 2;
        const centerY = this.scale.height / 2;
        const textStyle = { fontFamily: 'roboto_slabregular', color: '#fff', align: 'center' };

        this.add.graphics({ x: centerX, y: centerY })
            .fillStyle(0xbbada0, 1.0)
            .fillCircle(0, 0, 40);

        this.add.text(centerX, centerY, String(this.score), { ...textStyle, fontSize: '32px' }).setOrigin(0.5);
        this.add.text(centerX, centerY - 70, 'Final Score', { ...textStyle, fontSize: '34px' }).setOrigin(0.5);
        this.add.text(centerX, centerY + 60, 'Best: ' + this.bestScore, { ...textStyle, fontSize: '24px' }).setOrigin(0.5);

        this.add.text(centerX, centerY + 100, 'Play Again?', { ...textStyle, fontSize: '40px', color: '#edc53f' })
            .setOrigin(0.5)
            .setInteractive({ useHandCursor: true })
            .on('pointerdown', () => this.scene.start('Play'));
    }
}
