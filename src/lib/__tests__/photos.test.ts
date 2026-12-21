import { afterEach, describe, expect, it, vi } from 'vitest';
import { savePhoto, type Photo } from '../client/photos';

function fakeIndexedDB() {
  const tx: { oncomplete?: () => void; onabort?: () => void; error: unknown; objectStore: () => unknown } = { error: null, objectStore: () => ({ put: () => ({ result: 'ok', error: null }) }) };
  const db = { transaction: () => tx, close: vi.fn() };
  vi.stubGlobal('indexedDB', {
    open: () => {
      const request: { result: unknown; onsuccess?: () => void } = { result: db };
      queueMicrotask(() => request.onsuccess?.());
      return request;
    },
  });
  return { tx, db };
}
const photo = { id: 'f1', bild: new Blob(), text: '', erstellt: 1 } as Photo;
const wait = () => new Promise((r) => setTimeout(r, 0));

afterEach(() => vi.unstubAllGlobals());

describe('Sprechhilfe: Foto speichern', () => {
  it('counts as saved only once the transaction completes', async () => {
    const { tx, db } = fakeIndexedDB();
    const done = vi.fn();
    const run = savePhoto(photo).then(done);
    await wait();
    expect(done).not.toHaveBeenCalled();
    tx.oncomplete!();
    await run;
    expect(db.close).toHaveBeenCalled();
  });

  it('reports the abort on completion, e.g. with full storage', async () => {
    const { tx, db } = fakeIndexedDB();
    const run = savePhoto(photo);
    await wait();
    tx.error = new DOMException('voll', 'QuotaExceededError');
    tx.onabort!();
    await expect(run).rejects.toThrow('voll');
    expect(db.close).toHaveBeenCalled();
  });
});
