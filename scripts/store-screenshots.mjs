/**
 * Draft screenshots for App Store and Google Play in all languages, from the native web build (`npm run native:web` first).
 * Rendered in Chromium at the sizes the stores ask for: fine for choosing motifs and texts, not proof of how a device looks.
 * Usage: node scripts/store-screenshots.mjs [target folder]
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

const target = process.argv[2] ?? '.tmp/store-screenshots';
if (!existsSync('dist-native/index.html')) throw new Error('dist-native is missing: run `npm run native:web` first.');

const PORT = 4960;
const BASE = `http://localhost:${PORT}`;
const LANGUAGES = ['de', 'en', 'fr', 'it', 'sv', 'es', 'pt', 'nl', 'pl', 'tr', 'uk', 'ru', 'zh'];
/** Pixel sizes: docs/store-readiness.md, D1 and D2. */
const DEVICES = {
  'iphone-6.9': { width: 440, height: 956, scale: 3 },
  'ipad-13': { width: 1032, height: 1376, scale: 2 },
  'android-phone': { width: 360, height: 640, scale: 3 },
};

const server = spawn(process.execPath, ['e2e/server.mjs'], { env: { ...process.env, E2E_DIST: 'dist-native', E2E_PORT: String(PORT) }, stdio: 'inherit' });
const browser = await chromium.launch();
try {
  for (let i = 0; i < 50 && !(await fetch(BASE).then((r) => r.ok, () => false)); i++) await new Promise((r) => setTimeout(r, 100));
  const jobs = LANGUAGES.flatMap((language) => Object.entries(DEVICES).map((device) => ({ language, device })));
  const work = async () => {
    for (let job = jobs.shift(); job; job = jobs.shift()) await shoot(job.language, ...job.device);
  };
  await Promise.all([work(), work(), work(), work()]);
} finally {
  await browser.close();
  server.kill();
}

async function shoot(language, name, { width, height, scale }) {
  const folder = join(target, name, language);
  mkdirSync(folder, { recursive: true });
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, hasTouch: true, reducedMotion: 'reduce', serviceWorkers: 'block' });
  const page = await context.newPage();
  // Speech ends at once, so that every language shows the same button instead of a random moment of playback.
  await page.addInitScript(() => {
    Reflect.deleteProperty(window, 'speechSynthesis');
    HTMLMediaElement.prototype.play = async function () {
      this.dispatchEvent(new Event('playing'));
      setTimeout(() => this.dispatchEvent(new Event('ended')), 20);
    };
  });
  const base = `${BASE}/${language === 'en' ? '' : `${language}/`}`;
  const save = async (file) => {
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(250);
    await page.screenshot({ path: join(folder, `${file}.png`) });
  };

  await page.goto(base);
  await page.locator('[data-app-firstuse] p').click();
  // The first tile now has the focus; its ring would look like a selection.
  await page.evaluate(() => document.activeElement?.blur());
  await save('1-board');
  const tile = page.locator('[data-app-tiles] [data-sentence]').first();
  const sentence = await tile.getAttribute('data-sentence');
  await tile.click();
  await page.locator('dialog[data-app-large][open]').waitFor();
  await page.waitForTimeout(700);
  await save('2-large-view');

  await page.goto(base);
  await page.locator('[data-app-settings-link]').click();
  await page.locator('[data-app-settings] a[href$="#kacheln-anordnen"]').click();
  // Within a second a tap in the same place counts as a double tap.
  const pause = () => page.waitForTimeout(1000);
  await pause();
  await page.locator('[data-app-tile-new]').click();
  await page.locator('[data-app-image-add]').click();
  await pause();
  await page.locator('[data-app-symbol-choice]').click();
  await pause();
  const tired = page.locator('[data-app-symbol="muede"]');
  const more = page.locator('[data-app-more-images]');
  await page.locator('[data-app-symbol]:visible').first().waitFor();
  while (!(await tired.isVisible()) && (await more.isVisible())) await more.click();
  await tired.click();
  await page.evaluate(() => document.activeElement?.blur());
  await page.waitForTimeout(500);
  await save('3-own-tile');

  await page.goto(`${base}write/`);
  await page.locator('textarea').first().fill(sentence);
  await page.locator('textarea').first().blur();
  await save('4-write');

  await page.goto(`${base}draw/`);
  const area = await page.locator('[data-app-canvas]').boundingBox();
  const at = (x, y) => [area.x + area.width * x, area.y + area.height * y];
  for (const line of [[[0.25, 0.5], [0.5, 0.3], [0.75, 0.5]], [[0.3, 0.47], [0.3, 0.7], [0.7, 0.7], [0.7, 0.47]], [[0.46, 0.7], [0.46, 0.57], [0.55, 0.57], [0.55, 0.7]]]) {
    await page.mouse.move(...at(...line[0]));
    await page.mouse.down();
    for (const p of line.slice(1)) await page.mouse.move(...at(...p), { steps: 40 });
    await page.mouse.up();
  }
  await save('5-draw');

  await page.goto(`${base}my-card/`);
  await save('6-aphasia-card');
  await context.close();
}
