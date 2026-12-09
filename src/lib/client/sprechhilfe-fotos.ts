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
      const anfrage = arbeit(db.transaction(STORE, modus).objectStore(STORE));
      anfrage.onsuccess = () => ok(anfrage.result);
      anfrage.onerror = () => fehler(anfrage.error);
    });
  } finally {
    db.close();
  }
}

export const alleFotos = async () => (await mitStore<Foto[]>('readonly', (s) => s.getAll())).sort((a, b) => b.erstellt - a.erstellt);
export const speichereFoto = (foto: Foto) => mitStore('readwrite', (s) => s.put(foto));
export const loescheFoto = (id: string) => mitStore('readwrite', (s) => s.delete(id));
export const loescheAlleFotos = () => mitStore('readwrite', (s) => s.clear());

/** Neues Foto speichern; an die Statistik geht nur die Anzahl. */
export async function neuesFoto(foto: Foto, bestand: readonly Foto[]): Promise<void> {
  await speichereFoto(foto);
  trackUmami('sprechhilfe-foto-neu', { anzahl: bestand.length + 1 });
}
