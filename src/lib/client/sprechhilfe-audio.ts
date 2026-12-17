import type { Geschlecht } from '../sprechhilfe-stimme';
import type { Sprache } from '../sprechhilfe-basen';

/**
 * Die mitgelieferten Stimmen: fertige Audiodateien je festem Satz. Ein wiederverwendetes
 * <audio>-Element statt Web Audio, weil das iPhone Web Audio im Stumm-Modus nicht ausgibt.
 */

interface Verzeichnis {
  sprache: Sprache;
  w: Record<string, string>;
  m: Record<string, string>;
  /** Größe in MB je Stimme, die man ganz aufs Gerät laden kann. */
  laden: Partial<Record<Geschlecht, number>>;
}

let element: HTMLAudioElement | null = null;

export function verzeichnis(): Verzeichnis | null {
  const roh = typeof document === 'undefined' ? null : document.getElementById('sh-audio')?.textContent;
  return roh ? (JSON.parse(roh) as Verzeichnis) : null;
}

const adresse = (sprache: Sprache, art: Geschlecht, name: string) => `/sprechhilfe-audio/${sprache}/${art}/${name}.m4a`;

export function audioAdresse(text: string, art: Geschlecht, sprache?: Sprache): string | null {
  const v = verzeichnis();
  if (!v || (sprache && sprache !== v.sprache) || !Object.hasOwn(v[art], text)) return null;
  return adresse(v.sprache, art, v[art][text]);
}

export function hatMitgelieferteStimme(art: Geschlecht, sprache?: Sprache): boolean {
  const v = verzeichnis();
  return v !== null && (!sprache || sprache === v.sprache) && Object.keys(v[art]).length > 0;
}

let waechter: ReturnType<typeof setInterval> | undefined;
let wiedergabe = 0;
const WAECHTER_TAKT = 500;
/** Takte, bis eine Aufnahme ohne Beginn als gescheitert gilt (hängendes Klinik-WLAN) und eine angehaltene als beendet (Anruf). */
const OHNE_BEGINN = 16;
const ANGEHALTEN = 10;

/**
 * Ein <audio> meldet nicht immer sein Ende: Ein hängender Abruf bleibt ohne Fehler, ein Anruf hält an, ohne
 * „ended“. Ohne diesen Blick bliebe „Stoppen“ stehen.
 */
function bewache(a: HTMLAudioElement, fertig: () => void, fehler: () => void, ohneBeginn: number): void {
  let begonnen = false;
  let warten = 0;
  waechter = setInterval(() => {
    if (document.hidden) return;
    if (a.ended) return beende(fertig);
    if (!a.paused && a.currentTime > 0) {
      begonnen = true;
      warten = 0;
      return;
    }
    if (++warten >= (begonnen ? ANGEHALTEN : ohneBeginn)) beende(begonnen ? fertig : fehler);
  }, WAECHTER_TAKT);
}

function beende(weiter: () => void): void {
  stoppeAudio();
  weiter();
}

export function spieleAudio(quelle: string, tempo: number, fertig: () => void, fehler: () => void, begonnen?: () => void, ohneBeginn = OHNE_BEGINN): void {
  element ??= new Audio();
  const a = element;
  clearInterval(waechter);
  a.onended = () => beende(fertig);
  a.onerror = () => beende(fehler);
  a.onplaying = begonnen ?? null;
  a.src = quelle;
  a.preservesPitch = true;
  // Das Laden einer neuen Quelle setzt playbackRate auf defaultPlaybackRate zurück.
  a.defaultPlaybackRate = tempo;
  a.playbackRate = tempo;
  const nr = ++wiedergabe;
  bewache(a, fertig, fehler, ohneBeginn);
  void a.play().catch((e: unknown) => {
    if (nr === wiedergabe && (e as DOMException)?.name !== 'AbortError') beende(fehler);
  });
}

export function stoppeAudio(): void {
  clearInterval(waechter);
  wiedergabe++;
  if (!element) return;
  element.onended = null;
  element.onerror = null;
  element.onplaying = null;
  element.pause();
}

// iOS erlaubt play() nur direkt nach einem Tipp; ein kurzes stilles Stück hält das Element dafür offen.
const STILLE = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAIlYAAESsAAACABAAZGF0YQIAAAAAAA==';

export function entsperreAudio(): void {
  stoppeAudio();
  element ??= new Audio();
  element.onended = null;
  element.onerror = null;
  element.onplaying = null;
  element.src = STILLE;
  void element.play().catch(() => {});
}

/** Nach der Wahl einer mitgelieferten Stimme alle ihre Sätze für den Betrieb ohne Netz holen (max. 4 parallel). */
export async function haltOffline(art: Geschlecht): Promise<void> {
  const v = verzeichnis();
  if (!v || typeof caches === 'undefined' || navigator.onLine === false) return;
  const cache = await caches.open(`sh-stimmen-${v.sprache}`);
  const pfade = [...new Set(Object.values(v[art]))].map((name) => adresse(v.sprache, art, name));
  let naechste = 0;
  const arbeiter = async () => {
    while (naechste < pfade.length) {
      const pfad = pfade[naechste++];
      try {
        if (!(await cache.match(pfad))) await cache.add(pfad);
      } catch {
        /* einzelne fehlende Datei blockiert die übrigen nicht */
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(4, pfade.length) }, arbeiter));
}
