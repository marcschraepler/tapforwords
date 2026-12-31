/**
 * Preview experiment “Read” (docs/reading.md): text recognition on the device. Fetches the recognition files of a script
 * once, keeps them for use without internet, and reads a picture in a worker. Nothing of the picture leaves the device.
 */
import workerAddress from './read-ocr-worker?worker&url';
import wasmAddress from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url';
import models from '../../data/reading-models.json';
import type { Language } from '../bases';
import type { ReadLine } from '../reading';
import type { ReadAnswer, ReadJob } from './read-ocr-worker';

/** The recognition files are not on the device yet, and there is no internet to fetch them. */
export class ModelOffline extends Error {}

export interface RecogniseOptions {
  signal: AbortSignal;
  /** The files of a script are being fetched; `share` from 0 to 1. Not called when they are on the device. */
  loading: (share: number) => void;
  working: () => void;
}

type Script = 'latin' | 'eslav' | 'han';
const SCRIPTS: Record<Language, Script> = { de: 'latin', en: 'latin', fr: 'latin', it: 'latin', es: 'latin', pt: 'latin', nl: 'latin', sv: 'latin', pl: 'latin', tr: 'latin', uk: 'eslav', ru: 'eslav', zh: 'han' };

/** Own store: not one of the service worker's, which it empties with every new version. */
const STORE = 'tfw-read-models';
const folder = `/read-models/${models.set}/`;
/** For the progress only; the file is fetched compressed and its real size is not known beforehand. */
const WASM_BYTES = 14_850_000;
/**
 * Longest side of the picture the engine sees. Measured on 45 synthetic pictures: 1600 reads small print as well as
 * larger sizes do, and needs about a third less memory than 2000.
 */
const EDGE = 1600;
/** Second try after a failure, which on a phone is most often too little memory. */
const SMALL_EDGE = 1150;

const aborted = () => new DOMException('Aborted', 'AbortError');

const hex = async (bytes: ArrayBuffer) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), (byte) => byte.toString(16).padStart(2, '0')).join('');

async function file(cache: Cache, address: string, pinned: { bytes: number; sha256: string } | null, signal: AbortSignal, got: (n: number) => void): Promise<ArrayBuffer> {
  const kept = await cache.match(address);
  if (kept) return kept.arrayBuffer();
  // The runtime is the one of the downloadable voices: who has a voice has it already, in another store.
  const elsewhere = pinned ? undefined : await caches.match(address);
  if (elsewhere) {
    await cache.put(address, elsewhere.clone()).catch(() => {});
    return elsewhere.arrayBuffer();
  }
  let response: Response;
  try {
    response = await fetch(address, { signal });
  } catch (error) {
    if (signal.aborted) throw aborted();
    throw new ModelOffline(String(error));
  }
  if (!response.ok || response.headers.get('content-type')?.includes('text/html')) throw new Error(`${address}: ${response.status}`);
  const parts: Uint8Array[] = [];
  const reader = response.body?.getReader();
  try {
    for (let part = await reader?.read(); part && !part.done; part = await reader?.read()) {
      parts.push(part.value);
      got(part.value.length);
    }
  } catch (error) {
    if (signal.aborted) throw aborted();
    throw new ModelOffline(String(error));
  }
  const all = reader ? await new Blob(parts as BlobPart[]).arrayBuffer() : await response.arrayBuffer();
  // A file cut short or changed on the way would fail on every later try: it is not kept.
  if (pinned && all.byteLength !== pinned.bytes) throw new ModelOffline(`${address}: incomplete`);
  if (pinned && (await hex(all)) !== pinned.sha256) throw new Error(`${address}: not the pinned file`);
  await cache.put(address, new Response(all.slice(0), { headers: { 'content-type': response.headers.get('content-type') ?? 'application/octet-stream' } })).catch(() => {});
  return all;
}

/** What one reading needs. The buffers go to the worker and are gone here afterwards, so every try fetches them from the store again. */
async function files(script: Script, { signal, loading }: RecogniseOptions) {
  const cache = await caches.open(STORE);
  const wanted: [string, { bytes: number; sha256: string } | null][] = [
    [wasmAddress, null],
    [`${folder}det.onnx`, models.models.det],
    [`${folder}${script}.onnx`, models.models[script]],
    [`${folder}${script}.txt`, null],
  ];
  const missing = (await Promise.all(wanted.map(async ([address]) => ((await cache.match(address)) ? null : address)))).filter(Boolean);
  const total = wanted.reduce((sum, [address, pinned]) => sum + (missing.includes(address) ? (pinned?.bytes ?? (address === wasmAddress ? WASM_BYTES : 0)) : 0), 0);
  let have = 0;
  if (missing.length > 0) loading(0);
  const got = (n: number) => {
    have += n;
    loading(Math.min(1, have / Math.max(1, total)));
  };
  const [wasm, det, rec, characters] = await Promise.all(wanted.map(([address, pinned]) => file(cache, address, pinned, signal, got)));
  // The worker's own script, for the next time without internet. The service worker answers it from any store.
  if (!(await cache.match(workerAddress))) void fetch(workerAddress).then((response) => (response.ok ? cache.put(workerAddress, response) : undefined)).catch(() => {});
  return { wasm, det, rec, characters: new TextDecoder().decode(characters) };
}

/** Files of an earlier version of the recognition or of the app. */
async function tidy(): Promise<void> {
  const cache = await caches.open(STORE);
  const current = new Set([wasmAddress, workerAddress].map((address) => new URL(address, location.href).pathname));
  for (const request of await cache.keys()) {
    const { pathname } = new URL(request.url);
    if (!pathname.startsWith(folder) && !current.has(pathname)) await cache.delete(request);
  }
}

async function pixels(picture: Blob, edge: number): Promise<{ pixels: ArrayBuffer; width: number; height: number }> {
  const image = await createImageBitmap(picture);
  const scale = Math.min(1, edge / Math.max(image.width, image.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const pen = canvas.getContext('2d', { willReadFrequently: true });
  if (!pen) throw new Error('no canvas');
  pen.imageSmoothingQuality = 'high';
  pen.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close?.();
  const data = pen.getImageData(0, 0, canvas.width, canvas.height);
  // Gives the memory of the canvas back at once; Safari keeps it until the page goes otherwise.
  canvas.width = canvas.height = 0;
  return { pixels: data.data.buffer as ArrayBuffer, width: data.width, height: data.height };
}

function read(job: ReadJob, signal: AbortSignal): Promise<ReadLine[]> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(workerAddress, { type: 'module' });
    const end = () => {
      signal.removeEventListener('abort', stop);
      worker.terminate();
    };
    const stop = () => {
      end();
      reject(aborted());
    };
    signal.addEventListener('abort', stop);
    worker.onerror = (event) => {
      end();
      reject(new Error(event.message || 'worker'));
    };
    worker.onmessage = ({ data }: MessageEvent<ReadAnswer>) => {
      end();
      if ('lines' in data) resolve(data.lines);
      else reject(new Error(data.error));
    };
    worker.postMessage(job, [job.wasm, job.det, job.rec, job.pixels]);
  });
}

/** The lines of the picture, each turned level, in no particular order: `textOfLines` puts them in order. */
export async function recogniseText(picture: Blob, language: Language, options: RecogniseOptions): Promise<ReadLine[]> {
  if (typeof caches === 'undefined' || typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') throw new Error('not supported');
  const attempt = async (edge: number) => {
    const needed = await files(SCRIPTS[language], options);
    if (options.signal.aborted) throw aborted();
    options.working();
    return read({ ...needed, ...(await pixels(picture, edge)) }, options.signal);
  };
  try {
    return await attempt(EDGE);
  } catch (error) {
    if (options.signal.aborted || error instanceof ModelOffline) throw error;
    return await attempt(SMALL_EDGE);
  } finally {
    void tidy().catch(() => {});
  }
}
