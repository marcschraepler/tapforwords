import { STORAGE_KEYS } from '../constants';
import { trackUmami } from '../umami-track';

export const meldeSpeicherfehler = (e: unknown): void =>
  trackUmami('sprechhilfe-speicher-fehler', { grund: (e as { name?: string } | null)?.name === 'QuotaExceededError' ? 'quota' : 'unknown' });

export function lies(schluessel: string): string | null {
  try {
    return localStorage.getItem(schluessel);
  } catch {
    return null;
  }
}

/** `false` if the browser refuses to save (private mode, full). */
export function schreibe(schluessel: string, wert: string): boolean {
  try {
    localStorage.setItem(schluessel, wert);
    return true;
  } catch (e) {
    meldeSpeicherfehler(e);
    return false;
  }
}

export function entferne(schluessel: string): void {
  try {
    localStorage.removeItem(schluessel);
  } catch {
    /* without storage there is nothing to remove */
  }
}

/**
 * Asks the browser not to delete the Sprechhilfe's data when space runs low.
 * Only if there is custom content: Firefox prompts the user for this on the computer.
 */
export function bleibtGespeichert(): void {
  const speicher = navigator.storage;
  if (!speicher?.persist) return;
  speicher
    .persisted()
    .then((schon) => (schon ? true : speicher.persist()))
    .catch(() => undefined);
}

const BESTAND = [STORAGE_KEYS.SPRECHHILFE_SAETZE, STORAGE_KEYS.SPRECHHILFE_SATZBILDER, STORAGE_KEYS.SPRECHHILFE_KACHELN, STORAGE_KEYS.SPRECHHILFE_ORDNUNG];

/**
 * Reports when another tab has changed the data: the backlink of the word search often opens a second tab, and whoever then
 * saves with an old state overwrites its words. `storage` does not reach frozen tabs, therefore also when
 * becoming visible and via `pruefe()` immediately before every change.
 */
export function beobachteBestand(signal: AbortSignal, neuLaden: () => void): { pruefe: () => void; uebernimm: () => void } {
  const roh = () => JSON.stringify(BESTAND.map(lies));
  let stand = roh();
  const uebernimm = () => {
    stand = roh();
  };
  const pruefe = () => {
    if (roh() === stand) return;
    uebernimm();
    neuLaden();
  };
  window.addEventListener('storage', pruefe, { signal });
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && pruefe(), { signal });
  return { pruefe, uebernimm };
}

export { STORAGE_KEYS };
