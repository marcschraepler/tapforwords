import { existsSync } from 'node:fs';
import { defineConfig } from '@playwright/test';
import { WORKERS, nativePort, readPort, webPort } from './e2e/ports';

const native = process.argv.some((a) => a === '--project=native');
if (native && !existsSync('dist-native/index.html')) throw new Error('dist-native is missing: run `npm run native:web` first.');
// The move from the web app needs both builds.
if (native && !existsSync('dist/index.html')) throw new Error('dist is missing: run `npm run build` first.');

const read = process.argv.some((a) => a === '--project=read');
if (read && !existsSync('dist-read/index.html')) throw new Error('dist-read is missing: run `npm run build:read` first.');

const server = (port: number, dist: string) => ({ command: 'node e2e/server.mjs', port, env: { E2E_DIST: dist, E2E_PORT: String(port) } });

export default defineConfig({
  testDir: 'e2e',
  testMatch: '**/*.e2e.ts',
  workers: WORKERS,
  // Tests that walk through every language take several times longer on the CI machine.
  timeout: process.env.CI ? 120_000 : 30_000,
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  use: { viewport: { width: 390, height: 844 } },
  projects: [
    { name: 'web', testIgnore: ['**/native/**', '**/read/**'] },
    { name: 'native', testDir: 'e2e/native', use: { serviceWorkers: 'block' } },
    { name: 'read', testDir: 'e2e/read' },
  ],
  webServer: Array.from({ length: WORKERS }, (_, i) => [server(webPort(i), 'dist'), ...(native ? [server(nativePort(i), 'dist-native')] : []), ...(read ? [server(readPort(i), 'dist-read')] : [])]).flat(),
});
