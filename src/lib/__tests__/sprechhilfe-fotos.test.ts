import { afterEach, describe, expect, it, vi } from 'vitest';
import { speichereFoto, type Foto } from '../client/sprechhilfe-fotos';

function fakeIndexedDB() {
  const tx: { oncomplete?: () => void; onabort?: () => void; error: unknown; objectStore: () => unknown } = { error: null, objectStore: () => ({ put: () => ({ result: 'ok', error: null }) }) };
  const db = { transaction: () => tx, close: vi.fn() };
  vi.stubGlobal('indexedDB', {
    open: () => {
      const anfrage: { result: unknown; onsuccess?: () => void } = { result: db };
      queueMicrotask(() => anfrage.onsuccess?.());
      return anfrage;
    },
  });
  return { tx, db };
}
const foto = { id: 'f1', bild: new Blob(), text: '', erstellt: 1 } as Foto;
const warte = () => new Promise((r) => setTimeout(r, 0));

afterEach(() => vi.unstubAllGlobals());

describe('Sprechhilfe: Foto speichern', () => {
  it('gilt erst mit dem Abschluss der Transaktion als gespeichert', async () => {
    const { tx, db } = fakeIndexedDB();
    const fertig = vi.fn();
    const lauf = speichereFoto(foto).then(fertig);
    await warte();
    expect(fertig).not.toHaveBeenCalled();
    tx.oncomplete!();
    await lauf;
    expect(db.close).toHaveBeenCalled();
  });

  it('meldet den Abbruch beim Abschluss, etwa bei vollem Speicher', async () => {
    const { tx, db } = fakeIndexedDB();
    const lauf = speichereFoto(foto);
    await warte();
    tx.error = new DOMException('voll', 'QuotaExceededError');
    tx.onabort!();
    await expect(lauf).rejects.toThrow('voll');
    expect(db.close).toHaveBeenCalled();
  });
});
