/**
 * Offline-Worker und Manifest der Sprechhilfe, je Sprache eigener Bereich.
 * Der übrige Navigator bleibt ohne Worker (public/sw.js meldet alte ab).
 * Seiten: erst Netz, dann Zwischenspeicher, damit Korrekturen sofort ankommen; hängt das Netz, nach 3 s der Speicher.
 * /_astro/: Dateinamen tragen einen Hash, deshalb erst Zwischenspeicher.
 * Seiten ändern sich: VERSION erhöhen.
 *
 * Beim Installieren wird alles vorgeladen, was eine Seite offline braucht:
 * ihre Skripte und Stile, deren Importe (Chunks) und die Schriften, die in den
 * Stilen stehen. Nur auf die Seite zu schauen reicht dafür nicht.
 */
import { ausweisBild, sprechhilfe, SPRACHEN, type Sprache } from './sprechhilfe';
import { WORT_FINDEN_AKTIV } from './sprechhilfe-wortanbieter';
import { BITTE_BILD, EIGENE_BITTE_BILD } from './sprechhilfe-karte';
import { kachelbild } from './sprechhilfe-bilder';

/** Alles darunter liefert der Worker aus dem Zwischenspeicher, auch das Sperrbildschirm-Bild außerhalb der Kacheln. */
const BILDORDNER = '/sprechhilfe-bilder/';

export const basisPfade = () => SPRACHEN.map((sprache) => ({ params: { sprechbasis: sprechhilfe(sprache).basis.slice(1, -1) || undefined }, props: { sprache } }));

/** Statusleiste der installierten App in der Farbe der Kopfzeile (--tfw-canvas), damit beide eine Fläche bilden. */
export const SPRECHHILFE_LEISTE = '#F2F2F7';

/** Cache-Namen gelten für die ganze Domain: kein Präfix darf Anfang eines anderen sein. */
const CACHE: Record<Sprache, { praefix: string; version: string }> = {
  de: { praefix: 'sprechhilfe-', version: 'v117' },
  fr: { praefix: 'aide-communication-', version: 'v111' },
  it: { praefix: 'aiuto-comunicazione-', version: 'v105' },
  en: { praefix: 'communication-aid-', version: 'v104' },
  sv: { praefix: 'samtalsstod-', version: 'v55' },
  es: { praefix: 'ayuda-hablar-', version: 'v39' },
  pt: { praefix: 'ajuda-falar-', version: 'v39' },
  nl: { praefix: 'praathulp-', version: 'v39' },
  pl: { praefix: 'pomoc-mowieniu-', version: 'v39' },
};

export function offlineSeiten(sprache: Sprache): string[] {
  const f = sprechhilfe(sprache);
  return [f.pfade.tafel, f.pfade.schreiben, f.pfade.hilfe, f.pfade.sprache, f.pfade.ton, f.pfade.stimme, f.pfade.stimmenNeu, f.pfade.tonhilfe, f.pfade.install, f.pfade.sicherung, ...(WORT_FINDEN_AKTIV ? [f.pfade.wortFinden] : []), f.pfade.info, f.pfade.fachkraefte, f.pfade.grundlagen, f.pfade.forschung, f.pfade.einsatz, f.pfade.technik, f.pfade.entstehung, f.pfade.zuruecksetzen, f.pfade.kontakt, f.pfade.lizenzen, f.pfade.rueckmeldung, f.pfade.ausweis, f.pfade.karte, f.pfade.karteBearbeiten, f.pfade.karteDrucken];
}

export function offlineBilder(sprache: Sprache): string[] {
  const f = sprechhilfe(sprache);
  const namen = [
    ...[...f.bibliothek.aussagen, ...f.esGehtUm].map((s) => s.symbol),
    ...f.situationen.map((s) => s.symbol),
    'bild:hilfe', 'bild:ausweis', 'bild:thema', 'bild:wie-sehr', ...[...Object.values(BITTE_BILD), EIGENE_BITTE_BILD].map((n) => `bild:${n}`), 'bild:gespraech',
  ];
  return [...new Set(namen.flatMap((n) => (n?.startsWith('bild:') ? [kachelbild(n)] : []))), ausweisBild(sprache).src, `${BILDORDNER}brand-mark.svg`];
}

const RUMPF = String.raw`/** Verweise in einer Datei: href/src im HTML, url() im CSS, import im Skript. Nur /_astro/ zählt. \x60 ist der Backtick, den der Build für import() schreibt. */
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

/** streng (manuelles Aktualisieren): am HTTP-Speicher vorbei, und eine fehlende Seite oder Datei bricht ab. */
async function ladeAlles(cache, streng) {
  const frisch = (pfad) => (streng ? new Request(pfad, { cache: 'reload' }) : pfad);
  await cache.addAll(SEITEN.map(frisch));
  await Promise.all(BILDER.map((pfad) => cache.add(frisch(pfad)).catch(() => {})));
  const gesehen = new Set();
  let offen = SEITEN;
  while (offen.length > 0) {
    const naechste = [];
    await Promise.all(
      offen.map(async (pfad) => {
        if (gesehen.has(pfad)) return;
        gesehen.add(pfad);
        try {
          if (pfad.startsWith('/_astro/')) await cache.add(pfad);
          const antwort = await cache.match(pfad);
          if (!antwort || /\.(woff2?|ttf|png|svg|webp)$/.test(pfad)) return;
          naechste.push(...verweise(await antwort.text(), pfad));
        } catch (fehler) {
          if (streng) throw fehler;
          /* eine fehlende Datei darf die Installation nicht kippen */
        }
      }),
    );
    offen = naechste.filter((p) => !gesehen.has(p));
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(VERSION)
      .then((cache) => ladeAlles(cache).then(() => cache.add(BUILD).catch(() => {})))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((namen) => Promise.all(namen.filter((n) => n.startsWith(PRAEFIX) && n !== VERSION).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

async function holeBuild() {
  const antwort = await fetch(BUILD, { cache: 'no-store' });
  if (!antwort.ok) throw new Error(String(antwort.status));
  return (await antwort.json()).build;
}

/** Erst vollständig in einen Zwischenstand laden, dann übernehmen: ein Abbruch lässt den bisherigen Stand unberührt. */
async function auffrischen(erzwingen) {
  const build = await holeBuild();
  const cache = await caches.open(VERSION);
  const gespeichert = await cache.match(BUILD);
  if (!erzwingen && gespeichert && (await gespeichert.json()).build === build) return 'aktuell';

  const zwischen = VERSION + '-neu';
  await caches.delete(zwischen);
  try {
    const neu = await caches.open(zwischen);
    await ladeAlles(neu, true);
    // Kam währenddessen ein weiteres Deployment, wären die Seiten gemischt.
    if ((await holeBuild()) !== build) throw new Error('Build gewechselt');
    for (const anfrage of await neu.keys()) await cache.put(anfrage, await neu.match(anfrage));
    await cache.put(BUILD, new Response(JSON.stringify({ build }), { headers: { 'Content-Type': 'application/json' } }));
    return 'neu';
  } finally {
    await caches.delete(zwischen);
  }
}

let auffrischung = null;

self.addEventListener('message', (event) => {
  if (!event.data || event.data.typ !== 'auffrischen') return;
  auffrischung = auffrischung || auffrischen(event.data.erzwingen).finally(() => (auffrischung = null));
  event.waitUntil(
    auffrischung.then(
      (stand) => event.ports[0].postMessage({ stand }),
      () => event.ports[0].postMessage({ stand: 'fehler' }),
    ),
  );
});

self.addEventListener('fetch', (event) => {
  const anfrage = event.request;
  if (anfrage.method !== 'GET') return;
  const url = new URL(anfrage.url);
  if (url.origin !== self.location.origin) return;

  // Schwaches Klinik-WLAN: Hängt das Netz, nach WARTEZEIT die gespeicherte Seite zeigen; die frische landet trotzdem im Speicher.
  const akzeptiertHtml = anfrage.headers.get('accept')?.includes('text/html') === true;
  if ((anfrage.mode === 'navigate' || akzeptiertHtml) && url.pathname.startsWith(BASIS) && SEITEN_SET.has(url.pathname)) {
    const netz = fetch(anfrage).then((antwort) => {
      if (antwort.ok) {
        const kopie = antwort.clone();
        return caches.open(VERSION).then((cache) => cache.put(url.pathname, kopie)).then(() => antwort);
      }
      return antwort;
    });
    event.waitUntil(netz.catch(() => {}));
    event.respondWith(
      caches.open(VERSION).then((cache) =>
        cache.match(url.pathname).then((gespeichert) => {
          if (!gespeichert) return netz.catch(() => cache.match(BASIS));
          const frist = new Promise((fertig) => setTimeout(() => fertig(gespeichert), WARTEZEIT));
          return Promise.race([netz.catch(() => gespeichert), frist]);
        }),
      ),
    );
    return;
  }

  // Safari fragt Audio in Teilstücken an und verwirft eine ganze Antwort aus dem Speicher.
  if (url.pathname.startsWith('/sprechhilfe-audio/') || url.pathname.startsWith('/sprechhilfe-stimmen/')) {
    const bereich = /bytes=(\d+)-(\d*)/.exec(anfrage.headers.get('range') || '');
    event.respondWith(
      caches.match(url.pathname).then(async (treffer) => {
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
      caches.match(anfrage, { ignoreVary: true }).then(
        (treffer) =>
          treffer ||
          fetch(anfrage).then((antwort) => {
            if (antwort.ok && !url.pathname.endsWith('.wasm')) {
              const kopie = antwort.clone();
              caches.open(VERSION).then((cache) => cache.put(anfrage, kopie));
            }
            return antwort;
          }),
      ),
    );
  }
});
`;

/** Gemeinsamer Worker beider Werkzeuge; die Werte unterscheiden sich nur in Bereich, Cache-Namen und Seitenliste. */
export function baueWorker(w: { basis: string; praefix: string; version: string; seiten: string[]; bilder: string[]; bildordner: string }): string {
  const kopf = [
    `const BASIS = ${JSON.stringify(w.basis)};`,
    `const PRAEFIX = ${JSON.stringify(w.praefix)};`,
    `const VERSION = ${JSON.stringify(w.praefix + w.version)};`,
    `const SEITEN = ${JSON.stringify(w.seiten)};`,
    'const SEITEN_SET = new Set(SEITEN);',
    `const BILDER = ${JSON.stringify(w.bilder)};`,
    `const BILDORDNER = ${JSON.stringify(w.bildordner)};`,
    'const WARTEZEIT = 3000;',
    "const BUILD = '/build.json';",
  ];
  return `${kopf.join('\n')}\n\n${RUMPF}`;
}

export function workerQuelle(sprache: Sprache): string {
  const { praefix, version } = CACHE[sprache];
  return baueWorker({ basis: sprechhilfe(sprache).basis, praefix, version, seiten: offlineSeiten(sprache), bilder: offlineBilder(sprache), bildordner: BILDORDNER });
}

export function manifest(sprache: Sprache) {
  const f = sprechhilfe(sprache);
  return {
    name: f.name,
    short_name: f.appKurzname,
    description: f.manifestBeschreibung,
    id: f.basis,
    start_url: `${f.basis}?von=startbildschirm`,
    scope: f.basis,
    display: 'standalone',
    background_color: SPRECHHILFE_LEISTE,
    theme_color: SPRECHHILFE_LEISTE,
    lang: sprache,
    icons: [
      { src: '/sprechhilfe-bilder/app-icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/sprechhilfe-bilder/app-icon-maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
      { src: '/sprechhilfe-bilder/app-icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/sprechhilfe-bilder/app-icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    /** Zeigt Android das große Installationsfenster mit Bildern statt nur Name und Symbol. */
    screenshots: ([['tafel', f.name], ['gross', f.rahmen.grossLabel], ['schreiben', f.schreibseite.nachrichtSchreiben]] as const).map(([datei, label]) => ({
      src: `/sprechhilfe-bilder/bildschirme/${sprache}-${datei}.jpg`,
      sizes: '780x1688',
      type: 'image/jpeg',
      form_factor: 'narrow',
      label,
    })),
    /** Langes Drücken auf das Symbol (Android, Windows): direkt zu Schreiben. */
    shortcuts: [
      {
        name: f.schreibseite.nachrichtSchreiben,
        url: `${f.pfade.schreiben}?von=kurzbefehl#schreiben`,
        icons: [{ src: '/sprechhilfe-bilder/kurz-schreiben.png', sizes: '192x192', type: 'image/png' }],
      },
    ],
  };
}
