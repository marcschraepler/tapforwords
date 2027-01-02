/**
 * Draft screenshots for App Store and Google Play in all languages and the feature graphic for Google Play, from the native web build (`npm run native:web` first).
 * Rendered in Chromium at the sizes the stores ask for: fine for choosing motifs and texts, not proof of how a device looks.
 * Usage: node scripts/store-screenshots.mjs [target folder]
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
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
  'iphone-6.3': { width: 402, height: 874, scale: 3 },
  'ipad-13': { width: 1032, height: 1376, scale: 2 },
  'android-phone': { width: 360, height: 640, scale: 3 },
  'android-tablet': { width: 800, height: 1280, scale: 2 },
};

const server = spawn(process.execPath, ['e2e/server.mjs'], { env: { ...process.env, E2E_DIST: 'dist-native', E2E_PORT: String(PORT) }, stdio: 'inherit' });
const browser = await chromium.launch();
try {
  for (let i = 0; i < 50 && !(await fetch(BASE).then((r) => r.ok, () => false)); i++) await new Promise((r) => setTimeout(r, 100));
  const jobs = LANGUAGES.flatMap((language) => Object.entries(DEVICES).map((device) => ({ language, device })));
  const work = async () => {
    for (let job = jobs.shift(); job; job = jobs.shift()) await shoot(job.language, ...job.device);
  };
  await Promise.all([...Array.from({ length: 6 }, work), graphics()]);
} finally {
  await browser.close();
  server.kill();
}

/** 1024 × 500, no transparency. Google may cover the edges, so everything stands in the middle. */
async function graphics() {
  const image = (path) => `data:image/${path.endsWith('webp') ? 'webp' : 'png'};base64,${readFileSync(path).toString('base64')}`;
  const tiles = ['durst', 'mitreden', 'haltestelle'].map((name) => `<img src="${image(`public/sprechhilfe-bilder/kacheln/${name}.webp`)}">`).join('');
  const folder = join(target, 'google-feature-graphic');
  mkdirSync(folder, { recursive: true });
  const page = await browser.newPage({ viewport: { width: 1024, height: 500 } });
  for (const language of LANGUAGES) {
    const texts = (await import(`../src/lib/texts/${language}.ts`))[language];
    await page.goto(`${BASE}/${language === 'en' ? '' : `${language}/`}`);
    await page.evaluate(([tiles, line]) => {
      document.head.insertAdjacentHTML('beforeend', `<style>
        body { all: unset; position: fixed; inset: 0; z-index: 9; box-sizing: border-box; display: grid; place-content: center; justify-items: center; gap: 22px; background: #fff; border-top: 12px solid #07549A; color: #14283D; font-family: Inter, system-ui, sans-serif; text-align: center; }
        body div { display: flex; gap: 24px; } body img { width: 176px; height: 176px; border: 6px solid #07549A; border-radius: 20px; }
        body b { font-size: 68px; font-weight: 800; line-height: 1.1; } body span { font-size: 32px; font-weight: 600; color: #07549A; max-width: 860px; }
      </style>`);
      document.body.innerHTML = `<div>${tiles}</div><b>Tap for Words</b><span></span>`;
      document.querySelector('span').textContent = line;
    }, [tiles, texts.previewImage.fuss]);
    await page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())]));
    await page.screenshot({ path: join(folder, `${language}.png`) });
  }
  await page.close();
}

async function shoot(language, name, { width, height, scale }) {
  const folder = join(target, name, language);
  mkdirSync(folder, { recursive: true });
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, hasTouch: true, reducedMotion: 'reduce', serviceWorkers: 'block' });
  const page = await context.newPage();
  // A known device: without this, the introduction of a first visit would lie over the board.
  await page.addInitScript(() => localStorage.setItem('navigator-sprechhilfe-erstinfo', 'gesehen'));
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
