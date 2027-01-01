/**
 * `npm run partners:kit -- <id> [origin]`: what one partner needs to pass on the web app, written to dist-partner-kits/<id>/:
 * links, QR codes, a page to print and a text for website or newsletter, in German, French and English.
 * Takes its words from a build that has the partner (`npm run build:preview` for the invented ones). Nothing is sent or uploaded.
 */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import jsQR from 'jsqr';
import QRCode from 'qrcode';
import sharp from 'sharp';
import { APPROVED } from '../src/data/partners/approved.ts';
import { DEMO } from '../src/data/partners/demo.ts';

const [id, given] = process.argv.slice(2);
const partner = [...APPROVED, ...DEMO].find((p) => p.id === id && p.status !== 'inactive');
if (!partner) throw new Error(`Unknown partner “${id ?? ''}”. Known: ${[...APPROVED, ...DEMO].map((p) => p.id).join(', ')}`);
const demo = partner.status === 'demo';
const DIST = demo ? 'dist-preview' : 'dist';
const origin = new URL(given ?? (demo ? 'https://vorschau.tapforwords.pages.dev' : 'https://tapforwords.app')).origin;
if (demo && origin === 'https://tapforwords.app') throw new Error('Invented partners are not on tapforwords.app.');
if (!existsSync(join(DIST, 'index.html'))) throw new Error(`${DIST} is missing: run \`npm run ${demo ? 'build:preview' : 'build'}\` first.`);

const TEXTS = {
  de: {
    base: '/de/', scan: 'Code mit der Kamera scannen', free: 'Ohne Werbung. Ohne Anmeldung.', names: { app: 'App', board: 'Tafel', card: 'Aphasie-Ausweis', neutral: 'Ohne Hinweis auf die Organisation' },
    text: 'Tap for Words ist eine kostenlose Kommunikationshilfe für Erwachsene mit Aphasie. Bebilderte Sätze lassen sich anzeigen und vorlesen. Eigene Kacheln, Schreiben, Zeichnen und ein persönlicher Aphasie-Ausweis unterstützen die Verständigung im Alltag. Ohne Werbung und Anmeldung. Die App ersetzt keine individuell angepasste Therapie.',
  },
  fr: {
    base: '/fr/', scan: 'Scannez le code avec l’appareil photo', free: 'Sans publicité. Sans inscription.', names: { app: 'Application', board: 'Tableau', card: 'Carte d’aphasie', neutral: 'Sans mention de l’organisation' },
    text: 'Tap for Words est une aide à la communication gratuite pour les adultes avec aphasie. Les phrases illustrées peuvent être affichées en grand et lues à voix haute. On peut aussi personnaliser les cases, écrire, dessiner et créer une carte d’aphasie. Sans publicité ni inscription. L’application ne remplace pas un accompagnement thérapeutique individualisé.',
  },
  en: {
    base: '/', scan: 'Scan the code with the camera', free: 'No advertising. No sign-up.', names: { app: 'App', board: 'Board', card: 'Aphasia card', neutral: 'Without the organisation’s notice' },
    text: 'Tap for Words is a free communication aid for adults with aphasia. Illustrated phrases can be shown in large type and read aloud. People can also personalise tiles, write, draw and create an aphasia card. No advertising or sign-up. It does not replace individualised therapy.',
  },
};

const OUT = join('dist-partner-kits', id);
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
const image = (path, type) => `data:${type};base64,${readFileSync(path).toString('base64')}`;
const logo = image(join('src/data/partners', partner.logo), partner.logo.endsWith('.png') ? 'image/png' : 'image/svg+xml');
const icon = image('public/favicon.svg', 'image/svg+xml');
const plain = (html) => html.replace(/<br\s*\/?>/g, ' ').replace(/<[^>]+>/g, '').replace(/\u00ad|&shy;/g, '').replace(/\s+/g, ' ').trim();
/** Dark enough for every scanner, with the quiet zone of four modules. */
const QR = { errorCorrectionLevel: 'M', margin: 4 };

async function codes(name, address) {
  const png = await QRCode.toBuffer(address, { ...QR, width: 1200 });
  const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  if (jsQR(new Uint8ClampedArray(data), info.width, info.height)?.data !== address) throw new Error(`The code for ${address} cannot be read.`);
  writeFileSync(join(OUT, `${name}.png`), png);
  const svg = await QRCode.toString(address, { ...QR, type: 'svg' });
  writeFileSync(join(OUT, `${name}.svg`), svg);
  return svg;
}

const browser = await chromium.launch();
try {
  await Promise.all(Object.entries(TEXTS).map(async ([language, t]) => {
    const html = readFileSync(join(DIST, t.base, 'index.html'), 'utf8');
    const find = (pattern) => plain(html.match(pattern)?.[1] ?? '');
    const title = find(/<h2 class="app-column-title">([\s\S]*?)<\/h2>/);
    const lead = find(/<p class="app-column-description app-column-description-home">([\s\S]*?)<\/p>/);
    const card = html.match(/<a href="([^"]+)"[^>]*data-app-card[ >]/)?.[1];
    const notice = readFileSync(join(DIST, t.base, 'help/about/index.html'), 'utf8').match(new RegExp(`data-app-partner="${id}"[\\s\\S]*?app-partner-by">([^<]+)<[\\s\\S]*?(?:app-partner-demo">([^<]+)<|</section>)`));
    if (!title || !lead || !card || !notice) throw new Error(`${DIST}${t.base}: the home page or “About the app” has changed or does not have ${id}.`);
    const link = (path) => `${origin}${path}?partner=${id}`;
    const pages = { app: t.base, ...(partner.board ? { board: `${t.base}boards/${partner.board}/` } : {}), card };
    for (const path of Object.values(pages)) if (!existsSync(join(DIST, path, 'index.html'))) throw new Error(`${path} is not in ${DIST}`);
    const [svg] = await Promise.all(Object.entries(pages).map(([name, path]) => codes(`${language}-${name}`, link(path))));
    writeFileSync(join(OUT, `${language}.md`), [
      `# Tap for Words: ${partner.name}`, ...(demo ? [`**${notice[2]}**`] : []), `## Links`,
      Object.entries(pages).map(([name, path]) => `- ${t.names[name]}: ${link(path)}`).concat(`- ${t.names.neutral}: ${origin}${t.base}?partner=none`).join('\n'),
      `## Text`, `${t.text}\n\n${link(t.base)}`,
    ].join('\n\n') + '\n');

    const page = await browser.newPage();
    await page.setContent(`<!doctype html><html lang="${language}"><meta charset="utf-8"><title>Tap for Words</title><style>
      @page { size: A4; margin: 20mm; } body { margin: 0; font: 15pt/1.45 Inter, 'Helvetica Neue', Arial, sans-serif; color: #14202b; }
      .brand { display: flex; align-items: center; gap: 4mm; font-size: 20pt; font-weight: 700; } .brand img { width: 14mm; } h1 { margin: 12mm 0 4mm; font-size: 34pt; line-height: 1.15; text-wrap: balance; } p { margin: 0 0 3mm; text-wrap: balance; }
      .code { margin: 10mm 0 8mm; text-align: center; } .code svg { width: 90mm; height: 90mm; display: block; margin: 0 auto 2mm; } .code strong { font-size: 18pt; } .code span { display: block; font-size: 12pt; overflow-wrap: anywhere; }
      footer { display: flex; align-items: center; gap: 5mm; margin-top: 10mm; padding-top: 6mm; border-top: 1px solid #b8c4cf; font-size: 12pt; } footer img { width: 12mm; height: 12mm; object-fit: contain; } footer .demo { display: block; }</style>
      <div class="brand"><img src="${icon}" alt="">Tap for Words</div><h1></h1><p class="lead"></p><p class="free"></p>
      <div class="code">${svg ?? ''}<strong></strong><span></span></div><footer><img src="${logo}" alt=""><div><span class="by"></span> <b></b><span class="demo"></span></div></footer></html>`);
    await page.evaluate((words) => Object.entries(words).forEach(([at, text]) => (document.querySelector(at).textContent = text)), { h1: title, '.lead': lead, '.free': t.free, '.code strong': t.scan, '.code > span': link(t.base), '.by': notice[1], 'footer b': partner.name, '.demo': demo ? notice[2] : '' });
    const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true, tagged: true });
    if (pdf.toString('latin1').match(/\/Type\s*\/Page\b(?!s)/g)?.length !== 1) throw new Error(`${language}: the page to print has more than one page.`);
    writeFileSync(join(OUT, `${language}-handout.pdf`), pdf);
  }));
} finally {
  await browser.close();
}
console.log(`${OUT}: links, codes, page to print and text in ${Object.keys(TEXTS).length} languages, for ${origin}`);
