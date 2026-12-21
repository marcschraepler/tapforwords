import { existsSync } from 'node:fs';
import { defineConfig } from '@playwright/test';

const native = process.argv.some((a) => a === '--project=native');
if (native && !existsSync('dist-native/index.html')) throw new Error('dist-native is missing: run `npm run native:web` first.');
// The move from the web app needs both builds.
if (native && !existsSync('dist/index.html')) throw new Error('dist is missing: run `npm run build` first.');

export default defineConfig({
  testDir: 'e2e',
  testMatch: '**/*.e2e.ts',
  workers: 1,
  use: { viewport: { width: 390, height: 844 } },
  projects: [
    { name: 'web', testIgnore: '**/native/**', use: { baseURL: 'http://localhost:4173' } },
    { name: 'native', testDir: 'e2e/native', use: { baseURL: 'http://localhost:4174', serviceWorkers: 'block' } },
  ],
  webServer: [
    { command: 'node e2e/server.mjs', port: 4173 },
    ...(native ? [{ command: 'node e2e/server.mjs', port: 4174, env: { E2E_DIST: 'dist-native', E2E_PORT: '4174' } }] : []),
  ],
});
