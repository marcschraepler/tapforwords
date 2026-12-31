import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // 'node', not 'jsdom'. None of the 34 test files uses DOM APIs,
    // but 20+ import node:fs / node:path. Under 'jsdom' these
    // builtins are externalised "for browser compatibility", the import fails
    // and the file is skipped: 21 files therefore never ran,
    // while the suite reported 132 green tests. Fixed 04.09.2026.
    // If a test does need the DOM later: set a docblock in the file
    // (// @vitest-environment jsdom), do not switch globally.
    environment: 'node',
    // On the loaded runner, data-heavy tests exceed the 5 s and stop the deploy.
    testTimeout: 30_000,
    exclude: ['**/node_modules/**', '**/dist/**', '**/dist-read/**', '**/.claude/**'],
  },
});
