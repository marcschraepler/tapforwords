import { trackUmami } from '../umami-track';

/**
 * My photos: choose, scale down, save on the device (IndexedDB), show.
 * No photo leaves the device; there is no link and no upload.
 */
export interface Foto {
  id: string;
  bild: Blob;
  text: string;
  erstellt: number;
  wort?: string;
}

const DB_NAME = 'navigator-sprechhilfe-fotos';
const STORE = 'fotos';

function oeffne(): Promise<IDBDatabase> {
  return new Promise((ok, fehler) => {
    if (typeof indexedDB === 'undefined') return fehler(new Error('no IndexedDB'));
    const anfrage = indexedDB.open(DB_NAME, 1);
    anfrage.onupgradeneeded = () => anfrage.result.createObjectStore(STORE, { keyPath: 'id' });
    anfrage.onsuccess = () => ok(anfrage.result);
    anfrage.onerror = () => fehler(anfrage.error);
  });
}

async function mitStore<T>(modus: IDBTransactionMode, arbeit: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await oeffne();
  try {
    return await new Promise<T>((ok, fehler) => {
      const tx = db.transaction(STORE, modus);
      const anfrage = arbeit(tx.objectStore(STORE));
      // Only on completion is the photo safely on the device; full storage often aborts only here.
      tx.oncomplete = () => ok(anfrage.result);
      tx.onabort = () => fehler(tx.error ?? anfrage.error ?? new DOMException('abgebrochen', 'AbortError'));
    });
  } finally {
    db.close();
  }
}

export const alleFotos = async () => (await mitStore<Foto[]>('readonly', (s) => s.getAll())).sort((a, b) => b.erstellt - a.erstellt);
/** The native app then updates its recovery copy (native/web/bruecke.ts). */
async function aendere<T>(arbeit: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const ergebnis = await mitStore('readwrite', arbeit);
  globalThis.window?.dispatchEvent(new Event('sh-fotos-neu'));
  return ergebnis;
}

export const speichereFoto = (foto: Foto) => aendere((s) => s.put(foto));
export const loescheFoto = (id: string) => aendere((s) => s.delete(id));
export const loescheAlleFotos = () => aendere((s) => s.clear());

/** Save a new photo; analytics only learns that one was added. */
export async function neuesFoto(foto: Foto): Promise<void> {
  await speichereFoto(foto);
  trackUmami('sprechhilfe-foto-neu');
}
