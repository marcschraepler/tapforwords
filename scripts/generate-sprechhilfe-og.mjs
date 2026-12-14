// Bilder der Sprechhilfe, lokal erzeugt und eingecheckt:
// - Vorschaubilder (1200×630) für WhatsApp, Mail und soziale Netze, je Sprache eines für die
//   Werkzeugseiten und eines je Ort mit dessen `bildSatz` (public/og/);
// - Sperrbildschirm mit der Aphasiekarte und Symbole der Schnellzugriffe (public/sprechhilfe-bilder/).
//   node --experimental-strip-types scripts/generate-sprechhilfe-og.mjs
// Danach SPRECHHILFE_OG_VERSION in src/lib/sprechhilfe.ts hochzählen, sonst zeigen Messenger wochenlang das alte Bild.
// Vorschaubild: gemaltes Kachelbild zum Satz aus public/sprechhilfe-bilder/kacheln/ (Entwurf C, Marc 05.12.2026).
// Symbole der Schnellzugriffe aus Phosphor (MIT).
import sharp from 'sharp';
import { mkdirSync } from 'fs';
import { join } from 'path';

const { de } = await import('../src/lib/sprechhilfe-texte/de.ts');
const { fr } = await import('../src/lib/sprechhilfe-texte/fr.ts');
const { it } = await import('../src/lib/sprechhilfe-texte/it.ts');
const { en } = await import('../src/lib/sprechhilfe-texte/en.ts');
const { sv } = await import('../src/lib/sprechhilfe-texte/sv.ts');
const { es } = await import('../src/lib/sprechhilfe-texte/es.ts');
const { pt } = await import('../src/lib/sprechhilfe-texte/pt.ts');
const { nl } = await import('../src/lib/sprechhilfe-texte/nl.ts');
const { pl } = await import('../src/lib/sprechhilfe-texte/pl.ts');
const SPRACHEN = [['de', de], ['fr', fr], ['it', it], ['en', en], ['sv', sv], ['es', es], ['pt', pt], ['nl', nl], ['pl', pl]];

const ziel = join(process.cwd(), 'public/og');
const zielBilder = join(process.cwd(), 'public/sprechhilfe-bilder');
mkdirSync(ziel, { recursive: true });
mkdirSync(zielBilder, { recursive: true });
const SCHRIFT = 'Inter, system-ui, -apple-system, Helvetica, Arial, sans-serif';
const PFADE = {
  gespraech: 'M236.34 187.09A84 84 0 0 0 172.29 68.9a84 84 0 0 0-152.63 70.19l-6.84 23.26a20 20 0 0 0 24.83 24.83l23.26-6.84a84 84 0 0 0 22.76 6.74a84.06 84.06 0 0 0 111.42 41.26l23.26 6.84a20 20 0 0 0 24.83-24.83ZM62 155.5a11.9 11.9 0 0 0-3.39.49l-20.72 6.09L44 141.35a12 12 0 0 0-.93-9a60 60 0 1 1 24.63 24.57a12 12 0 0 0-5.7-1.42m150.89 24.8a12 12 0 0 0-.93 9l6.09 20.73l-20.69-6.03a12 12 0 0 0-9.06.93a60 60 0 0 1-77.3-18.3a83.93 83.93 0 0 0 68.55-91.37a60 60 0 0 1 33.38 85Z',
  schreiben: 'm230.15 70.54l-44.69-44.68a20 20 0 0 0-28.28 0L33.86 149.17A19.86 19.86 0 0 0 28 163.31V208a20 20 0 0 0 20 20h168a12 12 0 0 0 0-24h-91L230.15 98.83a20 20 0 0 0 0-28.29M91 204H52v-39l84-84l39 39Zm101-101l-39-39l18.34-18.34l39 39Z',
};

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// Grobe Breitenschätzung für Inter; reicht, um Schriftgrößen so zu wählen, dass nichts übersteht.
const breite = (text, groesse, gewicht = 400) => text.length * groesse * (gewicht >= 800 ? 0.58 : gewicht >= 700 ? 0.55 : 0.5);
const passend = (zeilen, max, start, gewicht) => {
  let g = start;
  while (g > 12 && Math.max(...zeilen.map((z) => breite(z, g, gewicht))) > max) g -= 1;
  return g;
};
const umbrechen = (text, maxZeichen) => {
  const zeilen = [];
  for (const wort of text.split(' ')) {
    const letzte = zeilen.at(-1);
    if (letzte && (letzte + ' ' + wort).length <= maxZeichen) zeilen[zeilen.length - 1] = `${letzte} ${wort}`;
    else zeilen.push(wort);
  }
  return zeilen;
};
const symbol = (pfad, x, y, groesse, farbe) =>
  `<svg x="${x}" y="${y}" width="${groesse}" height="${groesse}" viewBox="0 0 256 256"><path fill="${farbe}" d="${pfad}"/></svg>`;

// Bild der Kachel, auf der der Vorschausatz steht (Zuordnung wie ORTE in src/lib/sprechhilfe.ts).
const KACHEL = { tafel: 'durst', zuhause: 'mitreden', station: 'nicht-schlafen', arzt: 'rezept', amt: 'antrag', einkauf: 'preis', unterwegs: 'haltestelle' };
const kachel = async (art) => (await sharp(join(zielBilder, 'kacheln', `${KACHEL[art]}.webp`)).png().toBuffer()).toString('base64');

// Alles Wichtige steht im mittleren Quadrat: Kleine Vorschauen schneiden links und rechts ab.
function bild(t, satz, motiv) {
  const v = t.vorschaubild;
  const zitat = v.zitat.replace('{satz}', satz);
  let g = 58;
  let zeilen = [zitat];
  while (g > 44 && breite(zitat, g, 800) > 590) g -= 2;
  if (breite(zitat, g, 800) > 590) {
    g = 44;
    zeilen = umbrechen(zitat, Math.floor(590 / (g * 0.55)));
  }
  const motivGroesse = 228 - (zeilen.length - 1) * g * 1.15;
  const text = (y, groesse, gewicht, farbe, inhalt) =>
    `<text x="600" y="${y}" font-family="${SCHRIFT}" font-size="${groesse}" font-weight="${gewicht}" fill="${farbe}" text-anchor="middle">${esc(inhalt)}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
    <rect width="1200" height="630" fill="#FFFFFF"/>
    <rect width="1200" height="12" fill="#07549A"/>
    ${text(76, passend([v.titel], 600, 60, 800), 800, '#14283D', v.titel)}
    ${text(118, passend([v.unter], 600, 36, 400), 400, '#52606D', v.unter)}
    <rect x="289" y="146" width="622" height="328" fill="#FFFFFF" stroke="#07549A" stroke-width="8"/>
    <image x="${600 - motivGroesse / 2}" y="156" width="${motivGroesse}" height="${motivGroesse}" href="data:image/png;base64,${motiv}"/>
    ${zeilen.map((z, i) => text(450 - (zeilen.length - 1 - i) * g * 1.15, g, 800, '#14283D', z)).join('')}
    ${text(517, passend([v.fuss], 600, 34, 700), 700, '#07549A', v.fuss)}
    ${text(564, passend([v.frei], 600, 40, 800), 800, '#14283D', v.frei)}
    ${text(604, 24, 600, '#52606D', 'Tap for Words')}
  </svg>`;
}

for (const [sprache, t] of SPRACHEN) {
  const auftraege = [[`sprechhilfe-${sprache}.png`, t.tafel[1].text, 'tafel']];
  for (const s of t.situationen) {
    const aufSeite = [...s.saetze.map((x) => x.text), ...(s.felder ?? []).map((f) => f.text)];
    if (!aufSeite.includes(s.bildSatz)) throw new Error(`${sprache}/${s.slug}: bildSatz steht nicht auf der Seite`);
    auftraege.push([`sprechhilfe-${sprache}-${s.slug}.png`, s.bildSatz, s.art]);
  }
  for (const [datei, satz, art] of auftraege) {
    await sharp(Buffer.from(bild(t, satz, await kachel(art)))).png({ compressionLevel: 9, palette: true }).toFile(join(ziel, datei));
    console.log(datei);
  }
}

// Sperrbildschirm (iPhone Pro Max, 1290×2796): oben bleibt Platz für Uhrzeit und Datum,
// unten für Taschenlampe und Kamera. Andere Handys schneiden am Rand ab, nicht in der Mitte.
function sperrbildschirm(t) {
  const B = 1290;
  const innen = 970;
  const block = (text, g, gewicht, faktor, einzug = 0, kopf = false) =>
    umbrechen(text, Math.floor((innen - einzug) / (g * faktor))).map((z, i) => ({ z: i === 0 && einzug ? `•  ${z}` : z, g, gewicht, x: i === 0 ? 0 : einzug, kopf }));
  let skala = 1;
  let kopfZeilen;
  let koerperZeilen;
  let kopfHoehe;
  let koerperHoehe;
  let hoehe;
  do {
    const g = (n) => Math.round(n * skala);
    kopfZeilen = [
      ...block(t.karte.ausweisTitel, g(44), 600, 0.5, 0, true),
      { abstand: g(12) },
      ...block(t.karte.titel, g(92), 800, 0.54, 0, true),
      { abstand: g(20) },
      ...block(t.karte.kurz, g(50), 500, 0.48, 0, true),
    ];
    kopfHoehe = kopfZeilen.reduce((summe, z) => summe + (z.abstand ?? z.g * 1.22), 0) + g(104);
    koerperZeilen = [
      ...block(t.karte.bitte, g(60), 700, 0.5),
      ...t.karte.hinweise.flatMap((h) => [{ abstand: g(16) }, ...block(h, g(58), 500, 0.48, g(44))]),
    ];
    koerperHoehe = koerperZeilen.reduce((summe, z) => summe + (z.abstand ?? z.g * 1.22), 0) + g(116);
    hoehe = kopfHoehe + koerperHoehe;
    skala -= 0.03;
  } while (hoehe > 1600 && skala > 0.55);
  const oben = 880;
  let y = oben + Math.round(56 * skala);
  const teile = [];
  for (const z of [...kopfZeilen, { abstand: Math.round(64 * skala) }, ...koerperZeilen]) {
    if (z.abstand) y += z.abstand;
    else {
      y += z.g * 1.22;
      teile.push(`<text x="${160 + (z.x ?? 0)}" y="${y - z.g * 0.25}" font-family="${SCHRIFT}" font-size="${z.g}" font-weight="${z.gewicht}" fill="${z.kopf ? '#FFFFFF' : '#14283D'}">${esc(z.z)}</text>`);
    }
  }
  const unten = oben + hoehe;
  const mehr = umbrechen(t.ausweisseite.mehr, 48);
  const fuss = [...mehr.map((z) => ({ z, g: 42, gewicht: 400 })), { z: t.kurzadresse, g: passend([t.kurzadresse], 1100, 46, 700), gewicht: 700 }]
    .map((z, i) => `<text x="${B / 2}" y="${unten + 90 + i * 60}" font-family="${SCHRIFT}" font-size="${z.g}" font-weight="${z.gewicht}" fill="#FFFFFF" text-anchor="middle">${esc(z.z)}</text>`)
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${B}" height="2796" viewBox="0 0 ${B} 2796">
    <rect width="${B}" height="2796" fill="#07549A"/>
    <clipPath id="karte"><rect x="80" y="${oben}" width="1130" height="${hoehe}" rx="48"/></clipPath>
    <g clip-path="url(#karte)">
      <rect x="80" y="${oben}" width="1130" height="${hoehe}" fill="#FFFFFF"/>
      <rect x="80" y="${oben}" width="1130" height="${kopfHoehe}" fill="#063C70"/>
      ${teile.join('')}
    </g>
    ${fuss}
  </svg>`;
}

const kurzSymbol = (pfad) => `<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192" viewBox="0 0 192 192">
  <rect width="192" height="192" fill="#07549A"/>${symbol(pfad, 48, 48, 96, '#FFFFFF')}</svg>`;

for (const [sprache, t] of SPRACHEN) {
  const datei = `sperrbildschirm-${sprache}.png`;
  await sharp(Buffer.from(sperrbildschirm(t))).png({ compressionLevel: 9, palette: true }).toFile(join(zielBilder, datei));
  console.log(datei);
}
for (const bereich of ['gespraech', 'schreiben']) {
  await sharp(Buffer.from(kurzSymbol(PFADE[bereich]))).png({ compressionLevel: 9, palette: true }).toFile(join(zielBilder, `kurz-${bereich}.png`));
  console.log(`kurz-${bereich}.png`);
}
