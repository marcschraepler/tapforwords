import { existsSync } from 'node:fs';
import { defineConfig } from '@playwright/test';

const nativ = process.argv.some((a) => a === '--project=nativ');
if (nativ && !existsSync('dist-native/index.html')) throw new Error('dist-native fehlt: erst `npm run native:web` ausführen.');
// Der Umzug aus der Web-App braucht beide Builds.
if (nativ && !existsSync('dist/index.html')) throw new Error('dist fehlt: erst `npm run build` ausführen.');

export default defineConfig({
  testDir: 'e2e',
  testMatch: '**/*.e2e.ts',
  workers: 1,
  use: { viewport: { width: 390, height: 844 } },
  projects: [
    { name: 'web', testIgnore: '**/nativ/**', use: { baseURL: 'http://localhost:4173' } },
    { name: 'nativ', testDir: 'e2e/nativ', use: { baseURL: 'http://localhost:4174', serviceWorkers: 'block' } },
  ],
  webServer: [
    { command: 'node e2e/server.mjs', port: 4173 },
    ...(nativ ? [{ command: 'node e2e/server.mjs', port: 4174, env: { E2E_DIST: 'dist-native', E2E_PORT: '4174' } }] : []),
  ],
});
