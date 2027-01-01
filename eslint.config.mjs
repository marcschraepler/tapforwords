// ESLint, added 19.08.2026. Deliberately report-only: the CI step runs
// with continue-on-error, so it blocks no merge. Only once the
// existing violations have been reviewed and cleaned up should the gate
// be armed (remove continue-on-error in ci.yml).
//
// No Prettier/style ruleset on purpose: astro check + the test suite already
// cover correctness, and a second formatting tool without a prior
// formatting decision would only produce diff noise.
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import astro from 'eslint-plugin-astro';
import globals from 'globals';

export default tseslint.config(
  {
    ignores: [
      'dist/**',
      'dist-native/**',
      'dist-preview/**',
      'ios/**',
      'android/**',
      'dist-stimme/**',
      'node_modules/**',
      '.astro/**',
      '.wrangler/**',
      'public/**',
      // Third-party code adopted unchanged (workers/anmeldung/README.md).
      'workers/anmeldung/index.js',
      'docs/**',
      '.tmp/**',
      // Standalone React package for Claude Design (/design-sync), own
      // toolchain/conventions — see design-system/package.json.
      'design-system/**',
      // Claude Code worktrees are complete repo copies; on 19.09.2026
      // 363 of 771 messages came from two orphaned copies alone.
      '.claude/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...astro.configs['flat/recommended'],
  {
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
    },
    rules: {
      // Astro frontmatter and client scripts deliberately use unused
      // props/destructures as documentation (e.g. `const { title, description } = Astro.props`
      // for type inference). Only real dead variables should stand out.
      // caughtErrors: 'none' and allowEmptyCatch: localStorage accesses are
      // deliberately wrapped in try/catch and fail silently (private window,
      // blocked website data); an empty catch is intended there.
      '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_', caughtErrors: 'none' }],
      'no-empty': ['error', { allowEmptyCatch: true }],
      'no-console': ['warn', { allow: ['warn', 'error'] }],
    },
  },
  {
    // Command-line scripts: console output is their purpose.
    files: ['scripts/**'],
    rules: { 'no-console': 'off' },
  },
  {
    files: ['**/*.astro/*.js', '*.astro/*.js'],
    rules: {
      // Inline scripts in .astro files run in the browser without type info.
      '@typescript-eslint/no-unused-vars': 'off',
    },
  },
);
