// ESLint, hinzugefuegt 19.08.2026. Bewusst Report-only: der CI-Schritt laeuft
// mit continue-on-error, blockiert also keinen Merge. Erst wenn die
// bestehenden Verstoesse gesichtet und bereinigt sind, sollte die Sperre
// scharf geschaltet werden (continue-on-error in ci.yml entfernen).
//
// Kein Prettier/Stil-Ruleset absichtlich: astro check + die Testsuite decken
// Korrektheit bereits ab, und ein zweites Format-Werkzeug ohne vorherige
// Formatierungs-Entscheidung wuerde nur Diff-Rauschen erzeugen.
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import astro from 'eslint-plugin-astro';
import globals from 'globals';

export default tseslint.config(
  {
    ignores: [
      'dist/**',
      'dist-native/**',
      'ios/**',
      'android/**',
      'dist-stimme/**',
      'node_modules/**',
      '.astro/**',
      '.wrangler/**',
      'public/**',
      // Unveraendert uebernommener Fremdcode (workers/anmeldung/README.md).
      'workers/anmeldung/index.js',
      'docs/**',
      '.tmp/**',
      // Eigenständiges React-Paket für Claude Design (/design-sync), eigene
      // Toolchain/Konventionen — siehe design-system/package.json.
      'design-system/**',
      // Claude-Code-Worktrees sind vollstaendige Repo-Kopien; am 19.09.2026 kamen
      // 363 von 771 Meldungen allein aus zwei verwaisten Kopien.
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
      // Astro-Frontmatter und Client-Scripts nutzen bewusst unbenutzte
      // Props/Destructures als Doku (z.B. `const { title, description } = Astro.props`
      // fuer Typinferenz). Nur echte tote Variablen sollen auffallen.
      // caughtErrors: 'none' und allowEmptyCatch: localStorage-Zugriffe werden
      // bewusst in try/catch gekapselt und scheitern still (privates Fenster,
      // blockierte Website-Daten); ein leerer catch ist dort die Absicht.
      '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_', caughtErrors: 'none' }],
      'no-empty': ['error', { allowEmptyCatch: true }],
      'no-console': ['warn', { allow: ['warn', 'error'] }],
    },
  },
  {
    // Kommandozeilen-Skripte: Konsolenausgabe ist ihr Zweck.
    files: ['scripts/**'],
    rules: { 'no-console': 'off' },
  },
  {
    files: ['**/*.astro/*.js', '*.astro/*.js'],
    rules: {
      // Inline-Scripts in .astro-Dateien laufen im Browser ohne Typinfo.
      '@typescript-eslint/no-unused-vars': 'off',
    },
  },
);
