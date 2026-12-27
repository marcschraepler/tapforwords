import type { Gender } from '../voice';
import type { Language } from '../bases';

/**
 * The bundled voices: ready-made audio files per fixed sentence. A reused
 * <audio> element instead of Web Audio, because the iPhone does not output Web Audio in silent mode.
 */

interface AudioDirectory {
  sprache: Language;
  w: Record<string, string>;
  m: Record<string, string>;
  /** Size in MB per voice that can be downloaded completely to the device. */
  laden: Partial<Record<Gender, number>>;
}

let element: HTMLAudioElement | null = null;

export function directory(): AudioDirectory | null {
  const raw = typeof document === 'undefined' ? null : document.getElementById('app-audio')?.textContent;
  return raw ? (JSON.parse(raw) as AudioDirectory) : null;
}

const address = (language: Language, kind: Gender, name: string) => `/sprechhilfe-audio/${language}/${kind}/${name}.m4a`;

type Recordings = Pick<AudioDirectory, 'sprache' | Gender>;

/** The page knows all recordings of its own language and, where the card is shown, those of the card in the others. */
function recordingsFor(language?: Language): Recordings | null {
  const v = directory();
  if (!v || !language || language === v.sprache) return v;
  const card = (JSON.parse(document.getElementById('app-card-audio')?.textContent ?? '{}') as Partial<Record<Language, Omit<Recordings, 'sprache'>>>)[language];
  return card ? { sprache: language, ...card } : null;
}

export function audioAddress(text: string, kind: Gender, language?: Language): string | null {
  const v = recordingsFor(language);
  if (!v || !Object.hasOwn(v[kind], text)) return null;
  return address(v.sprache, kind, v[kind][text]);
}

export function hasBundledVoice(kind: Gender, language?: Language): boolean {
  const v = recordingsFor(language);
  return v !== null && Object.keys(v[kind]).length > 0;
}

let watchdog: ReturnType<typeof setInterval> | undefined;
let playback = 0;
const GUARD_TICK = 500;
/** Ticks until a recording without a start counts as failed (hanging clinic Wi-Fi) and a paused one as ended (phone call). */
const WITHOUT_START = 16;
const PAUSED = 10;

/**
 * An <audio> does not always report its end: a hanging request stays without an error, a call pauses without
 * “ended”. Without this check “Stoppen” would stay on screen.
 */
function guard(a: HTMLAudioElement, done: () => void, error: () => void, withoutStart: number): void {
  let begun = false;
  let wait = 0;
  watchdog = setInterval(() => {
    if (document.hidden) return;
    if (a.ended) return end(done);
    if (!a.paused && a.currentTime > 0) {
      begun = true;
      wait = 0;
      return;
    }
    if (++wait >= (begun ? PAUSED : withoutStart)) end(begun ? done : error);
  }, GUARD_TICK);
}

function end(next: () => void): void {
  stopAudio();
  next();
}

export function playAudio(source: string, tempo: number, done: () => void, error: () => void, begun?: () => void, withoutStart = WITHOUT_START): void {
  element ??= new Audio();
  const a = element;
  clearInterval(watchdog);
  a.onended = () => end(done);
  a.onerror = () => end(error);
  a.onplaying = begun ?? null;
  a.src = source;
  a.preservesPitch = true;
  // Loading a new source resets playbackRate to defaultPlaybackRate.
  a.defaultPlaybackRate = tempo;
  a.playbackRate = tempo;
  const nr = ++playback;
  guard(a, done, error, withoutStart);
  void a.play().catch((e: unknown) => {
    if (nr === playback && (e as DOMException)?.name !== 'AbortError') end(error);
  });
}

export function stopAudio(): void {
  clearInterval(watchdog);
  playback++;
  if (!element) return;
  element.onended = null;
  element.onerror = null;
  element.onplaying = null;
  element.pause();
}

// iOS only allows play() directly after a tap; a short silent clip keeps the element open for it.
const SILENCE = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAIlYAAESsAAACABAAZGF0YQIAAAAAAA==';

export function unlockAudio(): void {
  stopAudio();
  element ??= new Audio();
  element.onended = null;
  element.onerror = null;
  element.onplaying = null;
  element.src = SILENCE;
  void element.play().catch(() => {});
}

/** A sign-in page that answered in place of a recording; it would stay silent for good. */
const foreign = (r: Response | undefined): boolean => r?.headers.get('content-type')?.includes('text/html') ?? false;

/** After choosing a bundled voice, fetch all its sentences for offline use (max. 4 in parallel). */
export async function keepOffline(kind: Gender, language?: Language): Promise<void> {
  const v = recordingsFor(language);
  if (!v || typeof caches === 'undefined' || navigator.onLine === false) return;
  const cache = await caches.open(`sh-stimmen-${v.sprache}`);
  const paths = [...new Set(Object.values(v[kind]))].map((name) => address(v.sprache, kind, name));
  let next = 0;
  const worker = async () => {
    while (next < paths.length) {
      const path = paths[next++];
      try {
        const there = await cache.match(path);
        if (there && !foreign(there)) continue;
        await cache.add(path);
        if (foreign(await cache.match(path))) await cache.delete(path);
      } catch {
        /* a single missing file does not block the others */
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(4, paths.length) }, worker));
}
