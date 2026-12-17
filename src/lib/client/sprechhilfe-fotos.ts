import { trackUmami } from '../umami-track';

/**
 * Meine Fotos: auswählen, verkleinern, auf dem Gerät speichern (IndexedDB), zeigen.
 * Kein Foto verlässt das Gerät; es gibt keinen Link und keinen Upload.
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
    if (typeof indexedDB === 'undefined') return fehler(new Error('kein IndexedDB'));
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
      // Erst mit dem Abschluss liegt das Foto sicher auf dem Gerät; voller Speicher bricht oft erst hier ab.
      tx.oncomplete = () => ok(anfrage.result);
      tx.onabort = () => fehler(tx.error ?? anfrage.error ?? new DOMException('abgebrochen', 'AbortError'));
    });
  } finally {
    db.close();
  }
}

export const alleFotos = async () => (await mitStore<Foto[]>('readonly', (s) => s.getAll())).sort((a, b) => b.erstellt - a.erstellt);
/** Die native App führt danach ihre Wiederherstellungskopie nach (native/web/bruecke.ts). */
async function aendere<T>(arbeit: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const ergebnis = await mitStore('readwrite', arbeit);
  globalThis.window?.dispatchEvent(new Event('sh-fotos-neu'));
  return ergebnis;
}

export const speichereFoto = (foto: Foto) => aendere((s) => s.put(foto));
export const loescheFoto = (id: string) => aendere((s) => s.delete(id));
export const loescheAlleFotos = () => aendere((s) => s.clear());

/** Neues Foto speichern; an die Statistik geht nur, dass eines dazukam. */
export async function neuesFoto(foto: Foto): Promise<void> {
  await speichereFoto(foto);
  trackUmami('sprechhilfe-foto-neu');
}
