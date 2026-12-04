import js from '@eslint/js';
import globals from 'globals';

// Readable names only: see AGENTS.md. x and y are the sole exceptions.
const readableNames = ['error', { min: 3, exceptions: ['x', 'y'], properties: 'never' }];

export default [
    { ignores: ['js/phaser*.js', 'node_modules/**'] },
    js.configs.recommended,
    {
        files: ['js/**/*.js'],
        languageOptions: {
            sourceType: 'script',
            globals: {
                ...globals.browser,
                Phaser: 'readonly',
                // Shared between script files (see index.html for load order).
                THEME: 'readonly',
                themeText: 'readonly',
                createButton: 'readonly',
                fadeSceneIn: 'readonly',
                prefersReducedMotion: 'readonly',
                readBestScore: 'readonly',
                saveBestScore: 'readonly',
                DEFAULT_DIFFICULTY: 'readonly',
                shotReachabilityMarginMs: 'readonly'
            }
        },
        rules: {
            'id-length': readableNames,
            'no-unused-vars': ['error', { vars: 'local', args: 'none' }],
            // The files that define the shared globals above declare them.
            'no-redeclare': ['error', { builtinGlobals: false }]
        }
    },
    {
        files: ['test/**/*.js'],
        languageOptions: { sourceType: 'commonjs', globals: { ...globals.node } },
        rules: { 'id-length': readableNames }
    }
];
