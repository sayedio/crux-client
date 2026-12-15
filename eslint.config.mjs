import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import query from '@tanstack/eslint-plugin-query';

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  ...query.configs['flat/recommended'],
  globalIgnores(['.next/**', 'node_modules/**', 'coverage/**', 'playwright-report/**', 'test-results/**', '.shots/**', 'next-env.d.ts']),
  {
    rules: {
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      'no-restricted-syntax': [
        'error',
        {
          selector: 'Literal[value=/[\\u2013\\u2014]/]',
          message: 'No en or em dashes in copy. Use a comma, colon or period.',
        },
      ],
    },
  },
  {
    // The vendored contract keeps the API's literal bucket values, which contain en dashes.
    files: ['src/shared/**'],
    rules: { 'no-restricted-syntax': 'off' },
  },
  {
    files: ['scripts/**', 'e2e/**', '*.config.*'],
    rules: { '@typescript-eslint/no-require-imports': 'off' },
  },
]);
