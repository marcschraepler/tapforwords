/// <reference types="vite/client" />
/**
 * The voice for the device: load, verify, remove and speak with it. Everything is in the cache
 * `sh-stimmen-<sprache>`; nothing is sent, the sentence stays in the browser.
 */
import workerAddress from './tts-worker?worker&url';
import placeWasm from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url';
import espeakWasm from 'espeak-ng/dist/espeak-ng.wasm?url';
import type { Gender } from '../voice';
import type { Language } from '../bases';

const RUNTIME = [workerAddress, placeWasm, espeakWasm];
const RUNTIME_CACHE = 'sh-stimmen-laufzeit';
const folderFrom = (language: Language, kind: Gender) => `/sprechhilfe-stimmen/${language}-${kind}/`;
const storage = (language: Language) => caches.open(`sh-stimmen-${language}`);

let runtimeComparison: Promise<void> | null = null;

/**
 * Keeps the ~13 MB WASM/worker runtime once in `sh-stimmen-laufzeit` instead of twice per language,
 * quietly loads new hashes after a deploy and cleans up old hashes.
 */
export function updateRuntime(signal?: AbortSignal): Promise<void> {
  if (typeof caches === 'undefined') return Promise.resolve();
  if (runtimeComparison && !signal) return runtimeComparison;
  const run = (async () => {
    const cache = await caches.open(RUNTIME_CACHE);
    const current = new Set(RUNTIME.map((p) => new URL(p, location.href).pathname));
    for (const path of RUNTIME) {
      if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
      if (await cache.match(path)) continue;
      await threeTimes(signal ?? new AbortController().signal, async () => {
        const response = await fetch(path, { signal, cache: 'no-cache' });
        if (!response.ok || response.headers.get('content-type')?.includes('text/html')) throw new Error(`${path}: ${response.status}`);
        await cache.put(path, response);
      });
    }
    // Only now: an aborted download leaves the old runtime usable.
    for (const request of await cache.keys()) {
      if (!current.has(new URL(request.url).pathname)) await cache.delete(request);
    }
  })();
  if (!signal) {
    runtimeComparison = run.finally(() => {
      runtimeComparison = null;
    });
    return runtimeComparison;
  }
  return run;
}

async function hasMoreVoices(): Promise<boolean> {
  for (const name of await caches.keys()) {
    if (!name.startsWith('sh-stimmen-') || name === RUNTIME_CACHE) continue;
    const cache = await caches.open(name);
    for (const request of await cache.keys()) {
      if (new URL(request.url).pathname.endsWith('/fertig')) return true;
    }
  }
  return false;
}

const activeDownloads = new Set<string>();

export async function cleanOrphans(language: Language): Promise<void> {
  if (typeof caches === 'undefined') return;
  const cache = await storage(language);
  const entries = await cache.keys();
  for (const kind of ['w', 'm'] as const) {
    if (activeDownloads.has(`${language}-${kind}`)) continue;
    const folder = folderFrom(language, kind);
    let hasFiles = false;
    let hasCompleted = false;
    for (const request of entries) {
      const path = new URL(request.url).pathname;
      if (!path.startsWith(folder)) continue;
      hasFiles = true;
      if (path === `${folder}fertig`) hasCompleted = true;
    }
    if (hasFiles && !hasCompleted) await remove(language, kind);
  }
}

export async function isLoaded(language: Language, kind: Gender): Promise<boolean> {
  if (typeof caches === 'undefined') return false;
  const cache = await storage(language);
  return (await cache.match(`${folderFrom(language, kind)}fertig`)) !== undefined;
}

export async function remove(language: Language, kind: Gender): Promise<void> {
  if (typeof caches === 'undefined') return;
  const cache = await storage(language);
  const folder = folderFrom(language, kind);
  for (const request of await cache.keys()) if (new URL(request.url).pathname.startsWith(folder)) await cache.delete(request);
  if (!(await hasMoreVoices())) await caches.delete(RUNTIME_CACHE);
  end();
}

const hex = (data: ArrayBuffer) => [...new Uint8Array(data)].map((b) => b.toString(16).padStart(2, '0')).join('');

/** Weak clinic Wi-Fi aborts large transfers. */
async function threeTimes<T>(signal: AbortSignal, attempt: () => Promise<T>): Promise<T> {
  for (let n = 1; ; n++) {
    try {
      return await attempt();
    } catch (error) {
      if (n === 3 || signal.aborted) throw error;
    }
  }
}

export async function loadVoice(language: Language, kind: Gender, progress: (percent: number) => void, signal: AbortSignal): Promise<void> {
  const key = `${language}-${kind}`;
  activeDownloads.add(key);
  const folder = folderFrom(language, kind);
  const cache = await storage(language);
  void navigator.storage?.persist?.();
  const retrieve = async (path: string) => {
    const response = await fetch(path, { signal, cache: 'no-cache' });
    if (!response.ok || response.headers.get('content-type')?.includes('text/html')) throw new Error(`${path}: ${response.status}`);
    return response;
  };
  try {
    const response = await retrieve(`${folder}index.json`);
    const index = (await response.clone().json()) as { teile: { datei: string; bytes: number; sha256: string }[] };
    const total = index.teile.reduce((n, t) => n + t.bytes, 0);
    const slot = await navigator.storage?.estimate?.();
    if (slot?.quota !== undefined && slot.quota - (slot.usage ?? 0) < total * 1.5) throw new Error('not enough storage');
    await cache.put(`${folder}index.json`, response);
    await cache.put(`${folder}konfig.json`, await retrieve(`${folder}konfig.json`));
    let there = 0;
    await updateRuntime(signal);
    progress(0);
    for (const part of index.teile) {
      const data = await threeTimes(signal, async () => (await retrieve(`${folder}${part.datei}`)).arrayBuffer());
      if (hex(await crypto.subtle.digest('SHA-256', data)) !== part.sha256) throw new Error('checksum');
      await cache.put(`${folder}${part.datei}`, new Response(data));
      there += part.bytes;
      progress(Math.floor((there / total) * 10) * 10);
    }
    await cache.put(`${folder}fertig`, new Response('ja'));
  } catch (error) {
    await remove(language, kind);
    throw error;
  } finally {
    activeDownloads.delete(key);
  }
}

let worker: Worker | null = null;
let rest: ReturnType<typeof setTimeout> | undefined;
let number = 0;
const open = new Map<number, (sound: Blob | null, partMissing?: boolean) => void>();

function end(): void {
  worker?.terminate();
  worker = null;
  open.forEach((done) => done(null));
  open.clear();
}

function wav(pcm: Float32Array, rate: number): Blob {
  const head = new DataView(new ArrayBuffer(44));
  const text = (place: number, word: string) => [...word].forEach((z, i) => head.setUint8(place + i, z.charCodeAt(0)));
  text(0, 'RIFF');
  head.setUint32(4, 36 + pcm.length * 2, true);
  text(8, 'WAVEfmt ');
  head.setUint32(16, 16, true);
  head.setUint16(20, 1, true);
  head.setUint16(22, 1, true);
  head.setUint32(24, rate, true);
  head.setUint32(28, rate * 2, true);
  head.setUint16(32, 2, true);
  head.setUint16(34, 16, true);
  text(36, 'data');
  head.setUint32(40, pcm.length * 2, true);
  const data = Int16Array.from(pcm, (x) => Math.max(-1, Math.min(1, x)) * 32767);
  return new Blob([head.buffer, data.buffer], { type: 'audio/wav' });
}

/** `null` if the voice does not deliver in time; then the device speaks. */
export function create(language: Language, kind: Gender, text: string, deadline = 8000): Promise<Blob | null> {
  if (!worker) {
    worker = new Worker(workerAddress, { type: 'module' });
    worker.onmessage = (e: MessageEvent<{ nr: number; pcm?: Float32Array; rate?: number; fehler?: string }>) => {
      const { nr, pcm, rate, fehler: error } = e.data;
      open.get(nr)?.(pcm && rate ? wav(pcm, rate) : null, error?.includes('fehlt:'));
      open.delete(nr);
    };
    worker.onerror = end;
  }
  clearTimeout(rest);
  // A loaded model occupies a lot of memory, which iOS otherwise takes back together with the tab.
  rest = setTimeout(end, 120_000);
  const nr = ++number;
  const active = worker;
  return new Promise((done) => {
    const alarm = setTimeout(() => {
      open.delete(nr);
      done(null);
    }, deadline);
    open.set(nr, (sound, partMissing) => {
      clearTimeout(alarm);
      // Safari clears storage on its own: if a part is missing, the voice counts as not loaded again.
      if (partMissing) void remove(language, kind);
      done(sound);
    });
    active.postMessage({ nr, folder: folderFrom(language, kind), text });
  });
}
