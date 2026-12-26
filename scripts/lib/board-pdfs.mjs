/** Checks of the printed boards. Reads the finished files with a parser that has nothing to do with the browser that wrote them. */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export const SHEET_LIST = 'pdf/boards.json';
export const CHECKSUMS = 'pdf/checksums.json';
/** 6 situations and the card, in 13 languages. A deliberate second count: the list itself must not shrink unnoticed. */
export const SHEET_COUNT = 91;

const FONTS = /^(?:[A-Z]{6}\+)?(?:Inter|NotoSansSC)/;
const POINTS_PER_MM = 72 / 25.4;

export const sha256 = (data) => createHash('sha256').update(data).digest('hex');
/**
 * Line breaks, spaces and soft hyphens are layout; NFKC also joins the compatibility forms some fonts report.
 * Inter draws the apostrophes U+2019 and U+02BC with one glyph, and Chromium writes the second one into the file.
 */
export const plain = (text) => text.normalize('NFKC').replace(/[\s\u00ad\u200b]/g, '').replace(/\u02bc/g, '\u2019');

/**
 * What is wrong with one file.
 * @param {Uint8Array} data
 * @param {{ lang: string, url: string, address?: string, texts?: string[], answers?: string[], phrases?: { word: string, text: string }[] }} sheet `texts` for a card, `answers` and `phrases` for a board
 * @returns {Promise<string[]>}
 */
export async function checkSheet(data, sheet) {
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const { createCanvas } = await import('@napi-rs/canvas');
  const { default: jsQR } = await import('jsqr');
  const problems = [];
  const raw = Buffer.from(data).toString('latin1');
  const fonts = [...new Set([...raw.matchAll(/\/FontName\s*\/([^\s/<>[\]()]+)/g)].map((m) => m[1]))];
  if (!fonts.length) problems.push('no embedded font found');
  for (const font of fonts) if (!FONTS.test(font)) problems.push(`font ${font} is not one of the licensed, bundled fonts`);

  const task = getDocument({ data: new Uint8Array(data), verbosity: 0 });
  const pdf = await task.promise;
  try {
    if (pdf.numPages !== 1) problems.push(`${pdf.numPages} pages instead of one`);
    const page = await pdf.getPage(1);
    const [, , width, height] = page.view;
    if (Math.abs(width - 210 * POINTS_PER_MM) > 1.5 || Math.abs(height - 297 * POINTS_PER_MM) > 1.5) problems.push(`not A4: ${width} × ${height} pt`);
    const { info } = await pdf.getMetadata();
    if (info.Language !== sheet.lang) problems.push(`language ${info.Language} instead of ${sheet.lang}`);
    if (!info.Title) problems.push('no title');
    const text = plain((await page.getTextContent()).items.map((i) => i.str ?? '').join(''));
    let position = 0;
    // A sentence that only repeats its word is printed once.
    const bare = (s) => plain(s).replace(/[.!?。？！¿¡]/g, '').toLocaleLowerCase(sheet.lang);
    const printed = (sheet.phrases ?? []).flatMap((p) => (bare(p.word) === bare(p.text) ? [p.word] : [p.word, p.text]));
    for (const expected of sheet.texts ?? [...(sheet.answers ?? []), ...printed]) {
      const wanted = plain(expected);
      const at = text.indexOf(wanted, position);
      if (at < 0) problems.push(`text missing or out of order: ${expected}`);
      else position = at + wanted.length;
    }
    if (!text.includes(plain(sheet.address ?? sheet.url.replace(/^https:\/\/|\/$/g, '')))) problems.push('address missing');

    const viewport = page.getViewport({ scale: 2 });
    const canvas = createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
    const context = canvas.getContext('2d');
    await page.render({ canvas, canvasContext: context, viewport }).promise;
    const side = Math.round(45 * POINTS_PER_MM * 2);
    // On the card the code follows below the card, on a board it lies in the corner next to nine pictures.
    const area = sheet.texts ? [0, 0, canvas.width, canvas.height] : [canvas.width - side, canvas.height - side, side, side];
    const code = jsQR(context.getImageData(...area).data, area[2], area[3]);
    if (code?.data !== sheet.url) problems.push(`QR code leads to ${code?.data ?? 'nothing readable'} instead of ${sheet.url}`);
  } finally {
    await task.destroy();
  }
  return problems;
}

/**
 * Every sheet present, unchanged and from this very build: a new build empties the folder, a copied older file has another checksum or build.
 * @param {string} dist folder of the build
 * @returns {string[]}
 */
export function missingSheets(dist) {
  const read = (path) => (existsSync(join(dist, path)) ? JSON.parse(readFileSync(join(dist, path), 'utf8')) : null);
  const sheets = read(SHEET_LIST);
  const made = read(CHECKSUMS);
  if (!sheets || !made) return ['the printable boards are missing (npm run boards:pdf)'];
  const problems = [];
  if (sheets.length !== SHEET_COUNT) problems.push(`${sheets.length} printable boards instead of ${SHEET_COUNT}`);
  if (made.build !== read('build.json')?.build) problems.push('the printable boards belong to another build');
  for (const { file } of sheets) {
    const path = join(dist, file);
    if (!existsSync(path)) problems.push(`${file} is missing`);
    else if (sha256(readFileSync(path)) !== made.files[file]) problems.push(`${file} is not the file produced with this build`);
  }
  return problems;
}
