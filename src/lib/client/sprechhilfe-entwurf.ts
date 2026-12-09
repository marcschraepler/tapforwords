import { STORAGE_KEYS } from '../constants';

// sessionStorage: die untere Leiste lädt neue Seiten; mit dem Schließen verfällt der Entwurf.
export function holeEntwurf(): string | null {
  try {
    return sessionStorage.getItem(STORAGE_KEYS.SPRECHHILFE_ENTWURF);
  } catch {
    return null;
  }
}

export function merkeEntwurf(wert: string): void {
  try {
    sessionStorage.setItem(STORAGE_KEYS.SPRECHHILFE_ENTWURF, wert);
  } catch {
    /* privater Modus oder voll */
  }
}
