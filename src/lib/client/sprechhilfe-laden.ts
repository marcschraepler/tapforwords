/// <reference types="vite/client" />
/**
 * Die Stimme fürs Gerät: laden, prüfen, entfernen und damit sprechen. Alles liegt im Speicher
 * `sh-stimmen-<sprache>`; gesendet wird nichts, der Satz bleibt im Browser.
 */
import workerAdresse from './sprechhilfe-tts-worker?worker&url';
import ortWasm from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url';
import espeakWasm from 'espeak-ng/dist/espeak-ng.wasm?url';
import type { Geschlecht } from '../sprechhilfe-stimme';
import type { Sprache } from '../sprechhilfe-basen';

const LAUFZEIT = [workerAdresse, ortWasm, espeakWasm];
const LAUFZEIT_CACHE = 'sh-stimmen-laufzeit';
const ordnerVon = (sprache: Sprache, art: Geschlecht) => `/sprechhilfe-stimmen/${sprache}-${art}/`;
const speicher = (sprache: Sprache) => caches.open(`sh-stimmen-${sprache}`);

let laufzeitAbgleich: Promise<void> | null = null;

/**
 * Hält die ~13 MB WASM-/Worker-Laufzeit einmalig in `sh-stimmen-laufzeit` statt je Sprache doppelt,
 * lädt nach einem Deploy neue Hashes still nach und räumt alte Hashes auf.
 */
export function aktualisiereLaufzeit(signal?: AbortSignal): Promise<void> {
  if (typeof caches === 'undefined') return Promise.resolve();
  if (laufzeitAbgleich && !signal) return laufzeitAbgleich;
  const lauf = (async () => {
    const cache = await caches.open(LAUFZEIT_CACHE);
    const aktuell = new Set(LAUFZEIT.map((p) => new URL(p, location.href).pathname));
    for (const pfad of LAUFZEIT) {
      if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
      if (await cache.match(pfad)) continue;
      await dreimal(signal ?? new AbortController().signal, async () => {
        const antwort = await fetch(pfad, { signal, cache: 'no-cache' });
        if (!antwort.ok) throw new Error(`${pfad}: ${antwort.status}`);
        await cache.put(pfad, antwort);
      });
    }
    // Erst jetzt: Ein abgebrochener Download lässt die alte Laufzeit nutzbar.
    for (const anfrage of await cache.keys()) {
      if (!aktuell.has(new URL(anfrage.url).pathname)) await cache.delete(anfrage);
    }
  })();
  if (!signal) {
    laufzeitAbgleich = lauf.finally(() => {
      laufzeitAbgleich = null;
    });
    return laufzeitAbgleich;
  }
  return lauf;
}

async function hatNochStimmen(): Promise<boolean> {
  for (const name of await caches.keys()) {
    if (!name.startsWith('sh-stimmen-') || name === LAUFZEIT_CACHE) continue;
    const cache = await caches.open(name);
    for (const anfrage of await cache.keys()) {
      if (new URL(anfrage.url).pathname.endsWith('/fertig')) return true;
    }
  }
  return false;
}

const aktiveDownloads = new Set<string>();

export async function bereinigeWaisen(sprache: Sprache): Promise<void> {
  if (typeof caches === 'undefined') return;
  const cache = await speicher(sprache);
  const eintraege = await cache.keys();
  for (const art of ['w', 'm'] as const) {
    if (aktiveDownloads.has(`${sprache}-${art}`)) continue;
    const ordner = ordnerVon(sprache, art);
    let hatDateien = false;
    let hatFertig = false;
    for (const anfrage of eintraege) {
      const pfad = new URL(anfrage.url).pathname;
      if (!pfad.startsWith(ordner)) continue;
      hatDateien = true;
      if (pfad === `${ordner}fertig`) hatFertig = true;
    }
    if (hatDateien && !hatFertig) await entferne(sprache, art);
  }
}

export async function istGeladen(sprache: Sprache, art: Geschlecht): Promise<boolean> {
  if (typeof caches === 'undefined') return false;
  const cache = await speicher(sprache);
  return (await cache.match(`${ordnerVon(sprache, art)}fertig`)) !== undefined;
}

export async function entferne(sprache: Sprache, art: Geschlecht): Promise<void> {
  if (typeof caches === 'undefined') return;
  const cache = await speicher(sprache);
  const ordner = ordnerVon(sprache, art);
  for (const anfrage of await cache.keys()) if (new URL(anfrage.url).pathname.startsWith(ordner)) await cache.delete(anfrage);
  if (!(await hatNochStimmen())) await caches.delete(LAUFZEIT_CACHE);
  beende();
}

const hex = (daten: ArrayBuffer) => [...new Uint8Array(daten)].map((b) => b.toString(16).padStart(2, '0')).join('');

/** Schwaches Klinik-WLAN bricht große Übertragungen ab. */
async function dreimal<T>(signal: AbortSignal, versuch: () => Promise<T>): Promise<T> {
  for (let n = 1; ; n++) {
    try {
      return await versuch();
    } catch (fehler) {
      if (n === 3 || signal.aborted) throw fehler;
    }
  }
}

export async function ladeStimme(sprache: Sprache, art: Geschlecht, fortschritt: (prozent: number) => void, signal: AbortSignal): Promise<void> {
  const schluessel = `${sprache}-${art}`;
  aktiveDownloads.add(schluessel);
  const ordner = ordnerVon(sprache, art);
  const cache = await speicher(sprache);
  void navigator.storage?.persist?.();
  const hole = async (pfad: string) => {
    const antwort = await fetch(pfad, { signal, cache: 'no-cache' });
    if (!antwort.ok) throw new Error(`${pfad}: ${antwort.status}`);
    return antwort;
  };
  try {
    const antwort = await hole(`${ordner}index.json`);
    const index = (await antwort.clone().json()) as { teile: { datei: string; bytes: number; sha256: string }[] };
    const gesamt = index.teile.reduce((n, t) => n + t.bytes, 0);
    const platz = await navigator.storage?.estimate?.();
    if (platz?.quota !== undefined && platz.quota - (platz.usage ?? 0) < gesamt * 1.5) throw new Error('zu wenig Speicher');
    await cache.put(`${ordner}index.json`, antwort);
    await cache.put(`${ordner}konfig.json`, await hole(`${ordner}konfig.json`));
    let da = 0;
    await aktualisiereLaufzeit(signal);
    fortschritt(0);
    for (const teil of index.teile) {
      const daten = await dreimal(signal, async () => (await hole(`${ordner}${teil.datei}`)).arrayBuffer());
      if (hex(await crypto.subtle.digest('SHA-256', daten)) !== teil.sha256) throw new Error('Prüfsumme');
      await cache.put(`${ordner}${teil.datei}`, new Response(daten));
      da += teil.bytes;
      fortschritt(Math.floor((da / gesamt) * 10) * 10);
    }
    await cache.put(`${ordner}fertig`, new Response('ja'));
  } catch (fehler) {
    await entferne(sprache, art);
    throw fehler;
  } finally {
    aktiveDownloads.delete(schluessel);
  }
}

let arbeiter: Worker | null = null;
let ruhe: ReturnType<typeof setTimeout> | undefined;
let nummer = 0;
const offen = new Map<number, (ton: Blob | null, teilFehlt?: boolean) => void>();

function beende(): void {
  arbeiter?.terminate();
  arbeiter = null;
  offen.forEach((fertig) => fertig(null));
  offen.clear();
}

function wav(pcm: Float32Array, rate: number): Blob {
  const kopf = new DataView(new ArrayBuffer(44));
  const text = (stelle: number, wort: string) => [...wort].forEach((z, i) => kopf.setUint8(stelle + i, z.charCodeAt(0)));
  text(0, 'RIFF');
  kopf.setUint32(4, 36 + pcm.length * 2, true);
  text(8, 'WAVEfmt ');
  kopf.setUint32(16, 16, true);
  kopf.setUint16(20, 1, true);
  kopf.setUint16(22, 1, true);
  kopf.setUint32(24, rate, true);
  kopf.setUint32(28, rate * 2, true);
  kopf.setUint16(32, 2, true);
  kopf.setUint16(34, 16, true);
  text(36, 'data');
  kopf.setUint32(40, pcm.length * 2, true);
  const daten = Int16Array.from(pcm, (x) => Math.max(-1, Math.min(1, x)) * 32767);
  return new Blob([kopf.buffer, daten.buffer], { type: 'audio/wav' });
}

/** `null`, wenn die Stimme nicht rechtzeitig liefert; dann spricht das Gerät. */
export function erzeuge(sprache: Sprache, art: Geschlecht, text: string, frist = 8000): Promise<Blob | null> {
  if (!arbeiter) {
    arbeiter = new Worker(workerAdresse, { type: 'module' });
    arbeiter.onmessage = (e: MessageEvent<{ nr: number; pcm?: Float32Array; rate?: number; fehler?: string }>) => {
      const { nr, pcm, rate, fehler } = e.data;
      offen.get(nr)?.(pcm && rate ? wav(pcm, rate) : null, fehler?.includes('fehlt:'));
      offen.delete(nr);
    };
    arbeiter.onerror = beende;
  }
  clearTimeout(ruhe);
  // Ein geladenes Modell belegt viel Arbeitsspeicher, den iOS sonst mit dem Tab zurückholt.
  ruhe = setTimeout(beende, 120_000);
  const nr = ++nummer;
  const aktiv = arbeiter;
  return new Promise((fertig) => {
    const wecker = setTimeout(() => {
      offen.delete(nr);
      fertig(null);
    }, frist);
    offen.set(nr, (ton, teilFehlt) => {
      clearTimeout(wecker);
      // Safari räumt Speicher von selbst: Fehlt ein Teil, gilt die Stimme wieder als nicht geladen.
      if (teilFehlt) void entferne(sprache, art);
      fertig(ton);
    });
    aktiv.postMessage({ nr, ordner: ordnerVon(sprache, art), text });
  });
}
