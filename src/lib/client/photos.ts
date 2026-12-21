import { trackUmami } from '../umami-track';

/**
 * My photos: choose, scale down, save on the device (IndexedDB), show.
 * No photo leaves the device; there is no link and no upload.
 */
export interface Photo {
  id: string;
  bild: Blob;
  text: string;
  erstellt: number;
  wort?: string;
}

const DB_NAME = 'navigator-sprechhilfe-fotos';
const STORE = 'fotos';

function open(): Promise<IDBDatabase> {
  return new Promise((ok, error) => {
    if (typeof indexedDB === 'undefined') return error(new Error('no IndexedDB'));
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: 'id' });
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
      // Only on completion is the photo safely on the device; full storage often aborts only here.
      tx.oncomplete = () => ok(request.result);
      tx.onabort = () => error(tx.error ?? request.error ?? new DOMException('abgebrochen', 'AbortError'));
    });
  } finally {
    db.close();
  }
}

export const allPhotos = async () => (await withStore<Photo[]>('readonly', (s) => s.getAll())).sort((a, b) => b.erstellt - a.erstellt);
/** The native app then updates its recovery copy (native/web/bridge.ts). */
async function change<T>(work: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const result = await withStore('readwrite', work);
  globalThis.window?.dispatchEvent(new Event('app-photos-new'));
  return result;
}

export const savePhoto = (photo: Photo) => change((s) => s.put(photo));
export const deletePhoto = (id: string) => change((s) => s.delete(id));
export const deleteAllPhotos = () => change((s) => s.clear());

/** Save a new photo; analytics only learns that one was added. */
export async function newPhoto(photo: Photo): Promise<void> {
  await savePhoto(photo);
  trackUmami('sprechhilfe-foto-neu');
}
