import coreWebVitals from 'eslint-config-next/core-web-vitals';
import nextTypescript from 'eslint-config-next/typescript';
import prettier from 'eslint-config-prettier';
import boundaries from 'eslint-plugin-boundaries';
import importX from 'eslint-plugin-import-x';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const config = [
  {
    ignores: [
      '.next/',
      '.claude/',
      'node_modules/',
      '**/__codegen__/',
      'public/',
      'out/',
      'playwright-report/',
    ],
  },
  ...coreWebVitals,
  ...nextTypescript,
  {
    plugins: {
      boundaries,
      'import-x': importX,
    },
    settings: {
      'import-x/internal-regex': '^@/',
      'import-x/parsers': {
        '@typescript-eslint/parser': ['.ts', '.tsx', '.cts', '.mts'],
      },
      'import-x/resolver': {
        typescript: {
          alwaysTryTypes: true,
        },
      },
      'boundaries/elements': [
        {
          type: 'feature',
          pattern: 'src/app/*',
          mode: 'folder',
          capture: ['feature'],
        },
        {
          type: 'router',
          pattern: 'app/**',
          mode: 'full',
        },
        {
          type: 'components',
          pattern: 'src/components/**',
          mode: 'full',
        },
        {
          type: 'framework',
          pattern: 'src/framework/*',
          mode: 'folder',
        },
        {
          type: 'lib',
          pattern: 'src/lib/**',
          mode: 'full',
        },
        {
          type: 'codegen',
          pattern: 'src/__codegen__/**',
          mode: 'full',
        },
        {
          type: 'mocks',
          pattern: 'mocks/**',
          mode: 'full',
        },
      ],
      'boundaries/ignore': [
        '**/*.test.*',
        '**/*.spec.*',
        'src/test/**',
        'eslint.config.mjs',
        'instrumentation.ts',
        'next-env.d.ts',
        'next.config.ts',
        'orval.config.ts',
        'playwright.config.ts',
        'playwright.e2e.config.ts',
        'postcss.config.mjs',
        'proxy.ts',
        'vitest.config.mts',
        'vitest.setup.ts',
        'e2e/**',
        'playwright/**',
        'scripts/**',
      ],
    },
    rules: {
      'boundaries/no-unknown-files': 'error',
      'boundaries/dependencies': [
        'error',
        {
          default: 'disallow',
          rules: [
            {
              from: { type: 'router' },
              allow: [
                { to: { type: 'router' } },
                { to: { type: 'feature' } },
                { to: { type: 'components' } },
                { to: { type: 'framework' } },
                { to: { type: 'lib' } },
              ],
            },
            {
              from: { type: 'feature' },
              allow: [
                {
                  to: {
                    type: 'feature',
                    captured: { feature: '{{from.feature}}' },
                  },
                },
                { to: { type: 'components' } },
                { to: { type: 'framework' } },
                { to: { type: 'lib' } },
                { to: { type: 'codegen' } },
                { to: { type: 'mocks' } },
              ],
            },
            {
              from: { type: 'feature', captured: { feature: 'consensus' } },
              allow: [
                { to: { type: 'feature', captured: { feature: 'audit' } } },
              ],
            },
            {
              from: { type: 'feature', captured: { feature: 'dashboard' } },
              allow: [
                { to: { type: 'feature', captured: { feature: 'audit' } } },
                {
                  to: { type: 'feature', captured: { feature: 'benchmark' } },
                },
                {
                  to: { type: 'feature', captured: { feature: 'test_lab' } },
                },
              ],
            },
            {
              from: { type: 'feature', captured: { feature: 'filter' } },
              allow: [
                { to: { type: 'feature', captured: { feature: 'audit' } } },
              ],
            },
            {
              from: { type: 'feature', captured: { feature: 'test_lab' } },
              allow: [
                { to: { type: 'feature', captured: { feature: 'gateway' } } },
                {
                  to: { type: 'feature', captured: { feature: 'redactor' } },
                },
              ],
            },
            {
              from: { type: 'components' },
              allow: [
                { to: { type: 'components' } },
                { to: { type: 'lib' } },
                { to: { type: 'framework' } },
                { to: { type: 'codegen' } },
              ],
            },
            {
              from: { type: 'framework' },
              allow: [
                { to: { type: 'framework' } },
                { to: { type: 'components' } },
                { to: { type: 'lib' } },
                { to: { type: 'codegen' } },
                { to: { type: 'mocks' } },
              ],
            },
            {
              from: { type: 'lib' },
              allow: [{ to: { type: 'lib' } }, { to: { type: 'codegen' } }],
            },
            {
              from: { type: 'mocks' },
              allow: [
                { to: { type: 'mocks' } },
                { to: { type: 'feature' } },
                { to: { type: 'codegen' } },
                { to: { type: 'framework' } },
              ],
            },
          ],
        },
      ],

      'import-x/no-cycle': ['error', { ignoreExternal: true, maxDepth: 4 }],
      'import-x/no-extraneous-dependencies': 'error',
      'import-x/no-duplicates': ['error', { 'prefer-inline': true }],
      'import-x/consistent-type-specifier-style': ['error', 'prefer-inline'],
      'import-x/order': [
        'error',
        {
          groups: [
            'builtin',
            'external',
            'internal',
            'parent',
            'sibling',
            'index',
          ],
          'newlines-between': 'always',
          alphabetize: { order: 'asc', caseInsensitive: true },
        },
      ],

      '@typescript-eslint/consistent-type-imports': [
        'error',
        { prefer: 'type-imports', fixStyle: 'inline-type-imports' },
      ],
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^_',
          destructuredArrayIgnorePattern: '^_',
          ignoreRestSiblings: true,
        },
      ],

      'react/self-closing-comp': 'error',
      'react/jsx-key': 'error',
      'react/function-component-definition': [
        'error',
        {
          namedComponents: 'arrow-function',
          unnamedComponents: 'arrow-function',
        },
      ],

      'no-console': 'error',
      'padding-line-between-statements': [
        'error',
        { blankLine: 'always', prev: '*', next: 'return' },
      ],
    },
  },
  prettier,
  {
    files: ['src/app/*/domain/**/*.tsx'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: 'Program',
          message:
            'domain/ is headless: no .tsx files. Move rendering into ui/; domain/ files are always .ts (React hooks without JSX are fine).',
        },
      ],
    },
  },
  {
    files: ['src/app/*/domain/**/*.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: 'JSXElement',
          message:
            'domain/ is headless: no JSX. Move rendering into ui/; domain/ may still hold React hooks that return plain values.',
        },
        {
          selector: 'JSXFragment',
          message:
            'domain/ is headless: no JSX fragments. Move rendering into ui/; domain/ may still hold React hooks that return plain values.',
        },
      ],
    },
  },
  {
    files: ['mocks/**/*', 'src/**/mock/**/*'],
    languageOptions: {
      globals: { ...globals.node },
    },
    rules: {
      'import-x/no-extraneous-dependencies': 'off',
      'no-underscore-dangle': 'off',
      '@typescript-eslint/no-require-imports': 'off',
    },
  },
  {
    files: ['e2e/**/*', 'playwright.e2e.config.ts'],
    languageOptions: {
      globals: { ...globals.node },
    },
    rules: {
      'import-x/no-extraneous-dependencies': 'off',
      'no-console': 'off',
    },
  },
  {
    files: ['eslint.config.mjs'],
    ...tseslint.configs.disableTypeChecked,
  },
  {
    files: ['scripts/**/*.mjs', 'orval.config.ts', 'next.config.ts'],
    ...tseslint.configs.disableTypeChecked,
    languageOptions: {
      ...tseslint.configs.disableTypeChecked.languageOptions,
      globals: { ...globals.node },
    },
    rules: {
      ...tseslint.configs.disableTypeChecked.rules,
      'no-console': 'off',
    },
  },
];

export default config;
