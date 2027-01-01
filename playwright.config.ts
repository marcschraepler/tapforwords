import { existsSync } from 'node:fs';
import { defineConfig } from '@playwright/test';
import { WORKERS, nativePort, previewPort, webPort } from './e2e/ports';

const native = process.argv.some((a) => a === '--project=native');
if (native && !existsSync('dist-native/index.html')) throw new Error('dist-native is missing: run `npm run native:web` first.');
// The move from the web app needs both builds.
if (native && !existsSync('dist/index.html')) throw new Error('dist is missing: run `npm run build` first.');

const partners = process.argv.some((a) => a === '--project=partners');
if (partners && !existsSync('dist-preview/index.html')) throw new Error('dist-preview is missing: run `npm run build:preview` first.');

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
    { name: 'web', testIgnore: ['**/native/**', '**/partners/**'] },
    { name: 'native', testDir: 'e2e/native', use: { serviceWorkers: 'block' } },
    { name: 'partners', testDir: 'e2e/partners' },
  ],
  webServer: Array.from({ length: WORKERS }, (_, i) => [server(webPort(i), 'dist'), ...(native ? [server(nativePort(i), 'dist-native')] : []), ...(partners ? [server(previewPort(i), 'dist-preview')] : [])]).flat(),
});
