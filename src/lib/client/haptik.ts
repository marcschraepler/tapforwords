import { STORAGE_KEYS } from '../constants';

export type HaptikMuster = 'leicht' | 'mittel' | 'erfolg' | 'warnung';

const MUSTER: Record<HaptikMuster, number | number[]> = {
  leicht: 10,
  mittel: 18,
  erfolg: [12, 40, 18],
  warnung: [25, 50, 25],
};

/**
 * Leise Zusatzrückmeldung ohne eigenen Schalter: Sie greift nur, wo der Browser
 * `navigator.vibrate` anbietet und das System kurze Vibrationen zulässt (Android mit
 * aktivem Berührungsfeedback). iOS Safari und Firefox bieten keine Vibration an.
 * Ein früher gespeichertes „aus“ bleibt gültig.
 */
export function haptikAktiv(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false;
  try {
    return localStorage.getItem(STORAGE_KEYS.SPRECHHILFE_HAPTIK) !== 'aus';
  } catch {
    return true;
  }
}

export function haptik(art: HaptikMuster = 'leicht'): void {
  if (!haptikAktiv()) return;
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') navigator.vibrate(MUSTER[art]);
  } catch {
    /* WebView blockiert vibrate */
  }
}
