import { EIGENE_MAX_ANZAHL } from '../sprechhilfe-grenzen';
import { satzKennung } from '../sprechhilfe-ordnung';
import { haengeAnTafel } from './sprechhilfe-bestand';
import { bleibtGespeichert, lies, schreibe, STORAGE_KEYS } from './sprechhilfe-speicher';

export type NeuerSatz = 'gespeichert' | 'nicht-gespeichert' | 'schon-da' | 'voll';

/**
 * Legt einen neuen eigenen Satz an: in die Sammlung und ans Ende der Tafel. Gemeinsam für „Hinzufügen“ und
 * „Schreiben“, damit beide dieselben Schlüssel gleich beschreiben. `phrases` und `start` bleiben unberührt.
 */
export function speichereNeuenSatz(satz: string, vorhandene: readonly string[]): NeuerSatz {
  if (vorhandene.includes(satz)) return 'schon-da';
  if (vorhandene.length >= EIGENE_MAX_ANZAHL) return 'voll';
  const id = satzKennung(satz);
  const vorher = lies(STORAGE_KEYS.SPRECHHILFE_ORDNUNG);
  const ok =
    schreibe(STORAGE_KEYS.SPRECHHILFE_SAETZE, JSON.stringify([...vorhandene, satz])) &&
    haengeAnTafel(id, vorhandene.map(satzKennung));
  if (!ok) {
    schreibe(STORAGE_KEYS.SPRECHHILFE_SAETZE, JSON.stringify(vorhandene));
    if (vorher !== null) schreibe(STORAGE_KEYS.SPRECHHILFE_ORDNUNG, vorher);
    return 'nicht-gespeichert';
  }
  bleibtGespeichert();
  return 'gespeichert';
}
