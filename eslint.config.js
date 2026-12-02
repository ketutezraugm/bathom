import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: [
      'spikes/**',
      '**/node_modules/**',
      '**/artifacts/**',
      '**/cache/**',
      '**/.next/**',
      'video/**',
    ],
  },
  js.configs.recommended,
  tseslint.configs.strict,
  {
    files: ['packages/contracts/**/*.js'],
    languageOptions: {
      sourceType: 'commonjs',
      globals: {
        ...globals.node,
        describe: 'readonly',
        it: 'readonly',
        before: 'readonly',
        beforeEach: 'readonly',
        afterEach: 'readonly',
      },
    },
    rules: { '@typescript-eslint/no-require-imports': 'off' },
  },
  { languageOptions: { globals: globals.node } },
  prettier,
);
