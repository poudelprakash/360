// Visual system shared by every scene: one place for colour, type, spacing,
// radius and motion tokens, plus the shared button. Flat design: solid fills,
// no gradients or glows; depth comes from contrast and space.
const THEME = {
    colors: {
        background: 0x1e1a17,
        surface: 0x2b2521,
        surfaceRaised: 0x372f2a,
        core: 0xf4ead9,
        // The player's colour: shield and primary actions.
        accent: 0xf6b93b,
        accentHover: 0xffcd66,
        // Bullets the shield sends back: blue, as in the original game.
        reflected: 0x4fb3ff,
        // Hostile: enemies and their bullets.
        hostile: 0xff6b57,
        track: 0x4a403a,
        // Health ring around the core, from full to nearly out.
        healthFull: 0x5cc97b,
        healthGood: 0xf2d04b,
        healthLow: 0xf5933b,
        healthCritical: 0xff5a4f
    },
    // CSS colours for text, matching the numeric colours above.
    text: {
        primary: '#f4ead9',
        muted: '#b3a596',
        onAccent: '#1e1a17',
        onCore: '#1e1a17',
        accent: '#f6b93b',
        hostile: '#ff6b57'
    },
    fontFamily: 'roboto_slabregular',
    // The game scales to fit the window, so sizes are on the large side.
    fontSizes: { caption: 18, body: 22, label: 24, hud: 30, heading: 34, title: 84, display: 112 },
    spacing: { extraSmall: 4, small: 8, medium: 16, large: 24, extraLarge: 40, huge: 56 },
    radii: { small: 8, medium: 16, pill: 999 },
    motion: { fastMs: 150, normalMs: 220 },
    // Enemy wind-up telegraph before a shot: the enemy swells to this multiple
    // of its normal scale while a hostile-coloured aim line grows toward the core.
    windUp: { enemySwellScale: 1.35, lineWidth: 3 },
    // Lost-life feedback: core flash, camera shake. Sound is separate (assets/audio).
    lifeLost: { coreFlashMs: 120, cameraShakeMs: 200, cameraShakeIntensity: 0.01 }
};

function prefersReducedMotion() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

// Text crisp on high-density screens, in the theme font.
function themeText(scene, x, y, content, sizeName, color) {
    return scene.add.text(x, y, content, {
        fontFamily: THEME.fontFamily,
        fontSize: THEME.fontSizes[sizeName] + 'px',
        color: color || THEME.text.primary,
        align: 'center',
        resolution: Math.min(window.devicePixelRatio || 1, 3)
    });
}

// Fade a scene in on entry; reduced motion shows it immediately.
function fadeSceneIn(scene) {
    if (!prefersReducedMotion()) {
        scene.cameras.main.fadeIn(THEME.motion.normalMs, 30, 26, 23);
    }
}

// A pill button. Works with mouse, touch and the given keyboard keys.
// Hover and press change colour and scale instantly (no hover animation).
function createButton(scene, centerX, centerY, label, onPress, keyNames) {
    const height = 60;
    const horizontalPadding = THEME.spacing.extraLarge;
    const labelText = themeText(scene, 0, 0, label, 'label', THEME.text.onAccent).setOrigin(0.5);
    const width = Math.max(220, labelText.width + horizontalPadding * 2);

    const background = scene.add.graphics();
    const drawBackground = (fillColor) => {
        background.clear();
        background.fillStyle(fillColor, 1);
        background.fillRoundedRect(-width / 2, -height / 2, width, height, height / 2);
    };
    drawBackground(THEME.colors.accent);

    const button = scene.add.container(centerX, centerY, [background, labelText]);
    button.setSize(width, height);
    button.setInteractive({ useHandCursor: true });

    let hasFired = false;
    const press = () => {
        if (hasFired) return;
        hasFired = true;
        onPress();
    };

    button.on('pointerover', () => drawBackground(THEME.colors.accentHover));
    button.on('pointerout', () => {
        drawBackground(THEME.colors.accent);
        button.setScale(1);
    });
    button.on('pointerdown', () => button.setScale(0.97));
    button.on('pointerup', () => {
        button.setScale(1);
        press();
    });

    (keyNames || []).forEach((keyName) => {
        scene.input.keyboard.once('keydown-' + keyName, press);
    });

    return button;
}
