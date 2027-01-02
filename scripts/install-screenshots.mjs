/**
 * The three pictures per language in Android's install dialog (`screenshots` in the web app manifest, src/lib/worker.ts).
 * Taken from the web build (`npm run build` first). Run again whenever the board, the large view or Write looks different.
 * Usage: node scripts/install-screenshots.mjs
 */
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { chromium } from '@playwright/test';
import sharp from 'sharp';

if (!existsSync('dist/index.html')) throw new Error('dist is missing: run `npm run build` first.');

const PORT = 4961;
const BASE = `http://localhost:${PORT}`;
const TARGET = 'public/sprechhilfe-bilder/bildschirme';
const languages = ['de', 'en', 'fr', 'it', 'sv', 'es', 'pt', 'nl', 'pl', 'tr', 'uk', 'ru', 'zh'];

const server = spawn(process.execPath, ['e2e/server.mjs'], { env: { ...process.env, E2E_DIST: 'dist', E2E_PORT: String(PORT) }, stdio: 'inherit' });
const browser = await chromium.launch();
try {
  for (let i = 0; i < 50 && !(await fetch(BASE).then((r) => r.ok, () => false)); i++) await new Promise((r) => setTimeout(r, 100));
  const work = async () => {
    for (let language = languages.shift(); language; language = languages.shift()) await shoot(language);
  };
  await Promise.all([work(), work(), work(), work()]);
} finally {
  await browser.close();
  server.kill();
}

async function shoot(language) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, colorScheme: 'light', reducedMotion: 'reduce', serviceWorkers: 'block' });
  const page = await context.newPage();
  // A known device: without this, the introduction of a first visit would lie over the board.
  await page.addInitScript(() => localStorage.setItem('navigator-sprechhilfe-erstinfo', 'gesehen'));
  // A device voice for the language, as phones usually have one; speech ends at once, so that every language shows the same button.
  await page.addInitScript((lang) => {
    const voice = { name: 'Device voice', lang, voiceURI: 'device', localService: true, default: true };
    const speech = Object.assign(new EventTarget(), {
      speaking: false, pending: false, paused: false,
      getVoices: () => [voice],
      speak: (u) => { setTimeout(() => u.onstart?.(new Event('start')), 5); setTimeout(() => u.onend?.(new Event('end')), 20); },
      cancel() {}, pause() {}, resume() {},
    });
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: speech });
    window.SpeechSynthesisUtterance = class extends EventTarget { constructor(text) { super(); this.text = text; } };
    HTMLMediaElement.prototype.play = async function () {
      this.dispatchEvent(new Event('playing'));
      setTimeout(() => this.dispatchEvent(new Event('ended')), 20);
    };
  }, { zh: 'zh-CN', en: 'en-US', pt: 'pt-PT', uk: 'uk-UA', sv: 'sv-SE' }[language] ?? `${language}-${language.toUpperCase()}`);
  const base = `${BASE}/${language === 'en' ? '' : `${language}/`}`;
  const save = async (file) => {
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(500);
    await sharp(await page.screenshot()).jpeg({ quality: 82, mozjpeg: true }).toFile(`${TARGET}/${language}-${file}.jpg`);
  };

  await page.goto(base);
  await save('tafel');
  // “Thirst”, the third tile: one clear picture and a short sentence in every language.
  await page.locator('[data-app-tiles] [data-sentence]').nth(2).click();
  await page.locator('dialog[data-app-large][open]').waitFor();
  await page.waitForTimeout(700);
  await page.locator('[data-app-large] .app-large-replay').waitFor();
  await save('gross');

  await page.goto(`${base}write/`);
  await page.locator('textarea').first().focus();
  await save('schreiben');
  await context.close();
}
