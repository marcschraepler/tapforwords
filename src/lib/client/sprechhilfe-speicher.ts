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

/** `false`, wenn der Browser das Speichern verweigert (privater Modus, voll). */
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
    /* ohne Speicher gibt es nichts zu entfernen */
  }
}

/**
 * Bittet den Browser, die Daten der Sprechhilfe nicht bei Platzmangel zu löschen.
 * Nur, wenn es eigene Inhalte gibt: Firefox fragt dafür am Computer nach.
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
 * Meldet, wenn ein anderer Tab den Bestand geändert hat: Der Rücklink der Wortsuche öffnet oft einen zweiten Tab, und wer dann
 * mit einem alten Stand speichert, überschreibt dessen Wörter. `storage` erreicht eingefrorene Tabs nicht, deshalb auch beim
 * Sichtbarwerden und über `pruefe()` unmittelbar vor jeder Änderung.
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
