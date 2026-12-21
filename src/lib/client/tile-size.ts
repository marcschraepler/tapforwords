import { pruefeGroesse, type Kachelgroesse } from '../tile-size';
import { entferne, lies, schreibe, STORAGE_KEYS } from './storage';

export const leseGroesse = (): Kachelgroesse => pruefeGroesse(lies(STORAGE_KEYS.SPRECHHILFE_KACHELGROESSE));

/** `false` if the browser refuses to store. */
export function speichereGroesse(wahl: Kachelgroesse): boolean {
  if (wahl === 'standard') entferne(STORAGE_KEYS.SPRECHHILFE_KACHELGROESSE);
  else schreibe(STORAGE_KEYS.SPRECHHILFE_KACHELGROESSE, wahl);
  return leseGroesse() === wahl;
}
