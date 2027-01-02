import { existsSync } from 'node:fs';
import { defineConfig } from '@playwright/test';
import { WORKERS, nativePort, partnerPort, webPort } from './e2e/ports';

const native = process.argv.some((a) => a === '--project=native');
if (native && !existsSync('dist-native/index.html')) throw new Error('dist-native is missing: run `npm run native:web` first.');
// The move from the web app needs both builds.
if (native && !existsSync('dist/index.html')) throw new Error('dist is missing: run `npm run build` first.');

const partners = process.argv.some((a) => a === '--project=partners');
if (partners && !existsSync('dist/index.html')) throw new Error('dist is missing: run `npm run build` first.');
// One server with functions and database for all workers, with a port for each (scripts/partner-dev.mjs).
const partnerPorts = Array.from({ length: WORKERS }, (_, i) => partnerPort(i));
const partnerServer = { command: 'node scripts/partner-dev.mjs', port: partnerPorts.at(-1)!, timeout: 120_000, env: { PARTNER_PORTS: partnerPorts.join(','), PARTNER_INNER_PORT: '4272' } };

// E2E_WEB_DIST=dist-preview: the build of the preview, for experiments that exist only there (docs/suggestions.md).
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
  webServer: [...Array.from({ length: WORKERS }, (_, i) => [server(webPort(i), process.env.E2E_WEB_DIST ?? 'dist'), ...(native ? [server(nativePort(i), 'dist-native')] : [])]).flat(), ...(partners ? [partnerServer] : [])],
});
