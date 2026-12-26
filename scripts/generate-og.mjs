// Images of the Sprechhilfe, generated locally and checked in:
// - preview images (1200×630) for WhatsApp, mail and social networks, per language one for the
//   tool pages and one per place with its `imageSentence` (public/og/);
// - lock screen with the aphasia card and shortcut icons (public/sprechhilfe-bilder/).
//   node --experimental-strip-types scripts/generate-og.mjs
// Then increment APP_OG_VERSION in src/lib/app.ts, otherwise messengers show the old image for weeks.
// Preview image: painted tile picture for the phrase from public/sprechhilfe-bilder/kacheln/ (draft C, Marc 05.12.2026).
// Shortcut icons from Phosphor (MIT).
import sharp from 'sharp';
import { mkdirSync } from 'fs';
import { join } from 'path';

const { de } = await import('../src/lib/texts/de.ts');
const { fr } = await import('../src/lib/texts/fr.ts');
const { it } = await import('../src/lib/texts/it.ts');
const { en } = await import('../src/lib/texts/en.ts');
const { sv } = await import('../src/lib/texts/sv.ts');
const { es } = await import('../src/lib/texts/es.ts');
const { pt } = await import('../src/lib/texts/pt.ts');
const { nl } = await import('../src/lib/texts/nl.ts');
const { pl } = await import('../src/lib/texts/pl.ts');
const { tr } = await import('../src/lib/texts/tr.ts');
const { uk } = await import('../src/lib/texts/uk.ts');
const { ru } = await import('../src/lib/texts/ru.ts');
const { zh } = await import('../src/lib/texts/zh.ts');
const { CARD_TEXTS } = await import('../src/lib/card-texts.ts');
const LANGUAGES = [['de', de], ['fr', fr], ['it', it], ['en', en], ['sv', sv], ['es', es], ['pt', pt], ['nl', nl], ['pl', pl], ['tr', tr], ['uk', uk], ['ru', ru], ['zh', zh]];

const target = join(process.cwd(), 'public/og');
const targetImages = join(process.cwd(), 'public/sprechhilfe-bilder');
mkdirSync(target, { recursive: true });
mkdirSync(targetImages, { recursive: true });
const FONT = 'Inter, system-ui, -apple-system, Helvetica, Arial, sans-serif';
const PATHS = {
  gespraech: 'M236.34 187.09A84 84 0 0 0 172.29 68.9a84 84 0 0 0-152.63 70.19l-6.84 23.26a20 20 0 0 0 24.83 24.83l23.26-6.84a84 84 0 0 0 22.76 6.74a84.06 84.06 0 0 0 111.42 41.26l23.26 6.84a20 20 0 0 0 24.83-24.83ZM62 155.5a11.9 11.9 0 0 0-3.39.49l-20.72 6.09L44 141.35a12 12 0 0 0-.93-9a60 60 0 1 1 24.63 24.57a12 12 0 0 0-5.7-1.42m150.89 24.8a12 12 0 0 0-.93 9l6.09 20.73l-20.69-6.03a12 12 0 0 0-9.06.93a60 60 0 0 1-77.3-18.3a83.93 83.93 0 0 0 68.55-91.37a60 60 0 0 1 33.38 85Z',
  // The same signs as on the buttons of the board (ph:*-bold).
  karte: 'M148 108a12 12 0 0 1 12-12h28a12 12 0 0 1 0 24h-28a12 12 0 0 1-12-12m40 28h-20a12 12 0 0 0 0 24h20a12 12 0 0 0 0-24m48-80v144a20 20 0 0 1-20 20H40a20 20 0 0 1-20-20V56a20 20 0 0 1 20-20h176a20 20 0 0 1 20 20m-24 4H44v136h168ZM58.28 159.37A43.8 43.8 0 0 1 71.53 142a36 36 0 1 1 56.94 0a43.84 43.84 0 0 1 13.26 17.37a12 12 0 0 1-22.15 9.26C116.48 161.19 108.42 156 100 156s-16.47 5.2-19.59 12.63a12 12 0 1 1-22.13-9.26M88 120a12 12 0 1 0 12-12a12 12 0 0 0-12 12',
  schreiben: 'M224 44H32a20 20 0 0 0-20 20v128a20 20 0 0 0 20 20h192a20 20 0 0 0 20-20V64a20 20 0 0 0-20-20m-4 144H36V68h184ZM52 128a12 12 0 0 1 12-12h128a12 12 0 0 1 0 24H64a12 12 0 0 1-12-12m0-36a12 12 0 0 1 12-12h128a12 12 0 0 1 0 24H64a12 12 0 0 1-12-12m0 72a12 12 0 0 1 12-12h8a12 12 0 0 1 0 24h-8a12 12 0 0 1-12-12m108 0a12 12 0 0 1-12 12h-40a12 12 0 0 1 0-24h40a12 12 0 0 1 12 12m44 0a12 12 0 0 1-12 12h-8a12 12 0 0 1 0-24h8a12 12 0 0 1 12 12',
  zeichnen: 'm230.14 70.54l-44.68-44.69a20 20 0 0 0-28.29 0L33.86 149.17A19.85 19.85 0 0 0 28 163.31V208a20 20 0 0 0 20 20h44.69a19.86 19.86 0 0 0 14.14-5.86L230.14 98.82a20 20 0 0 0 0-28.28M91 204H52v-39l84-84l39 39Zm101-101l-39-39l18.34-18.34l39 39Z',
  tafeln: 'M100 36H56a20 20 0 0 0-20 20v44a20 20 0 0 0 20 20h44a20 20 0 0 0 20-20V56a20 20 0 0 0-20-20m-4 60H60V60h36Zm104-60h-44a20 20 0 0 0-20 20v44a20 20 0 0 0 20 20h44a20 20 0 0 0 20-20V56a20 20 0 0 0-20-20m-4 60h-36V60h36Zm-96 40H56a20 20 0 0 0-20 20v44a20 20 0 0 0 20 20h44a20 20 0 0 0 20-20v-44a20 20 0 0 0-20-20m-4 60H60v-36h36Zm104-60h-44a20 20 0 0 0-20 20v44a20 20 0 0 0 20 20h44a20 20 0 0 0 20-20v-44a20 20 0 0 0-20-20m-4 60h-36v-36h36Z',
};

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// Rough width estimate for Inter; enough to choose font sizes so that nothing overflows.
// A Chinese character is about as wide as two Latin letters.
const units = (text) => text.length + (text.match(/[\u3000-\u9fff\uff00-\uffef]/g)?.length ?? 0);
const width = (text, size, weight = 400) => units(text) * size * (weight >= 800 ? 0.58 : weight >= 700 ? 0.55 : 0.5);
const matching = (lines, max, start, weight) => {
  let g = start;
  while (g > 12 && Math.max(...lines.map((z) => width(z, g, weight))) > max) g -= 1;
  return g;
};
const wrap = (text, maxChars) => {
  const lines = [];
  // Chinese has no spaces: every character may start a line, except closing punctuation.
  const chinese = units(text) > text.length;
  const words = chinese ? text.match(/.[，。、：；？！”）]*/gu) : text.split(' ');
  const gap = chinese ? '' : ' ';
  for (const word of words) {
    const last = lines.at(-1);
    if (last && units(last + gap + word) <= maxChars) lines[lines.length - 1] = last + gap + word;
    else lines.push(word);
  }
  return lines;
};
const symbol = (path, x, y, size, colour) =>
  `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 256 256"><path fill="${colour}" d="${path}"/></svg>`;

// Picture of the tile carrying the preview phrase (mapping as ORTE in src/lib/app.ts).
const TILE = { tafel: 'durst', zuhause: 'mitreden', station: 'nicht-schlafen', arzt: 'rezept', amt: 'antrag', einkauf: 'preis', unterwegs: 'haltestelle' };
const tile = async (kind) => (await sharp(join(targetImages, 'kacheln', `${TILE[kind]}.webp`)).png().toBuffer()).toString('base64');

// Everything important is in the middle square: small previews crop left and right.
function image(t, sentence, motif) {
  const v = t.previewImage;
  const quote = v.quote.replace('{satz}', sentence);
  let g = 58;
  let lines = [quote];
  while (g > 44 && width(quote, g, 800) > 590) g -= 2;
  if (width(quote, g, 800) > 590) {
    g = 44;
    lines = wrap(quote, Math.floor(590 / (g * 0.55)));
  }
  const motifSize = 228 - (lines.length - 1) * g * 1.15;
  const text = (y, size, weight, colour, content) =>
    `<text x="600" y="${y}" font-family="${FONT}" font-size="${size}" font-weight="${weight}" fill="${colour}" text-anchor="middle">${esc(content)}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
    <rect width="1200" height="630" fill="#FFFFFF"/>
    <rect width="1200" height="12" fill="#07549A"/>
    ${text(76, matching([v.titel], 600, 60, 800), 800, '#14283D', v.titel)}
    ${text(118, matching([v.below], 600, 36, 400), 400, '#52606D', v.below)}
    <rect x="289" y="146" width="622" height="328" fill="#FFFFFF" stroke="#07549A" stroke-width="8"/>
    <image x="${600 - motifSize / 2}" y="156" width="${motifSize}" height="${motifSize}" href="data:image/png;base64,${motif}"/>
    ${lines.map((z, i) => text(450 - (lines.length - 1 - i) * g * 1.15, g, 800, '#14283D', z)).join('')}
    ${text(517, matching([v.fuss], 600, 34, 700), 700, '#07549A', v.fuss)}
    ${text(564, matching([v.free], 600, 40, 800), 800, '#14283D', v.free)}
    ${text(604, 24, 600, '#52606D', 'Tap for Words')}
  </svg>`;
}

for (const [language, t] of LANGUAGES) {
  const file = `sprechhilfe-${language}.png`;
  await sharp(Buffer.from(image(t, t.tafel[1].text, await tile('tafel')))).png({ compressionLevel: 9, palette: true }).toFile(join(target, file));
  console.log(file);
}

// Preview image of the card page: the card itself, also within the middle square.
function cardImage(t, c) {
  const inner = 530;
  let scale = 1;
  let rows;
  let headHeight;
  let height;
  do {
    const block = (text, size, weight, colour, before, point = false) => {
      const g = Math.round(size * scale);
      return wrap(text, Math.floor((inner - (point ? 30 : 0)) / (g * (weight >= 700 ? 0.55 : 0.5)))).map((z, i) => ({ z, g, weight, colour, before: i ? 0 : before * scale, point: point && i === 0, x: point ? 30 : 0 }));
    };
    const head = [...block(t.karte.titel, 44, 800, '#FFFFFF', 0), ...block(t.karte.kurz, 25, 500, '#FFFFFF', 8)];
    const body = [...block(t.karte.bitte, 27, 700, '#14283D', 0), ...t.karte.notices.flatMap((h) => block(h, 27, 600, '#14283D', 8, true))];
    const sum = (list) => list.reduce((s, z) => s + z.before + z.g * 1.22, 0);
    headHeight = sum(head) + 44;
    height = headHeight + sum(body) + 48;
    rows = [head, body];
    scale -= 0.04;
  } while (height > 400 && scale > 0.5);
  const top = 112 + (400 - height) / 2;
  const lines = rows.flatMap((list, i) => {
    let y = top + (i ? headHeight + 20 : 18);
    return list.map((z) => {
      y += z.before + z.g * 1.22;
      const dot = z.point ? `<circle cx="${344}" cy="${y - z.g * 0.55}" r="5" fill="${z.colour}"/>` : '';
      return `${dot}<text x="${335 + z.x}" y="${y - z.g * 0.22}" font-family="${FONT}" font-size="${z.g}" font-weight="${z.weight}" fill="${z.colour}">${esc(z.z)}</text>`;
    });
  });
  const text = (y, size, weight, colour, content) => `<text x="600" y="${y}" font-family="${FONT}" font-size="${size}" font-weight="${weight}" fill="${colour}" text-anchor="middle">${esc(content)}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
    <rect width="1200" height="630" fill="#FFFFFF"/>
    <rect width="1200" height="12" fill="#07549A"/>
    ${text(82, matching([c.entryTitle], 600, 54, 800), 800, '#14283D', c.entryTitle)}
    <clipPath id="card"><rect x="300" y="${top}" width="600" height="${height}" rx="22"/></clipPath>
    <g clip-path="url(#card)"><rect x="300" y="${top}" width="600" height="${height}" fill="#FFFFFF"/><rect x="300" y="${top}" width="600" height="${headHeight}" fill="#063C70"/></g>
    <rect x="300" y="${top}" width="600" height="${height}" rx="22" fill="none" stroke="#14283D" stroke-width="3"/>
    ${lines.join('')}
    ${text(564, matching([c.free], 620, 28, 700), 700, '#07549A', c.free)}
    ${text(604, 24, 600, '#52606D', 'Tap for Words')}
  </svg>`;
}

for (const [language, t] of LANGUAGES) {
  const file = `aphasia-card-${language}.png`;
  await sharp(Buffer.from(cardImage(t, CARD_TEXTS[language]))).png({ compressionLevel: 9, palette: true }).toFile(join(target, file));
  console.log(file);
}

// Lock screen (iPhone Pro Max, 1290×2796): space stays free at the top for time and date,
// at the bottom for torch and camera. Other phones crop at the edge, not in the middle.
function lockScreen(t) {
  const B = 1290;
  const inner = 970;
  const block = (text, g, weight, factor, indent = 0, head = false) =>
    wrap(text, Math.floor((inner - indent) / (g * factor))).map((z, i) => ({ z: i === 0 && indent ? `•  ${z}` : z, g, weight, x: i === 0 ? 0 : indent, kopf: head }));
  let scale = 1;
  let headLines;
  let bodyLines;
  let headHeight;
  let bodyHeight;
  let height;
  do {
    const g = (n) => Math.round(n * scale);
    headLines = [
      ...block(t.karte.aphasiaCardTitle, g(44), 600, 0.5, 0, true),
      { abstand: g(12) },
      ...block(t.karte.titel, g(92), 800, 0.54, 0, true),
      { abstand: g(20) },
      ...block(t.karte.kurz, g(50), 500, 0.48, 0, true),
    ];
    headHeight = headLines.reduce((sum, z) => sum + (z.abstand ?? z.g * 1.22), 0) + g(104);
    bodyLines = [
      ...block(t.karte.bitte, g(60), 700, 0.5),
      ...t.karte.notices.flatMap((h) => [{ abstand: g(16) }, ...block(h, g(58), 500, 0.48, g(44))]),
    ];
    bodyHeight = bodyLines.reduce((sum, z) => sum + (z.abstand ?? z.g * 1.22), 0) + g(116);
    height = headHeight + bodyHeight;
    scale -= 0.03;
  } while (height > 1600 && scale > 0.55);
  const top = 880;
  let y = top + Math.round(56 * scale);
  const parts = [];
  for (const z of [...headLines, { abstand: Math.round(64 * scale) }, ...bodyLines]) {
    if (z.abstand) y += z.abstand;
    else {
      y += z.g * 1.22;
      parts.push(`<text x="${160 + (z.x ?? 0)}" y="${y - z.g * 0.25}" font-family="${FONT}" font-size="${z.g}" font-weight="${z.weight}" fill="${z.kopf ? '#FFFFFF' : '#14283D'}">${esc(z.z)}</text>`);
    }
  }
  const bottom = top + height;
  const footer = [{ z: t.shortAddress, g: matching([t.shortAddress], 1100, 46, 700), weight: 700 }]
    .map((z, i) => `<text x="${B / 2}" y="${bottom + 90 + i * 60}" font-family="${FONT}" font-size="${z.g}" font-weight="${z.weight}" fill="#FFFFFF" text-anchor="middle">${esc(z.z)}</text>`)
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${B}" height="2796" viewBox="0 0 ${B} 2796">
    <rect width="${B}" height="2796" fill="#07549A"/>
    <clipPath id="karte"><rect x="80" y="${top}" width="1130" height="${height}" rx="48"/></clipPath>
    <g clip-path="url(#karte)">
      <rect x="80" y="${top}" width="1130" height="${height}" fill="#FFFFFF"/>
      <rect x="80" y="${top}" width="1130" height="${headHeight}" fill="#063C70"/>
      ${parts.join('')}
    </g>
    ${footer}
  </svg>`;
}

const shortSymbol = (path) => `<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192" viewBox="0 0 192 192">
  <rect width="192" height="192" fill="#07549A"/>${symbol(path, 48, 48, 96, '#FFFFFF')}</svg>`;

for (const [language, t] of LANGUAGES) {
  const file = `sperrbildschirm-${language}.png`;
  await sharp(Buffer.from(lockScreen(t))).png({ compressionLevel: 9, palette: true }).toFile(join(targetImages, file));
  console.log(file);
}
for (const area of ['gespraech', 'karte', 'schreiben', 'zeichnen', 'tafeln']) {
  await sharp(Buffer.from(shortSymbol(PATHS[area]))).png({ compressionLevel: 9, palette: true }).toFile(join(targetImages, `kurz-${area}.png`));
  console.log(`kurz-${area}.png`);
}
