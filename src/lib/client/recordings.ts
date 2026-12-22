import { photoUid, sentenceUid } from '../order';

/**
 * Personal recordings on the device, one per own tile, under the identifier of the tile. A database of its own, so that
 * photos and sentences need no migration.
 */
export interface Recording {
  uid: string;
  audio: Blob;
}

const DB_NAME = 'tap-for-words-recordings';
const STORE = 'recordings';

function open(): Promise<IDBDatabase> {
  return new Promise((ok, error) => {
    if (typeof indexedDB === 'undefined') return error(new Error('no IndexedDB'));
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: 'uid' });
    request.onsuccess = () => ok(request.result);
    request.onerror = () => error(request.error);
  });
}

async function withStore<T>(mode: IDBTransactionMode, work: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((ok, error) => {
      const tx = db.transaction(STORE, mode);
      const request = work(tx.objectStore(STORE));
      // Full storage often aborts only on completion.
      tx.oncomplete = () => ok(request.result);
      tx.onabort = () => error(tx.error ?? request.error ?? new DOMException('aborted', 'AbortError'));
    });
  } finally {
    db.close();
  }
}

const there = new Map<string, { audio: Blob; url: string }>();
const forget = (uid: string) => {
  const entry = there.get(uid);
  if (entry) URL.revokeObjectURL(entry.url);
  there.delete(uid);
};
const hold = (uid: string, audio: Blob) => {
  forget(uid);
  there.set(uid, { audio, url: URL.createObjectURL(audio) });
};

/** The native app then updates its recovery copy (native/web/bridge.ts). */
const changed = () => globalThis.window?.dispatchEvent(new Event('app-recordings-new'));

export const allRecordings = (): Promise<Recording[]> => withStore<Recording[]>('readonly', (s) => s.getAll());

/** From the database instead of memory: another tab may have changed it meanwhile. */
export const storedRecording = async (uid: string): Promise<Blob | null> => (await withStore<Recording | undefined>('readonly', (s) => s.get(uid)))?.audio ?? null;

/** Ready before the first tap: iOS only plays a sound that starts directly in the tap, without waiting for the database. */
export async function loadRecordings(): Promise<void> {
  const list = await allRecordings();
  [...there.keys()].forEach(forget);
  list.forEach((r) => hold(r.uid, r.audio));
}

export const recordingOf = (uid: string): Blob | null => there.get(uid)?.audio ?? null;
export const recordingUrl = (uid: string | undefined): string | undefined => (uid === undefined ? undefined : there.get(uid)?.url);

export async function saveRecording(uid: string, audio: Blob): Promise<void> {
  // Firefox and Safari cannot store a blob from the database again once its entry is gone.
  const copy = new Blob([await audio.arrayBuffer()], { type: 'audio/wav' });
  await withStore('readwrite', (s) => s.put({ uid, audio: copy }));
  hold(uid, copy);
  changed();
}

export async function deleteRecording(uid: string): Promise<void> {
  await withStore('readwrite', (s) => s.delete(uid));
  forget(uid);
  changed();
}

export async function deleteAllRecordings(): Promise<void> {
  await withStore('readwrite', (s) => s.clear());
  [...there.keys()].forEach(forget);
  changed();
}

/** Only recordings whose tile exists; one left over from an interrupted deletion goes neither into a backup nor onto a tile. */
export const uidsOfTiles = (sentences: readonly string[], photoIds: readonly string[]): Set<string> => new Set([...sentences.map(sentenceUid), ...photoIds.map(photoUid)]);
