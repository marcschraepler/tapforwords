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

export { STORAGE_KEYS };
