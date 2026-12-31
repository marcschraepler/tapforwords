/**
 * The real text recognition, on synthetic pictures (fixtures/, made for this test: no real person, address or letter).
 * No stand-in for the engine: the models of the build read the pictures in the browser.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import { expect, spoken, test, view } from './helpers';

const FIXTURES = join(process.cwd(), 'e2e/read/fixtures');
const TEXTS = JSON.parse(readFileSync(join(FIXTURES, 'texts.json'), 'utf8')) as Record<string, { file: string; critical: string[] }>;
const paragraphs = (page: Page) => page.locator('.app-read-paragraph [data-app-read-words]').allTextContents();
const flat = async (page: Page) => (await paragraphs(page)).join(' ').replace(/\s+/g, ' ');

test.setTimeout(90_000);

async function photo(page: Page, id: string, path: string | null = '/de/read/'): Promise<void> {
  if (path) await page.goto(path);
  await page.locator('[data-app-read-file]').setInputFiles(join(FIXTURES, TEXTS[id]!.file));
}
const read = async (page: Page, id: string, path?: string | null) => {
  await photo(page, id, path);
  await expect.poll(() => view(page), { timeout: 60_000 }).toBe('text');
};

test('a photo of a letter, taken at an angle: every date, time, number, name and “nicht” is read, in the order of the letter', async ({ page }) => {
  const sent: string[] = [];
  page.on('request', (request) => sent.push(`${request.method()} ${request.url()}`));
  await read(page, 'letter-de-photo');
  const text = await flat(page);
  for (const fact of TEXTS['letter-de-photo']!.critical) expect(text, fact).toContain(fact);
  const all = await paragraphs(page);
  expect(all[0]).toBe('Praxis am Lindenhof');
  expect(all).toContain('Herrn\nJonas Bergmann\nAhornweg 14\n12345 Musterstadt');
  expect(all).toContain('hiermit bestätigen wir Ihren Termin zur Kontrolluntersuchung am Dienstag, 16. März 2027, um 8:45 Uhr in unserer Praxis im 2. Stock.');
  expect(all.at(-1)).toBe('Dr. med. Carla Winterfeld');
  expect(all).toHaveLength(12);

  await expect(page.locator('[data-app-read-unsure]')).toHaveText('Vielleicht stimmt nicht jedes Wort. Vergleichen Sie mit dem Original.');
  // The picture stayed on the device: nothing was sent, and nothing was asked of another site.
  // The statistics script is asked for on every page; what it may report is tested with the statistics.
  expect(sent.filter((line) => !line.startsWith('GET http://localhost:') && line !== 'GET https://stats.msvg.eu/script.js')).toEqual([]);

  expect(await spoken(page)).toEqual([]);
  await page.locator('.app-read-paragraph', { hasText: 'nicht nüchtern' }).locator('[data-app-read-say]').click();
  await expect.poll(() => spoken(page)).toContain('Bitte kommen Sie nicht nüchtern.');
});

test('the original photo can be looked at beside the text, and the text can be corrected', async ({ page }) => {
  await read(page, 'letter-de-photo');
  await page.locator('[data-app-read-original]').click();
  const image = page.locator('[data-app-read-original-image]');
  await expect(image).toBeVisible();
  expect(await image.evaluate((img: HTMLImageElement) => img.src.startsWith('blob:') && img.naturalWidth > 1000)).toBe(true);
  await page.locator('[data-app-read-original-close]').click();
  await expect(image).toBeHidden();

  await page.locator('[data-app-read-change]').click();
  const field = page.locator('[data-app-read-field]');
  await expect(field).toHaveValue(/Sehr geehrter Herr Bergmann,/);
  await field.fill((await field.inputValue()).replace('8:45 Uhr in unserer', '9:45 Uhr in unserer'));
  await page.locator('[data-app-read-done]').click();
  expect(await flat(page)).toContain('um 9:45 Uhr in unserer Praxis');
  await expect(page.locator('[data-app-read-original]')).toBeVisible();
});

test('a menu: each dish stays with its price', async ({ page }) => {
  await read(page, 'menu-de');
  const all = await paragraphs(page);
  for (const [dish, price] of [['Kartoffelsuppe mit Majoran', '6,50 €'], ['Wiener Schnitzel vom Kalb mit Bratkartoffeln', '22,50 €'], ['Käsespätzle mit Röstzwiebeln', '13,80 €'], ['Linsen mit Spätzle und Saitenwürstchen', '12,50 €']] as const) {
    const line = all.find((paragraph) => paragraph.includes(dish));
    expect(line, dish).toBeTruthy();
    expect(line!.endsWith(price), `${dish}: ${line}`).toBe(true);
  }
  expect(await flat(page)).toContain('Montag Ruhetag');
});

test('two columns: the left one is read to its end before the right one', async ({ page }) => {
  await read(page, 'columns-de');
  const text = await flat(page);
  const places = ['Blick ins Viertel', 'Ab Donnerstag, 1. Juli 2027', 'Haltestelle Rathaus ein.', 'Fahrkarten', 'Fragen und Anregungen', 'Mittwoch, 23. Juni, um 18:00 Uhr'].map((piece) => text.indexOf(piece));
  expect(places.every((place) => place >= 0), JSON.stringify(places)).toBe(true);
  expect([...places].sort((a, b) => a - b)).toEqual(places);
});

test('a picture the camera stored on its side is read upright', async ({ page }) => {
  await read(page, 'exif-de');
  const text = await flat(page);
  for (const fact of TEXTS['exif-de']!.critical) expect(text, fact).toContain(fact);
});

for (const [id, path, language] of [['lang-ru', '/ru/read/', 'ru'], ['lang-zh', '/zh/read/', 'zh-Hans']] as const) {
  test(`${language}: reads its own script with the files of that script only`, async ({ page }) => {
    const models: string[] = [];
    page.on('request', (request) => request.url().includes('/read-models/') && models.push(request.url().split('/').pop()!));
    await read(page, id, path);
    const text = await flat(page);
    for (const fact of TEXTS[id]!.critical) expect(text, fact).toContain(fact);
    const script = id === 'lang-ru' ? 'eslav' : 'han';
    expect(models.sort()).toEqual(['det.onnx', `${script}.onnx`, `${script}.txt`]);
  });
}

test('a text in another language: choosing its language reads the photo again', async ({ page }) => {
  await read(page, 'lang-ru');
  expect(await flat(page)).not.toContain('В пятницу');
  await page.locator('[data-app-read-language]').selectOption('ru');
  await expect.poll(() => flat(page), { timeout: 60_000 }).toContain('В пятницу, 21 мая 2027 года');
  await expect(page.locator('[data-app-read-text]')).toHaveAttribute('lang', 'ru');
});

test('a photo without text says so and offers no text', async ({ page }) => {
  await photo(page, 'empty');
  await expect(page.locator('[data-app-read-problem-text]')).toHaveText('Die App erkennt auf dem Foto keinen Text. Versuchen Sie ein neues Foto: näher, heller und gerade.', { timeout: 60_000 });
  expect(await view(page)).toBe('start');
  await expect(page.locator('.app-read-paragraph')).toHaveCount(0);
});

test('a file that is no picture is refused before anything is loaded', async ({ page }) => {
  const models: string[] = [];
  page.on('request', (request) => request.url().includes('/read-models/') && models.push(request.url()));
  await page.goto('/de/read/');
  await page.locator('[data-app-read-file]').setInputFiles({ name: 'brief.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4') });
  await expect(page.locator('[data-app-read-problem-text]')).not.toBeEmpty();
  await page.locator('[data-app-read-file]').setInputFiles({ name: 'bild.svg', mimeType: 'image/svg+xml', buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>') });
  await expect(page.locator('[data-app-read-problem-text]')).not.toBeEmpty();
  await page.locator('[data-app-read-file]').setInputFiles({ name: 'kaputt.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('not a picture') });
  await expect(page.locator('[data-app-read-problem-text]')).not.toBeEmpty();
  expect(await view(page)).toBe('start');
  expect(models).toEqual([]);
});

test('the first photo loads the recognition once and says so; the second one loads nothing', async ({ page }) => {
  const models: string[] = [];
  await page.route('**/read-models/**', async (route) => {
    models.push(route.request().url().split('/').pop()!);
    await new Promise((done) => setTimeout(done, 700));
    await route.continue();
  });
  await photo(page, 'letter-de-photo');
  await expect(page.locator('[data-app-read-status]')).toHaveText('Die Texterkennung wird einmal geladen. Das kann etwas dauern.');
  await expect(page.locator('[data-app-read-progress]')).toBeVisible();
  await expect.poll(() => view(page), { timeout: 60_000 }).toBe('text');
  expect(models.sort()).toEqual(['det.onnx', 'latin.onnx', 'latin.txt']);

  await page.locator('[data-app-back]').click();
  await expect.poll(() => view(page)).toBe('start');
  await read(page, 'menu-de', null);
  expect(models).toHaveLength(3);
  expect(await flat(page)).toContain('Gasthaus Sonnenwinkel');
});

test('“Abbrechen” stops the loading, and no text appears later', async ({ page }) => {
  await page.route('**/read-models/**', async (route) => {
    await new Promise((done) => setTimeout(done, 1500));
    await route.continue().catch(() => {});
  });
  await photo(page, 'letter-de-photo');
  await expect(page.locator('[data-app-read-progress]')).toBeVisible();
  await page.locator('[data-app-read-cancel]').click();
  await expect.poll(() => view(page)).toBe('start');
  await page.waitForTimeout(4000);
  expect(await view(page)).toBe('start');
  await expect(page.locator('.app-read-paragraph')).toHaveCount(0);
});

test('without internet before the first photo: says what is needed, keeps typing possible, and works on the next try', async ({ page }) => {
  await page.route('**/read-models/**', (route) => route.abort('internetdisconnected'));
  await photo(page, 'letter-de-photo');
  await expect(page.locator('[data-app-read-problem-text]')).toHaveText('Die Texterkennung braucht einmal Internet. Danach geht sie auch ohne. Sie können Text auch einfügen.', { timeout: 30_000 });
  await expect(page.locator('[data-app-read-paste]')).toBeVisible();
  await page.unroute('**/read-models/**');
  await page.locator('[data-app-read-again]').click();
  await expect.poll(() => view(page), { timeout: 60_000 }).toBe('text');
  expect(await flat(page)).toContain('Jonas Bergmann');
});

test('a damaged download is not kept: the try fails, the next one loads the file again', async ({ page }) => {
  let damaged = 0;
  await page.route('**/read-models/**/det.onnx', async (route) => {
    damaged += 1;
    const response = await route.fetch();
    const body = await response.body();
    body.fill(7, 1000, 5000);
    await route.fulfill({ response, body });
  });
  await photo(page, 'letter-de-photo');
  await expect(page.locator('[data-app-read-problem-text]')).toHaveText('Die Texterkennung hat nicht geklappt. Versuchen Sie es noch einmal.', { timeout: 60_000 });
  expect(damaged).toBeGreaterThan(0);
  expect(await page.evaluate(async () => Boolean(await (await caches.open('tfw-read-models')).match('/read-models/ppocr-1/det.onnx')))).toBe(false);
  await page.unroute('**/read-models/**/det.onnx');
  await page.locator('[data-app-read-again]').click();
  await expect.poll(() => view(page), { timeout: 60_000 }).toBe('text');
});

test('after the first photo the recognition works without internet', async ({ page, context }) => {
  let worker = '';
  page.on('request', (request) => request.url().includes('/read-ocr-worker') && (worker = request.url()));
  await page.goto('/de/read/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await read(page, 'letter-de-photo', null);
  expect(worker).not.toBe('');
  // This test browser asks the network for a worker's script and not the service worker, unlike the browsers people use.
  // The script is therefore handed over here, from the copy the app keeps for it; page, scripts, models and runtime are the real stored ones.
  const kept = await page.evaluate(async (address) => (await (await caches.open('tfw-read-models')).match(new URL(address).pathname))?.text(), worker);
  expect(kept).toBeTruthy();
  await context.setOffline(true);
  await page.route('**/_astro/read-ocr-worker*', (route) => route.fulfill({ contentType: 'text/javascript', body: kept }));
  await page.reload();
  await read(page, 'menu-de', null);
  expect(await flat(page)).toContain('Wiener Schnitzel vom Kalb mit Bratkartoffeln 22,50 €');
});

test('picture and text are gone after leaving, and only the recognition files are kept', async ({ page }) => {
  await read(page, 'letter-de-photo');
  await page.locator('[data-app-back]').click();
  await expect.poll(() => view(page)).toBe('start');
  await expect(page.locator('.app-read-paragraph')).toHaveCount(0);
  expect(await page.locator('[data-app-read-original-image]').getAttribute('src')).toBeFalsy();
  const kept = await page.evaluate(async () => {
    const stores: Record<string, string[]> = {};
    for (const name of await caches.keys()) stores[name] = (await (await caches.open(name)).keys()).map((request) => new URL(request.url).pathname);
    return { stores, local: JSON.stringify({ ...localStorage }), session: JSON.stringify({ ...sessionStorage }), bases: (await indexedDB.databases()).map((base) => base.name) };
  });
  expect(kept.stores['tfw-read-models']!.filter((path) => !/^\/(read-models\/ppocr-1\/(det\.onnx|latin\.(onnx|txt))|_astro\/(ort-wasm-simd-threaded\.[\w-]+\.wasm|read-ocr-worker-[\w-]+\.js))$/.test(path))).toEqual([]);
  for (const stored of [kept.local, kept.session]) for (const word of ['Bergmann', 'Lindenhof', 'nüchtern', 'blob:']) expect(stored).not.toContain(word);
});
