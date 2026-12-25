/**
 * `npm run partners`: material to pass on to associations, professionals and researchers, written to dist-partners/.
 * PDFs from docs/partners/*.md with the current figures, screenshots of the finished build, and one table per language
 * for reviewers. Run `npm run build` first. Nothing is sent or uploaded.
 */
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
// Comes with Astro, which renders Markdown with it.
import { markdownToHtml } from 'satteri';

const OUT = 'dist-partners';
const PORT = 4970;
const BASE = `http://localhost:${PORT}`;
const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
const { build } = existsSync('dist/build.json') ? JSON.parse(readFileSync('dist/build.json', 'utf8')) : {};
if (!build) throw new Error('dist is missing: run `npm run build` first.');

const json = join(mkdtempSync(join(tmpdir(), 'tfw-review-')), 'texts.json');
execFileSync('npx', ['vitest', 'run', 'src/lib/__tests__/language-review.test.ts', '-t', 'exports the texts'], { stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, LANGUAGE_REVIEW: json } });
const texts = JSON.parse(readFileSync(json, 'utf8'));
const languages = Object.keys(texts);

rmSync(OUT, { recursive: true, force: true });
for (const folder of ['', 'language-review', 'screenshots']) mkdirSync(join(OUT, folder), { recursive: true });

// A leading =, +, - or @ would be run as a formula by a spreadsheet.
const cell = (text) => `"${text.replace(/^[=+\-@]/, "'$&").replaceAll('"', '""')}"`;
for (const language of languages) {
  const own = new Map(texts[language].map((r) => [r.id, r.text]));
  const reference = language === 'en' ? 'de' : 'en';
  const lines = texts[reference].map((r) => [r.part, r.id, r.context, r.text, own.get(r.id) ?? '', '', '']);
  const head = ['Part', 'ID (please keep)', 'Where', reference === 'en' ? 'English' : 'German', `Text to check (${language})`, 'Your suggestion', 'Comment'];
  // Byte order mark and semicolons: Excel then opens the file correctly by double click in most of Europe.
  writeFileSync(join(OUT, 'language-review', `tap-for-words-${language}.csv`), `\ufeff${[head, ...lines].map((l) => l.map(cell).join(';')).join('\r\n')}\r\n`);
}

const GUIDES = {
  en: { base: '/', own: [['I would like to go to the garden.', 'Garden', 'schoen'], ['Shall we listen to music?', 'Music', 'freude']], captions: ['Board', 'Own tiles', 'Large view', 'Draw', 'Boards for situations', 'Board to print'] },
  de: { base: '/de/', own: [['Ich möchte in den Garten gehen.', 'Garten', 'schoen'], ['Wollen wir Musik hören?', 'Musik', 'freude']], captions: ['Tafel', 'Eigene Kacheln', 'Großanzeige', 'Zeichnen', 'Tafeln für Situationen', 'Tafel zum Ausdrucken'] },
  fr: { base: '/fr/', own: [['Je voudrais aller au jardin.', 'Jardin', 'schoen'], ['On écoute de la musique ?', 'Musique', 'freude']], captions: ['Tableau', 'Cases personnelles', 'Grand affichage', 'Dessiner', 'Tableaux par situation', 'Tableau à imprimer'] },
};
const STYLE = `
  @page { size: A4; margin: 16mm 16mm 18mm; }
  body { font: 11pt/1.5 Inter, 'Helvetica Neue', Arial, sans-serif; color: #14202b; }
  h1 { font-size: 21pt; line-height: 1.2; margin: 0 0 4mm; } h2 { font-size: 15pt; margin: 9mm 0 3mm; break-after: avoid; } h3 { font-size: 12pt; margin: 5mm 0 2mm; break-after: avoid; }
  a { color: #0b57a4; } table { width: 100%; border-collapse: collapse; margin: 3mm 0; font-size: 9.5pt; line-height: 1.4; } thead:not(:has(th:not(:empty))) { display: none; }
  th, td { border: 1px solid #b8c4cf; padding: 1.6mm 2mm; text-align: left; vertical-align: top; } th { background: #eaf2fa; } tr, blockquote, figure { break-inside: avoid; }
  blockquote { margin: 3mm 0; padding: 2mm 5mm; border-left: 1.2mm solid #0b57a4; background: #f4f7fa; }
  .shots { display: grid; grid-template-columns: repeat(6, 1fr); gap: 3mm; margin: 5mm 0; } figure { margin: 0; } img { width: 100%; border: 1px solid #b8c4cf; border-radius: 2mm; } figcaption { font-size: 8pt; text-align: center; }`;

const server = spawn(process.execPath, ['e2e/server.mjs'], { env: { ...process.env, E2E_DIST: 'dist', E2E_PORT: String(PORT) }, stdio: 'ignore' });
const browser = await chromium.launch();
try {
  for (let i = 0; i < 50 && !(await fetch(BASE).then((r) => r.ok, () => false)); i++) await new Promise((r) => setTimeout(r, 100));
  await Promise.all(Object.entries(GUIDES).map(([language, guide]) => document(language, guide)));
} finally {
  await browser.close();
  server.kill();
}
console.log(`${OUT}: ${Object.keys(GUIDES).length} PDFs, ${languages.length} tables for reviewers, version ${version}`);

async function document(language, { base, own, captions }) {
  const context = await browser.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 2, reducedMotion: 'reduce', serviceWorkers: 'block' });
  const page = await context.newPage();
  await page.addInitScript(() => (HTMLMediaElement.prototype.play = async function () { setTimeout(() => this.dispatchEvent(new Event('ended')), 20); }));
  page.setDefaultTimeout(8000);
  const shots = [];
  const shoot = async (name, target = page) => {
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(400);
    const file = join(OUT, 'screenshots', `${language}-${shots.length + 1}-${name}.png`);
    shots.push((await target.screenshot({ path: file })).toString('base64'));
  };
  await page.goto(BASE + base);
  await shoot('board');
  await page.evaluate((all) => {
    localStorage.setItem('navigator-sprechhilfe-saetze', JSON.stringify(all.map(([text]) => text)));
    localStorage.setItem('navigator-sprechhilfe-satzbilder', JSON.stringify(Object.fromEntries(all.map(([text, w, b]) => [text, { w, b }]))));
  }, own);
  await page.goto(BASE + base);
  // Own tiles can stand on a later page.
  const tile = page.getByText(own[0][1], { exact: true }).first();
  for (let i = 0; i < 6 && !(await tile.isVisible()); i++) await page.locator('[data-app-page="1"]').click();
  await shoot('own-tiles');
  await tile.click();
  await page.locator('dialog[data-app-large][open]').waitFor();
  await shoot('large-view');
  await page.goto(`${BASE}${base}draw/`);
  const area = await page.locator('canvas').first().boundingBox();
  const at = (x, y) => [area.x + area.width * x, area.y + area.height * y];
  for (const line of [[[0.25, 0.55], [0.5, 0.3], [0.75, 0.55]], [[0.3, 0.52], [0.3, 0.8], [0.7, 0.8], [0.7, 0.52]], [[0.45, 0.8], [0.45, 0.65], [0.55, 0.65], [0.55, 0.8]]]) {
    await page.mouse.move(...at(...line[0]));
    await page.mouse.down();
    for (const point of line.slice(1)) await page.mouse.move(...at(...point), { steps: 12 });
    await page.mouse.up();
  }
  await shoot('draw');
  await page.goto(`${BASE}${base}boards/`);
  await shoot('situations');
  await page.goto(`${BASE}${base}boards/hospital/`);
  await page.emulateMedia({ media: 'print' });
  await page.setViewportSize({ width: 794, height: 1123 });
  await shoot('print');

  const names = new Intl.DisplayNames([language], { type: 'language' });
  const values = {
    version, languages: languages.length, phrases: texts.en.filter((r) => r.id.endsWith('.spoken')).length,
    date: new Intl.DateTimeFormat(language, { dateStyle: 'long' }).format(new Date()),
    languageNames: new Intl.ListFormat(language).format(languages.map((l) => names.of(l === 'zh' ? 'zh-Hans' : l)).sort((a, b) => a.localeCompare(b, language))),
  };
  const source = readFileSync(`docs/partners/${language}.md`, 'utf8').replace(/\{(\w+)\}/g, (_, key) => {
    if (!(key in values)) throw new Error(`docs/partners/${language}.md: unknown {${key}}`);
    return values[key];
  });
  const figures = `<div class="shots">${shots.map((s, i) => `<figure><img src="data:image/png;base64,${s}" alt=""><figcaption>${captions[i]}</figcaption></figure>`).join('')}</div>`;
  let section = 0;
  const html = markdownToHtml(source).html.replace(/<h2/g, (h) => (++section === 2 ? `${figures}${h}` : h));
  await page.emulateMedia({ media: null });
  await page.setContent(`<!doctype html><html lang="${language}"><head><meta charset="utf-8"><title>Tap for Words</title><style>${STYLE}</style></head><body>${html}</body></html>`);
  await page.pdf({ path: join(OUT, `tap-for-words-${language}.pdf`), preferCSSPageSize: true, printBackground: true, tagged: true, displayHeaderFooter: true, headerTemplate: '<span></span>', footerTemplate: `<div style="font-size:8px;width:100%;text-align:center;color:#555">Tap for Words ${version} · <span class="pageNumber"></span>/<span class="totalPages"></span></div>` });
  await context.close();
}
