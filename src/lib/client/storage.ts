import { STORAGE_KEYS } from '../constants';
import { trackUmami } from '../umami-track';

export const reportStorageError = (e: unknown): void =>
  trackUmami('sprechhilfe-speicher-fehler', { grund: (e as { name?: string } | null)?.name === 'QuotaExceededError' ? 'quota' : 'unknown' });

export function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** `false` if the browser refuses to save (private mode, full). */
export function write(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (e) {
    reportStorageError(e);
    return false;
  }
}

export function remove(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    /* without storage there is nothing to remove */
  }
}

/**
 * Asks the browser not to delete the Sprechhilfe's data when space runs low.
 * Only if there is custom content: Firefox prompts the user for this on the computer.
 */
export function staysStored(): void {
  const storage = navigator.storage;
  if (!storage?.persist) return;
  storage
    .persisted()
    .then((already) => (already ? true : storage.persist()))
    .catch(() => undefined);
}

const INVENTORY = [STORAGE_KEYS.SENTENCES, STORAGE_KEYS.SENTENCE_IMAGES, STORAGE_KEYS.TILES, STORAGE_KEYS.ORDER];

/**
 * Reports when another tab has changed the data: the backlink of the word search often opens a second tab, and whoever then
 * saves with an old state overwrites its words. `storage` does not reach frozen tabs, therefore also when
 * becoming visible and via `pruefe()` immediately before every change.
 */
export function observeInventory(signal: AbortSignal, newLoad: () => void, keys: readonly string[] = INVENTORY): { check: () => void; adopt: () => void } {
  const raw = () => JSON.stringify(keys.map(read));
  let state = raw();
  const adopt = () => {
    state = raw();
  };
  const check = () => {
    if (raw() === state) return;
    adopt();
    newLoad();
  };
  window.addEventListener('storage', check, { signal });
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && check(), { signal });
  return { check, adopt };
}

export { STORAGE_KEYS };
