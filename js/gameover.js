const HEADINGS_BY_REASON = { time: 'Time’s up', lives: 'Out of lives' };

class GameOver extends Phaser.Scene {
    constructor() {
        super('GameOver');
    }

    init(data) {
        this.score = data.score;
        this.bestScore = typeof data.bestScore === 'number' ? data.bestScore : data.score;
        this.isNewBest = Boolean(data.isNewBest) && data.score > 0;
        this.reason = data.reason === 'lives' ? 'lives' : 'time';
    }

    create() {
        fadeSceneIn(this);
        const centerX = this.scale.width / 2;
        const cardWidth = 360;
        const cardHeight = 300;
        const cardTop = 110;

        this.add.graphics()
            .fillStyle(THEME.colors.surface, 1)
            .fillRoundedRect(centerX - cardWidth / 2, cardTop, cardWidth, cardHeight, THEME.radii.medium);

        themeText(this, centerX, cardTop + 44, HEADINGS_BY_REASON[this.reason], 'heading').setOrigin(0.5);
        themeText(this, centerX, cardTop + 96, 'SCORE', 'caption', THEME.text.muted).setOrigin(0.5);
        const scoreText = themeText(this, centerX, cardTop + 156, String(this.score), 'display').setOrigin(0.5);

        if (this.isNewBest) {
            this.drawNewBestBadge(centerX, cardTop + cardHeight - 40);
        } else {
            themeText(this, centerX, cardTop + cardHeight - 40, 'Best  ' + this.bestScore, 'body', THEME.text.muted)
                .setOrigin(0.5);
        }

        createButton(this, centerX, cardTop + cardHeight + 64, 'Play again', () => this.scene.start('Play'), ['ENTER', 'SPACE']);
        if (!this.sys.game.device.input.touch) {
            themeText(this, centerX, cardTop + cardHeight + 124, 'Press Enter to play again', 'caption', THEME.text.muted)
                .setOrigin(0.5);
        }

        if (!prefersReducedMotion()) {
            scoreText.setScale(0.95).setAlpha(0);
            this.tweens.add({ targets: scoreText, scale: 1, alpha: 1, duration: THEME.motion.normalMs, ease: 'Cubic.easeOut' });
        }
    }

    // Text plus a star marks a new best, not colour alone.
    drawNewBestBadge(centerX, centerY) {
        const label = themeText(this, 0, 0, '★  New best', 'body', THEME.text.onAccent).setOrigin(0.5);
        const badgeWidth = label.width + THEME.spacing.large * 2;
        const badgeHeight = 36;
        const badge = this.add.graphics()
            .fillStyle(THEME.colors.accent, 1)
            .fillRoundedRect(-badgeWidth / 2, -badgeHeight / 2, badgeWidth, badgeHeight, badgeHeight / 2);
        this.add.container(centerX, centerY, [badge, label]);
    }
}
