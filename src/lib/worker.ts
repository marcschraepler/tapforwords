/**
 * Offline worker and manifest of Tap for Words, a separate scope per language.
 * The rest of the Navigator stays without a worker (public/sw.js unregisters old ones).
 * Pages: network first, then cache, so corrections arrive immediately; if the network hangs, the cache after 3 s.
 * /_astro/: file names carry a hash, therefore cache first.
 * The cache name carries the build stamp: every deployment creates a new cache and removes the old one only
 * once the new one is complete.
 *
 * The cache of a version is filled only on install, by the manual update and with what was missing then; a page
 * loaded while browsing is never stored, it may already belong to the next deployment.
 *
 * On install everything a page needs offline is preloaded:
 * its scripts and styles, their imports (chunks) and the fonts listed in the
 * styles. Looking only at the page is not enough for that.
 */
import { appContent, LANGUAGES, type Language } from './app';
import { languageTag } from './bases';
import { BOARD_IDS, boardPath, boardsPath, boardsPrintPath, myTopicPath } from './board-templates';
import { BOARD_TEXTS } from './board-texts';
import { TERMS } from './terms';
import { DRAW_TEXTS } from './draw-texts';
import { WORD_FIND_ACTIVE } from './word-provider';
import { readingPaths } from './reading-paths';
import { REQUEST_IMAGE, CUSTOM_REQUEST_IMAGE } from './card';
import { tileImage } from './images';

/** The worker serves everything below this from the cache, including the lock screen image outside the tiles. */
const IMAGE_FOLDER = '/sprechhilfe-bilder/';

export const basePaths = () => LANGUAGES.map((language) => ({ params: { appBase: appContent(language).basis.slice(1, -1) || undefined }, props: { language } }));

/** Status bar of the installed app in the header colour (--tfw-canvas), so that both form one surface. */
export const BAR = '#F2F2F7';

/** Cache names apply to the whole domain: no prefix may be the start of another. */
const PREFIXES: Record<Language, string> = {
  de: 'sprechhilfe-',
  fr: 'aide-communication-',
  it: 'aiuto-comunicazione-',
  en: 'communication-aid-',
  sv: 'samtalsstod-',
  es: 'ayuda-hablar-',
  pt: 'ajuda-falar-',
  nl: 'praathulp-',
  pl: 'pomoc-mowieniu-',
  tr: 'iletisim-yardimi-',
  uk: 'dopomoha-movlennia-',
  ru: 'pomoshch-obshcheniya-',
  zh: 'goutong-gongju-',
};

/* global __BUILD_ID__ */
/** Vitest does not know the value from astro.config.mjs. */
const BUILD_ID = typeof __BUILD_ID__ === 'undefined' ? 'test' : __BUILD_ID__;

/** Selection, six boards, the page for personal topics and the PDF list; the PDF files themselves are only fetched on request. */
const boardPages = (language: Language) => [boardsPath(language), ...BOARD_IDS.map((id) => boardPath(language, id)), myTopicPath(language), boardsPrintPath(language)];

/** `reading` comes from the caller: the flag reads `import.meta.env`, which the browser tests that import this file do not have. */
export function offlinePages(language: Language, reading = false): string[] {
  const f = appContent(language);
  return [f.pfade.tafel, f.pfade.schreiben, f.pfade.zeichnen, f.pfade.hilfe, f.pfade.sprache, f.pfade.darstellung, f.pfade.ton, f.pfade.stimme, f.pfade.stimmenNeu, f.pfade.tonhilfe, f.pfade.install, f.pfade.sicherung, f.pfade.tafelDrucken, f.pfade.themen, ...(WORD_FIND_ACTIVE ? [f.pfade.wortFinden] : []), ...(reading ? Object.values(readingPaths(language)) : []), f.pfade.info, f.pfade.geschichte, f.pfade.fachkraefte, f.pfade.grundlagen, f.pfade.forschung, f.pfade.einsatz, f.pfade.technik, f.pfade.entstehung, f.pfade.zuruecksetzen, f.pfade.anleitung, f.pfade.hilfeKacheln, f.pfade.hilfeEigene, f.pfade.hilfeThemen, f.pfade.hilfeAnordnen, f.pfade.hilfeSchreiben, f.pfade.hilfeZeichnen, f.pfade.hilfeKarte, f.pfade.angehoerige, f.pfade.kontakt, f.pfade.lizenzen, f.pfade.rueckmeldung, f.pfade.datenschutz, f.pfade.impressum, f.pfade.ausweis, f.pfade.karte, f.pfade.karteBearbeiten, f.pfade.karteDrucken, f.pfade.karteSpeichern, f.pfade.karteVerwalten, `${f.basis}background/`, ...boardPages(language)];
}

/** Without these there is no offline use; everything else may fail and is added later. */
export function offlineCore(language: Language): string[] {
  const { pfade } = appContent(language);
  return [pfade.tafel, pfade.schreiben, pfade.zeichnen, pfade.ausweis, pfade.karte];
}

export function offlineImages(language: Language): string[] {
  const f = appContent(language);
  const names = [
    ...[...f.library.phrases, ...f.esGehtUm].map((s) => s.symbol),
    ...f.situationen.map((s) => s.symbol),
    'bild:hilfe', 'bild:ausweis', 'bild:thema', 'bild:wie-sehr', ...[...Object.values(REQUEST_IMAGE), CUSTOM_REQUEST_IMAGE].map((n) => `bild:${n}`), 'bild:gespraech',
  ];
  return [...new Set(names.flatMap((n) => (n?.startsWith('bild:') ? [tileImage(n)] : []))), `${IMAGE_FOLDER}brand-mark.svg`];
}

const BODY = String.raw`/** References in a file: href/src in HTML, url() in CSS, import in scripts. Only /_astro/ counts. \x60 is the backtick the build writes for import(). */
function verweise(text, pfad) {
  const treffer = [];
  if (/\.css$/.test(pfad)) for (const m of text.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)) treffer.push(m[1]);
  else if (/\.js$/.test(pfad)) for (const m of text.matchAll(/(?:from|import)\s*\(?\s*["'\x60](\.{1,2}\/[^"'\x60]+)["'\x60]/g)) treffer.push(m[1]);
  else for (const m of text.matchAll(/(?:href|src)="(\/_astro\/[^"]+)"/g)) treffer.push(m[1]);
  const basis = self.location.origin + pfad;
  return treffer
    .filter((v) => !v.startsWith('data:'))
    .map((v) => {
      try {
        return new URL(v, basis).pathname;
      } catch {
        return '';
      }
    })
    .filter((p) => p.startsWith('/_astro/') && !p.endsWith('.woff'));
}

/** Generous, because weak Wi-Fi is slow, but a hanging request must not block the installation for ever. */
const frist = () => (AbortSignal.timeout ? AbortSignal.timeout(LADEFRIST) : undefined);

/** A sign-in or error page can answer in place of a file and still report success. Stored, it would break the app for good. */
const fremd = (pfad, antwort) => !pfad.endsWith('/') && (antwort.headers.get('content-type') || '').includes('text/html');

/** A short network dropout should not cost the whole installation. streng (manual update): bypass the HTTP cache. */
async function hole(pfad, streng) {
  const lade = async () => {
    const antwort = await fetch(new Request(pfad, streng ? { cache: 'reload', signal: frist() } : { signal: frist() }));
    if (!antwort.ok || fremd(pfad, antwort)) throw new Error(pfad + ' ' + antwort.status);
    return antwort;
  };
  return lade().catch(lade);
}

/** Stores the pages with everything they refer to. Files first, pages last: no page is ever stored without its files. */
async function ladeSeiten(cache, seiten, streng) {
  const antworten = [];
  const gesehen = new Set();
  // Read each page at once: unread answers keep their connection, and with more pages than connections all would wait for ever.
  let offen = (
    await Promise.all(
      seiten.map(async (pfad) => {
        const antwort = await hole(pfad, streng);
        antworten.push([pfad, antwort]);
        const dateien = verweise(await antwort.clone().text(), pfad);
        // Every page of the app needs scripts and styles; one without them comes from somebody else.
        if (dateien.length === 0) throw new Error(pfad + ' is not a page of the app');
        return dateien;
      }),
    )
  ).flat();
  while (offen.length > 0) {
    const naechste = [];
    await Promise.all(
      offen.map(async (pfad) => {
        if (gesehen.has(pfad)) return;
        gesehen.add(pfad);
        // The hash in the name keeps an already stored file valid; that saves data on every update.
        const vorhanden = await (streng ? cache : caches).match(pfad, { ignoreVary: true });
        await cache.put(pfad, vorhanden && !fremd(pfad, vorhanden) ? vorhanden : await hole(pfad, streng));
        if (/\.(woff2?|ttf|png|svg|webp)$/.test(pfad)) return;
        const antwort = await cache.match(pfad);
        naechste.push(...verweise(await antwort.text(), pfad));
      }),
    );
    offen = naechste.filter((p) => !gesehen.has(p));
  }
  await Promise.all(antworten.map(([pfad, antwort]) => cache.put(pfad, antwort)));
}

/** Optional pages: together, because they share files; if one of them fails, each on its own. */
const ladeWeitere = (cache, seiten, streng) =>
  ladeSeiten(cache, seiten, streng).catch(() => Promise.all(seiten.map((pfad) => ladeSeiten(cache, [pfad], streng).catch(() => {}))));

const ladeBilder = (cache, bilder, streng) => Promise.all(bilder.map((pfad) => hole(pfad, streng).then((antwort) => cache.put(pfad, antwort)).catch(() => {})));

/** The pages for communicating are mandatory; help, settings and images are not and must not prevent offline use. */
async function ladeAlles(cache, streng, frueh) {
  await ladeSeiten(cache, PFLICHT, streng);
  const weitere = Promise.all([ladeBilder(cache, BILDER, streng), ladeWeitere(cache, SEITEN.filter((p) => !PFLICHT.includes(p)), streng)]);
  await (frueh ? Promise.race([weitere, new Promise((fertig) => setTimeout(fertig, ERSTFRIST))]) : weitere);
}

let ergaenzung = null;
let auffrischung = null;

/** Adds what was missing at installation as soon as the network works again. */
function ergaenze() {
  if (auffrischung) return auffrischung.catch(() => {});
  ergaenzung =
    ergaenzung ||
    (async () => {
      const cache = await caches.open(VERSION);
      const da = new Set((await cache.keys()).map((anfrage) => new URL(anfrage.url).pathname));
      // Without the mandatory pages the installation is still running or was never complete.
      if (!PFLICHT.every((p) => da.has(p))) return;
      const fehlt = (pfad) => !da.has(pfad);
      const bilder = BILDER.filter(fehlt);
      const seiten = SEITEN.filter(fehlt);
      if (bilder.length + seiten.length === 0) return;
      // After a deployment the server has the pages of the next version; they come complete, with its own worker.
      const gespeichert = await gespeicherterBuild(cache);
      if (gespeichert && (await holeBuild()) !== gespeichert) return;
      await Promise.all([ladeBilder(cache, bilder, false), ladeWeitere(cache, seiten, false)]);
    })()
      .catch(() => {})
      .finally(() => (ergaenzung = null));
  return ergaenzung;
}

/** If installation fails, the previous worker and cache stay; the browser tries again later. */
async function installiere() {
  const gabEsSchon = await caches.has(VERSION);
  const build = await holeBuild().catch(() => null);
  try {
    // Without an earlier version nothing works offline yet: then one hanging help page must not hold up the board.
    // With one, the old version stays until the new one has everything it can get.
    const erste = !(await caches.keys()).some((n) => n.startsWith(PRAEFIX) && n !== VERSION);
    const cache = await caches.open(VERSION);
    await ladeAlles(cache, false, erste);
    if (build) {
      // If another deployment arrived in the meantime, the pages would be mixed.
      const danach = await holeBuild().catch(() => build);
      if (danach !== build) throw new Error('Build changed');
      await merkeBuild(cache, build);
    }
  } catch (fehler) {
    if (!gabEsSchon) await caches.delete(VERSION);
    throw fehler;
  }
  await self.skipWaiting();
}

self.addEventListener('install', (event) => event.waitUntil(installiere()));

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((namen) => Promise.all(namen.filter((n) => n.startsWith(PRAEFIX) && n !== VERSION).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

async function holeBuild() {
  const antwort = await fetch(BUILD, { cache: 'no-store', signal: AbortSignal.timeout ? AbortSignal.timeout(BUILDFRIST) : undefined });
  if (!antwort.ok) throw new Error(String(antwort.status));
  return (await antwort.json()).build;
}

const merkeBuild = (cache, build) => cache.put(BUILD, new Response(JSON.stringify({ build }), { headers: { 'Content-Type': 'application/json' } }));
const gespeicherterBuild = async (cache) => {
  const antwort = await cache.match(BUILD);
  return antwort ? (await antwort.json()).build : null;
};

/** First load completely into a staging state, then take over: an abort leaves the current state untouched. */
async function auffrischen(erzwingen) {
  const build = await holeBuild();
  const cache = await caches.open(VERSION);
  if (!erzwingen && (await gespeicherterBuild(cache)) === build) return 'aktuell';
  // Both write into the same cache. Only now: a hanging help page must not delay the answer “aktuell”.
  await ergaenzung;

  const zwischen = VERSION + '-neu';
  await caches.delete(zwischen);
  try {
    const neu = await caches.open(zwischen);
    await ladeAlles(neu, true);
    // If another deployment arrived in the meantime, the pages would be mixed.
    if ((await holeBuild()) !== build) throw new Error('Build changed');
    // Files first, pages last: this way an abort never leaves a page without its files.
    const rang = (anfrage) => {
      const { pathname } = new URL(anfrage.url);
      return pathname.startsWith('/_astro/') ? 0 : SEITEN_SET.has(pathname) ? 2 : 1;
    };
    const anfragen = [...(await neu.keys())].sort((a, b) => rang(a) - rang(b));
    for (const anfrage of anfragen) await cache.put(anfrage, await neu.match(anfrage));
    await merkeBuild(cache, build);
    return 'neu';
  } finally {
    await caches.delete(zwischen);
  }
}

self.addEventListener('message', (event) => {
  if (event.data && event.data.typ === 'build') {
    event.waitUntil(caches.open(VERSION).then(gespeicherterBuild).catch(() => null).then((build) => event.ports[0].postMessage({ build: build || '' })));
    return;
  }
  if (!event.data || event.data.typ !== 'auffrischen') return;
  auffrischung = auffrischung || auffrischen(event.data.erzwingen).finally(() => (auffrischung = null));
  event.waitUntil(
    auffrischung.then(
      (stand) => event.ports[0].postMessage({ stand }),
      () => event.ports[0].postMessage({ stand: 'fehler' }),
    ),
  );
});

/** A broken cache must not block the way to the network. */
const ausSpeicher = (pfad) => caches.open(VERSION).then((cache) => cache.match(pfad)).catch(() => undefined);

self.addEventListener('fetch', (event) => {
  const anfrage = event.request;
  if (anfrage.method !== 'GET') return;
  const url = new URL(anfrage.url);
  if (url.origin !== self.location.origin) return;

  // Weak clinic Wi-Fi: if the network hangs, show the stored page after WARTEZEIT.
  // The page from the network is never stored here: after a deployment it refers to files this version does not have,
  // and a dropout would leave an unusable board. A new version arrives only complete, with its own worker.
  // Changing pages inside the app fetches the page by script (ClientRouter), so neither the mode nor “accept” tells it apart.
  if (url.pathname.startsWith(BASIS) && SEITEN_SET.has(url.pathname)) {
    const netz = fetch(anfrage);
    event.waitUntil(netz.then((antwort) => (antwort.ok ? ergaenze() : undefined)).catch(() => {}));
    event.respondWith(
      ausSpeicher(url.pathname).then((gespeichert) => {
        if (!gespeichert)
          return netz.catch(async (fehler) => {
            // Never show the personal board under the address of another one: the person would point at the wrong pictures.
            if (url.pathname.startsWith(TAFELN)) return new Response(TAFEL_FEHLT, { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
            const start = await ausSpeicher(BASIS);
            if (start) return start;
            throw fehler;
          });
        // Redirects (language switch, www) arrive here as opaqueredirect with ok === false.
        const brauchbar = netz.then((a) => (a.ok || a.type === 'opaqueredirect' ? a : gespeichert), () => gespeichert);
        const ablauf = new Promise((fertig) => setTimeout(() => fertig(gespeichert), WARTEZEIT));
        return Promise.race([brauchbar, ablauf]);
      }),
    );
    return;
  }

  // Safari requests audio in chunks and rejects a whole response from the cache.
  if (url.pathname.startsWith('/sprechhilfe-audio/') || url.pathname.startsWith('/sprechhilfe-stimmen/')) {
    const bereich = /bytes=(\d+)-(\d*)/.exec(anfrage.headers.get('range') || '');
    event.respondWith(
      caches.match(url.pathname).catch(() => undefined).then(async (treffer) => {
        if (!treffer) return fetch(anfrage);
        if (!bereich) return treffer;
        const daten = await treffer.arrayBuffer();
        const von = Number(bereich[1]);
        const bis = Math.min(bereich[2] ? Number(bereich[2]) : daten.byteLength - 1, daten.byteLength - 1);
        if (von > bis || von >= daten.byteLength) {
          return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + daten.byteLength } });
        }
        return new Response(daten.slice(von, bis + 1), {
          status: 206,
          headers: {
            'Content-Type': treffer.headers.get('Content-Type') || 'audio/mp4',
            'Content-Range': 'bytes ' + von + '-' + bis + '/' + daten.byteLength,
            'Content-Length': String(bis - von + 1),
          },
        });
      }),
    );
    return;
  }

  if (url.pathname.startsWith('/_astro/') || url.pathname.startsWith(BILDORDNER)) {
    event.respondWith(
      caches.match(anfrage, { ignoreVary: true }).catch(() => undefined).then(
        (treffer) =>
          treffer ||
          fetch(anfrage).then((antwort) => {
            if (antwort.ok && !fremd(url.pathname, antwort) && !url.pathname.endsWith('.wasm')) {
              const kopie = antwort.clone();
              caches.open(VERSION).then((cache) => cache.put(anfrage, kopie)).catch(() => {});
            }
            return antwort;
          }),
      ),
    );
  }
});
`;

/** Shared worker of both tools; the values differ only in scope, cache names and page list. */
export function buildWorker(w: { basis: string; prefix: string; version: string; pages: string[]; core: string[]; bilder: string[]; imageFolder: string; boards: string; boardMissing: string }): string {
  const head = [
    `const BASIS = ${JSON.stringify(w.basis)};`,
    `const PRAEFIX = ${JSON.stringify(w.prefix)};`,
    `const VERSION = ${JSON.stringify(w.prefix + w.version)};`,
    `const SEITEN = ${JSON.stringify(w.pages)};`,
    'const SEITEN_SET = new Set(SEITEN);',
    `const PFLICHT = ${JSON.stringify(w.core)};`,
    `const BILDER = ${JSON.stringify(w.bilder)};`,
    `const BILDORDNER = ${JSON.stringify(w.imageFolder)};`,
    `const TAFELN = ${JSON.stringify(w.boards)};`,
    `const TAFEL_FEHLT = ${JSON.stringify(w.boardMissing)};`,
    'const WARTEZEIT = 3000;',
    'const LADEFRIST = 60000;',
    'const ERSTFRIST = 15000;',
    'const BUILDFRIST = 10000;',
    "const BUILD = '/build.json';",
  ];
  return `${head.join('\n')}\n\n${BODY}`;
}

/** Stands alone: when it is needed, nothing else of that board is on the device. */
function boardMissing(language: Language): string {
  const f = appContent(language);
  const t = BOARD_TEXTS[language];
  return `<!doctype html><html lang="${languageTag(language)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${t.boards}</title><style>:root{color-scheme:light dark}body{margin:0;padding:1.5rem;font:1.25rem/1.5 system-ui,sans-serif;background:#f2f2f7;color:#0f1419}a{display:inline-flex;align-items:center;min-height:3.5rem;padding:0 1.25rem;border-radius:.75rem;background:#0b5394;color:#fff;font-weight:700;text-decoration:none}@media(prefers-color-scheme:dark){body{background:#000;color:#fff}}</style></head><body><main><p>${t.offline}</p><a href="${f.pfade.tafel}">${TERMS[language].home}</a></main></body></html>`;
}

/** `logos` of partners come from the caller for the same reason as `reading`. */
export function workerSource(language: Language, reading = false, logos: readonly string[] = []): string {
  return buildWorker({ basis: appContent(language).basis, prefix: PREFIXES[language], version: BUILD_ID, pages: offlinePages(language, reading), core: offlineCore(language), bilder: [...offlineImages(language), ...logos], imageFolder: IMAGE_FOLDER, boards: boardsPath(language), boardMissing: boardMissing(language) });
}

export function manifest(language: Language) {
  const f = appContent(language);
  return {
    name: f.name,
    short_name: f.appShortName,
    description: f.manifestDescription,
    id: f.basis,
    start_url: `${f.basis}?von=startbildschirm`,
    scope: f.basis,
    display: 'standalone',
    /** No `theme_color`: Chrome on Android paints the navigation bar of the installed app with it, in dark mode too, and there is no value for dark. */
    background_color: BAR,
    lang: language,
    icons: [
      { src: '/sprechhilfe-bilder/app-icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/sprechhilfe-bilder/app-icon-maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
      { src: '/sprechhilfe-bilder/app-icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/sprechhilfe-bilder/app-icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    /** Makes Android show the large install dialog with screenshots instead of just name and icon. */
    screenshots: ([['tafel', f.name], ['gross', f.frame.largeLabel], ['schreiben', f.writePage.messageWrite]] as const).map(([file, label]) => ({
      src: `/sprechhilfe-bilder/bildschirme/${language}-${file}.jpg`,
      sizes: '780x1688',
      type: 'image/jpeg',
      form_factor: 'narrow',
      label,
    })),
    /** Long press on the icon (Android, Windows). Android may show only the first ones, so the most urgent comes first. */
    shortcuts: [
      { name: f.boardPage.cardShort, path: f.pfade.karte, hash: '', icon: 'karte' },
      { name: f.writePage.messageWrite, path: f.pfade.schreiben, hash: '#schreiben', icon: 'schreiben' },
      { name: DRAW_TEXTS[language].zeichnen, path: f.pfade.zeichnen, hash: '', icon: 'zeichnen' },
      { name: BOARD_TEXTS[language].boards, path: boardsPath(language), hash: '', icon: 'tafeln' },
    ].map(({ name, path, hash, icon }) => ({
      name,
      url: `${path}?von=kurzbefehl${hash}`,
      icons: [{ src: `/sprechhilfe-bilder/kurz-${icon}.png`, sizes: '192x192', type: 'image/png' }],
    })),
  };
}
