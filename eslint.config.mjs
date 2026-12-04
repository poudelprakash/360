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
            globals: { ...globals.browser, Phaser: 'readonly' }
        },
        rules: {
            'id-length': readableNames,
            'no-unused-vars': ['error', { vars: 'local', args: 'none' }]
        }
    },
    {
        files: ['test/**/*.js'],
        languageOptions: { sourceType: 'commonjs', globals: { ...globals.node } },
        rules: { 'id-length': readableNames }
    }
];
