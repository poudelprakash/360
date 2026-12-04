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
        const padding = THEME.spacing.extraLarge;
        // Rows inside the card, as offsets from its top edge. The card's
        // height follows from the last row, so top and bottom padding match.
        const rows = { heading: padding, scoreLabel: 112, score: 176, best: 280 };
        const bestRowHalfHeight = 20;
        const card = { width: 400, top: 64 };
        card.height = rows.best + bestRowHalfHeight + padding;
        const cardBottom = card.top + card.height;

        this.add.graphics()
            .fillStyle(THEME.colors.surface, 1)
            .fillRoundedRect(centerX - card.width / 2, card.top, card.width, card.height, THEME.radii.medium);

        // Card: heading, score label + score, best. Padding equal top and bottom.
        themeText(this, centerX, card.top + rows.heading, HEADINGS_BY_REASON[this.reason], 'heading').setOrigin(0.5, 0);
        themeText(this, centerX, card.top + rows.scoreLabel, 'SCORE', 'caption', THEME.text.muted).setOrigin(0.5);
        const scoreText = themeText(this, centerX, card.top + rows.score, String(this.score), 'display').setOrigin(0.5);

        const bestCenterY = card.top + rows.best;
        if (this.isNewBest) {
            this.drawNewBestBadge(centerX, bestCenterY);
        } else {
            themeText(this, centerX, bestCenterY, 'Best  ' + this.bestScore, 'body', THEME.text.muted).setOrigin(0.5);
        }

        // Actions below the card.
        const buttonY = cardBottom + THEME.spacing.huge;
        createButton(this, centerX, buttonY, 'Play again', () => this.scene.start('Play'), ['ENTER', 'SPACE']);
        if (!this.sys.game.device.input.touch) {
            themeText(this, centerX, buttonY + 30 + THEME.spacing.extraLarge, 'Enter to play again', 'caption', THEME.text.muted)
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
        const badgeHeight = 40;
        const badge = this.add.graphics()
            .fillStyle(THEME.colors.accent, 1)
            .fillRoundedRect(-badgeWidth / 2, -badgeHeight / 2, badgeWidth, badgeHeight, badgeHeight / 2);
        this.add.container(centerX, centerY, [badge, label]);
    }
}
