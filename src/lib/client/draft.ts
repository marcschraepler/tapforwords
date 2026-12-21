import { STORAGE_KEYS } from '../constants';

// sessionStorage: the bottom bar loads new pages; the draft expires on closing.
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
    /* private mode or full */
  }
}
