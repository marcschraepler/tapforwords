/**
 * Prints the ready-made boards and the aphasia card without personal entries as PDF, one A4 page each, from the finished web build.
 * The browser gets every file from the build folder: no server, no network, no profile, no scripts of the app.
 * Nothing is written until all sheets have been produced and checked.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';
import { chromium } from '@playwright/test';
import { CHECKSUMS, checkSheet, sha256, SHEET_COUNT, SHEET_LIST } from './lib/board-pdfs.mjs';

const started = Date.now();
const DIST = resolve(process.argv[2] ?? 'dist');
const ORIGIN = 'https://boards.invalid';
/**
 * The app prefers the font of the device, on a Mac Apple's own, which must not be passed on inside a document.
 * The files therefore always use these two (SIL Open Font License), the same on every computer.
 */
const FONT_FOLDER = resolve('node_modules/@fontsource');
const fontLinks = (names) =>
  names.flatMap((name) => [400, 600, 700].map((weight) => `<link rel="stylesheet" href="/__fonts/${name}/${weight}.css">`)).join('') +
  "<style>.board-sheet, .board-sheet *, .skd-card, .skd-card *, .app-printfooter, .app-printfooter * { font-family: Inter, 'Noto Sans SC' !important; }</style>";
const TYPES = { '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.woff': 'font/woff' };

if (!existsSync(join(DIST, SHEET_LIST))) {
  console.error(`${DIST} has no web build.`);
  process.exit(1);
}
const sheets = JSON.parse(readFileSync(join(DIST, SHEET_LIST), 'utf8'));
const { build } = JSON.parse(readFileSync(join(DIST, 'build.json'), 'utf8'));
if (sheets.length !== SHEET_COUNT) throw new Error(`${sheets.length} boards instead of ${SHEET_COUNT}`);
// Older files must not survive a failed run.
for (const file of readdirSync(join(DIST, 'pdf'))) if (file.endsWith('.pdf') || CHECKSUMS.endsWith(file)) rmSync(join(DIST, 'pdf', file));

async function serve(route) {
  const url = new URL(route.request().url());
  if (url.origin !== ORIGIN) return route.abort();
  const font = url.pathname.startsWith('/__fonts/');
  const folder = font ? FONT_FOLDER : DIST;
  const path = decodeURIComponent(font ? url.pathname.slice('/__fonts'.length) : url.pathname);
  const file = join(folder, path.endsWith('/') ? `${path}index.html` : path);
  if (!file.startsWith(folder + sep) || !existsSync(file)) return route.fulfill({ status: 404, body: '' });
  if (!file.endsWith('.html')) return route.fulfill({ body: readFileSync(file), contentType: TYPES[extname(file)] ?? 'application/octet-stream' });
  const html = readFileSync(file, 'utf8').replace(/<script\b[\s\S]*?<\/script>/g, '');
  return route.fulfill({ body: html.replace('</head>', `${fontLinks(path.startsWith('/zh/') ? ['inter', 'noto-sans-sc'] : ['inter'])}</head>`), contentType: 'text/html; charset=utf-8' });
}

/** Runs in the page. A clipped sheet is still one valid page, so the parser cannot see this. */
async function inspect() {
  await document.fonts.ready;
  const sheet = document.querySelector('[data-app-board-sheet]');
  const problems = [];
  const mm = 96 / 25.4;
  // Notices of partners stay hidden here: these files are neutral. One that showed would count.
  const images = [...sheet.querySelectorAll('img')].filter((e) => !e.closest('[hidden]'));
  await Promise.all(images.map((i) => i.decode().catch(() => {})));
  for (const i of images) {
    if (!i.naturalWidth) problems.push(`picture not loaded: ${i.getAttribute('src')}`);
    else if (i.getBoundingClientRect().height < 18 * mm) problems.push(`picture too small: ${i.getAttribute('src')}`);
  }
  if (images.length !== 9) problems.push(`${images.length} pictures instead of 9`);
  if (!sheet.querySelector('.board-sheet-qr svg path')) problems.push('no QR code');
  const outer = sheet.getBoundingClientRect();
  for (const e of [sheet, ...sheet.querySelectorAll('li')]) if (e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1) problems.push(`does not fit: ${e.textContent.trim().slice(0, 60)}`);
  for (const e of sheet.querySelectorAll('h1, p, span, strong, li, img, svg')) {
    const r = e.getBoundingClientRect();
    if (r.bottom > outer.bottom + 1 || r.right > outer.right + 1 || r.left < outer.left - 1) problems.push(`outside the sheet: ${e.tagName} ${e.textContent.trim().slice(0, 60)}`);
  }
  if (document.querySelector('.app-content')?.getClientRects().length) problems.push('the app itself is printed too');
  return problems;
}

/** Runs in the page: the largest letters that still fit 86 × 54 mm, as on the device (`walletScale`). */
async function inspectCard() {
  await document.fonts.ready;
  const problems = [];
  const mm = 96 / 25.4;
  const box = document.querySelector('[data-app-card-print]');
  const cards = [...document.querySelectorAll('.skd-card:not([hidden])')];
  if (cards.length !== 1) return [`${cards.length} sides instead of 1`];
  const [card] = cards;
  const fits = [1.4, 1.3, 1.2, 1.1, 1].some((scale) => {
    box.style.setProperty('--skd-scale', String(scale));
    return card.getBoundingClientRect().height <= 54 * mm + 1;
  });
  const { width, height } = card.getBoundingClientRect();
  if (!fits) problems.push('the card does not fit the wallet size');
  if (Math.abs(width - 86 * mm) > 1 || Math.abs(height - 54 * mm) > 1) problems.push(`card is ${(width / mm).toFixed(1)} × ${(height / mm).toFixed(1)} mm`);
  if (!document.querySelector('.app-printfooter-qr svg path')) problems.push('no QR code');
  return problems;
}

const browser = await chromium.launch();
const results = new Map();
const problems = [];
try {
  // The page area of A4 without margins: the measurements then match the paper.
  const context = await browser.newContext({ viewport: { width: 718, height: 1047 }, serviceWorkers: 'block', reducedMotion: 'reduce', colorScheme: 'light' });
  await context.route('**/*', serve);
  const queue = [...sheets];
  const worker = async () => {
    const page = await context.newPage();
    await page.emulateMedia({ media: 'print' });
    for (let sheet = queue.shift(); sheet; sheet = queue.shift()) {
      const report = (list) => problems.push(...list.map((p) => `${sheet.page}: ${p}`));
      await page.goto(ORIGIN + sheet.page, { waitUntil: 'load' });
      report(await page.evaluate(sheet.card ? inspectCard : inspect));
      // The title a PDF viewer shows; that of the page is about printing.
      if (sheet.title) await page.evaluate((title) => (document.title = title), sheet.title);
      const data = await page.pdf({ ...(sheet.card ? { format: 'A4' } : { preferCSSPageSize: true }), printBackground: true, tagged: true });
      report(await checkSheet(data, sheet));
      results.set(sheet.file, data);
    }
  };
  await Promise.all(Array.from({ length: Math.min(6, availableParallelism()) }, worker));
} finally {
  await browser.close();
}

if (problems.length || results.size !== sheets.length) {
  console.error(`No PDF written, ${problems.length} problem(s):\n${problems.map((p) => `- ${p}`).join('\n')}`);
  process.exit(1);
}
mkdirSync(join(DIST, 'pdf'), { recursive: true });
let bytes = 0;
for (const [file, data] of results) {
  writeFileSync(join(DIST, file), data);
  bytes += data.length;
}
writeFileSync(join(DIST, CHECKSUMS), JSON.stringify({ build, files: Object.fromEntries([...results].map(([file, data]) => [file, sha256(data)])) }));
console.log(`${results.size} printable boards, ${(bytes / 1024 / 1024).toFixed(1)} MB, ${((Date.now() - started) / 1000).toFixed(0)} s`);
