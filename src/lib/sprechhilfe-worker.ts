/**
 * Offline-Worker und Manifest der Sprechhilfe, je Sprache eigener Bereich.
 * Der übrige Navigator bleibt ohne Worker (public/sw.js meldet alte ab).
 * Seiten: erst Netz, dann Zwischenspeicher, damit Korrekturen sofort ankommen; hängt das Netz, nach 3 s der Speicher.
 * /_astro/: Dateinamen tragen einen Hash, deshalb erst Zwischenspeicher.
 * Der Cache-Name trägt den Build-Stand: Jedes Deployment legt einen neuen Speicher an und entfernt den alten erst,
 * wenn der neue vollständig ist.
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
const PRAEFIXE: Record<Sprache, string> = {
  de: 'sprechhilfe-',
  fr: 'aide-communication-',
  it: 'aiuto-comunicazione-',
  en: 'communication-aid-',
  sv: 'samtalsstod-',
  es: 'ayuda-hablar-',
  pt: 'ajuda-falar-',
  nl: 'praathulp-',
  pl: 'pomoc-mowieniu-',
};

/* global __BUILD_ID__ */
/** Vitest kennt den Wert aus astro.config.mjs nicht. */
const BUILD_ID = typeof __BUILD_ID__ === 'undefined' ? 'test' : __BUILD_ID__;

export function offlineSeiten(sprache: Sprache): string[] {
  const f = sprechhilfe(sprache);
  return [f.pfade.tafel, f.pfade.schreiben, f.pfade.zeichnen, f.pfade.hilfe, f.pfade.sprache, f.pfade.darstellung, f.pfade.ton, f.pfade.stimme, f.pfade.stimmenNeu, f.pfade.tonhilfe, f.pfade.install, f.pfade.sicherung, f.pfade.tafelDrucken, ...(WORT_FINDEN_AKTIV ? [f.pfade.wortFinden] : []), f.pfade.info, f.pfade.geschichte, f.pfade.fachkraefte, f.pfade.grundlagen, f.pfade.forschung, f.pfade.einsatz, f.pfade.technik, f.pfade.entstehung, f.pfade.zuruecksetzen, f.pfade.anleitung, f.pfade.hilfeKacheln, f.pfade.hilfeEigene, f.pfade.hilfeAnordnen, f.pfade.hilfeSchreiben, f.pfade.hilfeZeichnen, f.pfade.hilfeKarte, f.pfade.angehoerige, f.pfade.kontakt, f.pfade.lizenzen, f.pfade.rueckmeldung, f.pfade.ausweis, f.pfade.karte, f.pfade.karteBearbeiten, f.pfade.karteDrucken];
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

/** Ein kurzer Aussetzer im Netz soll nicht die ganze Installation kosten. */
const hole = (cache, anfrage) => cache.add(anfrage).catch(() => cache.add(anfrage));

/** Seiten und /_astro/ sind Pflicht, Bilder nicht. streng (manuelles Aktualisieren): am HTTP-Speicher vorbei. */
async function ladeAlles(cache, streng) {
  const frisch = (pfad) => (streng ? new Request(pfad, { cache: 'reload' }) : pfad);
  await Promise.all(SEITEN.map((pfad) => hole(cache, frisch(pfad))));
  const gesehen = new Set();
  let offen = SEITEN;
  while (offen.length > 0) {
    const naechste = [];
    await Promise.all(
      offen.map(async (pfad) => {
        if (gesehen.has(pfad)) return;
        gesehen.add(pfad);
        if (pfad.startsWith('/_astro/')) {
          // Der Hash im Namen macht eine schon gespeicherte Datei gültig; das spart Daten bei jedem Update.
          const vorhanden = streng ? undefined : await caches.match(pfad, { ignoreVary: true });
          if (vorhanden) await cache.put(pfad, vorhanden);
          else await hole(cache, pfad);
        }
        if (/\.(woff2?|ttf|png|svg|webp)$/.test(pfad)) return;
        const antwort = await cache.match(pfad);
        naechste.push(...verweise(await antwort.text(), pfad));
      }),
    );
    offen = naechste.filter((p) => !gesehen.has(p));
  }
  await Promise.all(BILDER.map((pfad) => cache.add(frisch(pfad)).catch(() => {})));
}

/** Scheitert die Installation, bleiben Worker und Speicher von vorher; der Browser versucht es später erneut. */
async function installiere() {
  const gabEsSchon = await caches.has(VERSION);
  try {
    const cache = await caches.open(VERSION);
    await ladeAlles(cache, false);
    await cache.add(BUILD).catch(() => {});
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
    // Dateien zuerst, Seiten zuletzt: Ein Abbruch lässt so nie eine Seite ohne ihre Dateien zurück.
    const rang = (anfrage) => {
      const { pathname } = new URL(anfrage.url);
      return pathname.startsWith('/_astro/') ? 0 : SEITEN_SET.has(pathname) ? 2 : 1;
    };
    const anfragen = [...(await neu.keys())].sort((a, b) => rang(a) - rang(b));
    for (const anfrage of anfragen) await cache.put(anfrage, await neu.match(anfrage));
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

/** Ein gestörter Speicher darf den Weg ins Netz nicht versperren. */
const ausSpeicher = (pfad) => caches.open(VERSION).then((cache) => cache.match(pfad)).catch(() => undefined);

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
        // Ein voller Speicher darf die geladene Seite nicht verhindern.
        event.waitUntil(caches.open(VERSION).then((cache) => cache.put(url.pathname, kopie)).catch(() => {}));
      }
      return antwort;
    });
    event.waitUntil(netz.catch(() => {}));
    event.respondWith(
      ausSpeicher(url.pathname).then((gespeichert) => {
        if (!gespeichert)
          return netz.catch(async (fehler) => {
            const start = await ausSpeicher(BASIS);
            if (start) return start;
            throw fehler;
          });
        // Weiterleitungen (Sprachweiche, www) kommen hier als opaqueredirect mit ok === false an.
        const brauchbar = netz.then((a) => (a.ok || a.type === 'opaqueredirect' ? a : gespeichert), () => gespeichert);
        const frist = new Promise((fertig) => setTimeout(() => fertig(gespeichert), WARTEZEIT));
        return Promise.race([brauchbar, frist]);
      }),
    );
    return;
  }

  // Safari fragt Audio in Teilstücken an und verwirft eine ganze Antwort aus dem Speicher.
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
            if (antwort.ok && !url.pathname.endsWith('.wasm')) {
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
  return baueWorker({ basis: sprechhilfe(sprache).basis, praefix: PRAEFIXE[sprache], version: BUILD_ID, seiten: offlineSeiten(sprache), bilder: offlineBilder(sprache), bildordner: BILDORDNER });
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
