import js from '@eslint/js';
import globals from 'globals';

export default [
    { ignores: ['dist/**', 'web/public/**'] },
    {
        files: ['**/*.{js,mjs}'],
        languageOptions: { globals: globals.node, sourceType: 'commonjs' },
        rules: {
            ...js.configs.recommended.rules,
            'no-unused-vars': ['warn', { args: 'none', caughtErrors: 'none' }]
        }
    },
    { files: ['**/*.mjs'], languageOptions: { sourceType: 'module' } },
    {
        files: ['web/**/*.js'],
        languageOptions: { globals: { ...globals.browser, ...globals.nodeBuiltin }, sourceType: 'module' }
    }
];
