import { loadDrawing, photosOf, serialized, type Drawing } from '../drawing';
import { read, remove, write, STORAGE_KEYS } from './storage';

/**
 * Draft of the drawing surface. Strokes stay in localStorage, so that they are saved at once and even while the page is
 * being closed. Photos they belong to lie beside them in a database of their own and are only referenced: a photo never
 * changes under its identifier, so strokes cannot end up on the wrong one. Whatever is no longer referenced is deleted.
 *
 * No photo leaves the device, and none goes into a backup or into the recovery copy of the native app.
 */
interface StoredPhoto {
  id: string;
  bild: Blob;
}

const DB_NAME = 'tap-for-words-drawing';
const STORE = 'photos';

/** Photos of this session. In memory, because Firefox and Safari cannot read a blob once its entry is deleted. */
const held = new Map<string, Blob>();
const stored = new Set<string>();
/** The draft while storage does not hold it (yet): it survives a change of page, not a restart. */
let unsaved: string | null = null;
/** Counts deletions, so that a save still under way does not bring anything back. */
let deletions = 0;
let chain: Promise<unknown> = Promise.resolve();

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
      // Full storage often aborts only on completion.
      tx.oncomplete = () => ok(request.result);
      tx.onabort = () => error(tx.error ?? request.error ?? new DOMException('aborted', 'AbortError'));
    });
  } finally {
    db.close();
  }
}

/** Brings the database to exactly these photos, in one step. Another tab may have removed one in the meantime. */
const keepOnly = (ids: string[]) =>
  withStore('readwrite', (s) => {
    const keys = s.getAllKeys();
    keys.onsuccess = () => {
      const there = keys.result.map(String);
      try {
        for (const id of ids) if (!there.includes(id) && held.has(id)) s.put({ id, bild: held.get(id)! } satisfies StoredPhoto);
      } catch {
        // Safari's private mode refuses files right here, outside of any promise.
        s.transaction.abort();
        return;
      }
      for (const id of there) if (!ids.includes(id)) s.delete(id);
    };
    return keys;
  });

export const readDraft = (): Drawing | null => loadDrawing(unsaved ?? read(STORAGE_KEYS.DRAWING));
export const hasUnsavedDraft = (): boolean => unsaved !== null;
export const holdPhoto = (id: string, image: Blob): void => void held.set(id, image);
export const heldPhoto = (id: string): Blob | undefined => held.get(id);

/** Fetches the photos of a draft; returns those that no longer exist. Throws if the database cannot be read. */
export async function fetchPhotos(ids: string[]): Promise<Set<string>> {
  if (ids.some((id) => !held.has(id))) {
    const before = deletions;
    const all = await withStore<StoredPhoto[]>('readonly', (s) => s.getAll());
    for (const { id, bild } of all) {
      if (!ids.includes(id) || held.has(id)) continue;
      const copy = new Blob([await bild.arrayBuffer()], { type: bild.type });
      if (before !== deletions) break;
      held.set(id, copy);
      stored.add(id);
    }
  }
  return new Set(ids.filter((id) => !held.has(id)));
}

/** `null` removes the draft. `false` if a photo of it could not be saved; the draft then lasts until the app is closed. */
export async function saveDraft(z: Drawing | null): Promise<boolean> {
  const ids = z ? photosOf(z) : [];
  const text = z ? serialized(z) : '';
  for (const id of held.keys()) if (!ids.includes(id)) held.delete(id);
  // Strokes only refer to a photo that is safely stored; until then the previous draft stays untouched.
  const ready = ids.every((id) => stored.has(id));
  if (!z) remove(STORAGE_KEYS.DRAWING);
  const written = z !== null && ready && write(STORAGE_KEYS.DRAWING, text);
  unsaved = written || ids.length === 0 ? null : text;
  // Drawing without photos never touches the database.
  if (ids.length === 0 && stored.size === 0) return true;

  const before = deletions;
  const run = chain.then(async () => {
    if (before !== deletions) return true;
    await keepOnly(ids);
    if (before !== deletions) return true;
    stored.clear();
    ids.forEach((id) => stored.add(id));
    // A newer state saves itself.
    if (unsaved === text && write(STORAGE_KEYS.DRAWING, text)) unsaved = null;
    return unsaved !== text;
  });
  chain = run.catch(() => undefined);
  return run.catch(() => ids.length === 0);
}

let tidied = false;
/** Once per session: a photo can be left over if the app was closed at the very moment of saving. */
export function removeLeftovers(z: Drawing | null): void {
  if (tidied || typeof indexedDB === 'undefined') return;
  tidied = true;
  chain = chain.then(() => keepOnly(z ? photosOf(z) : [])).catch(() => undefined);
}

/** Drops what this page still remembers, for example after another tab deleted everything. */
export function forgetDraft(): void {
  deletions++;
  unsaved = null;
  held.clear();
  stored.clear();
}

/** “Eigene Daten löschen”. The strokes are removed together with the other entries (`BACK_OWN`). */
export async function deleteDraftPhotos(): Promise<void> {
  forgetDraft();
  // After a save already under way, so that nothing is written behind the deletion.
  const run = chain.then(() => withStore('readwrite', (s) => s.clear()));
  chain = run.catch(() => undefined);
  await run;
}
