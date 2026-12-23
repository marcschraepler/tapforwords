/** Does this computer give the test browser its simulated microphone? A blank page, no code of the app. See docs/release-management.md. */
import { createServer } from 'node:http';
import { chromium } from '@playwright/test';

const server = createServer((_, answer) => answer.end('<!doctype html>')).listen(0);
await new Promise((ready) => server.once('listening', ready));
const browser = await chromium.launch({ headless: !process.argv.includes('--headed'), args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
const context = await browser.newContext({ permissions: ['microphone', 'camera'] });
let works = true;
// Requests of one page wait for each other, so each device gets its own.
for (const device of ['video', 'audio']) {
  const page = await context.newPage();
  await page.goto(`http://localhost:${server.address().port}/`);
  const result = await page.evaluate(
    (kind) =>
      Promise.race([
        navigator.mediaDevices.getUserMedia({ [kind]: true }).then(
          () => 'works',
          (error) => error.name,
        ),
        new Promise((done) => setTimeout(() => done('no answer within 6 seconds'), 6000)),
      ]),
    device,
  );
  works &&= result === 'works';
  console.log(`${device}: ${result} (Chromium ${browser.version()}, ${process.platform})`);
}
process.exit(works ? 0 : 1);
