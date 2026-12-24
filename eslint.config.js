import js from '@eslint/js';
import stylistic from '@stylistic/eslint-plugin';
import prettier from 'eslint-config-prettier/flat';
import cypress from 'eslint-plugin-cypress';
import vue from 'eslint-plugin-vue';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default [
  {
    ignores: [
      'dist/', 'coverage/', 'node_modules/', 'public/', 'resources/', 'platforms/', 'plugins/',
      'test/cypress/videos/',
      // Only .js and .vue files are linted, as before the move to flat config.
      '**/*.ts', '**/*.mts'
    ]
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...vue.configs['flat/recommended'],
  prettier,
  {
    files: ['**/*.{js,mjs,cjs,ts,vue}'],
    plugins: { '@stylistic': stylistic },
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      // .vue files keep vue-eslint-parser and hand TypeScript blocks to the TS parser.
      parserOptions: { parser: tseslint.parser },
      globals: {
        ...globals.browser,
        ...globals.es2021,
        process: 'readonly'
      }
    },
    rules: {
      // allow debugger during development only
      'no-debugger': process.env.NODE_ENV === 'production' ? 'error' : 'off',
      semi: ['warn', 'always'],
      indent: ['warn', 2, { SwitchCase: 1 }],
      'no-console': ['warn', { allow: ['warn', 'error', 'debug'] }],
      'max-len': ['warn', 160],
      'func-names': ['warn', 'as-needed'],
      'comma-dangle': ['error', 'never'],
      '@stylistic/object-curly-newline': ['warn'],
      '@typescript-eslint/no-unused-vars': 'error',
      '@typescript-eslint/no-require-imports': 'off',
      'no-unused-vars': 'off'
    }
  },
  {
    files: ['*.config.{js,cjs}'],
    languageOptions: { globals: globals.node }
  },
  { files: ['**/*.cjs'], languageOptions: { sourceType: 'commonjs' } },
  { ...cypress.configs.recommended, files: ['test/cypress/**/*.{js,ts}', 'src/**/*.cy.{js,ts}'] },
  // TypeScript checks names itself; no-undef only produces false positives there.
  { files: ['**/*.{ts,vue}'], rules: { 'no-undef': 'off' } }
];
