import { EIGENE_MAX_ANZAHL } from '../sprechhilfe-grenzen';
import { ladeOrdnung, mischeOrdnung, PHRASES, satzKennung, START } from '../sprechhilfe-ordnung';
import { bleibtGespeichert, lies, schreibe, STORAGE_KEYS } from './sprechhilfe-speicher';

export type NeuerSatz = 'gespeichert' | 'nicht-gespeichert' | 'schon-da' | 'voll';

/**
 * Legt einen neuen eigenen Satz an, wie das Schnellhinzufügen auf Start: in die Sammlung, auf Start ausgeblendet,
 * in „Sätze“ ganz oben, damit man das Gespeicherte sofort sieht. Gemeinsam für das Schnellhinzufügen und gefundene Wörter, damit beide dieselben Schlüssel gleich beschreiben.
 * `aussagenVorher` liefert die Aussagen von „Sätze“ vor dem neuen Satz (hängt vom DOM der Seite ab), `raster` die Kennungen der Startkacheln.
 */
export function speichereNeuenSatz(
  satz: string,
  vorhandene: readonly string[],
  aussagenVorher: (gespeichert?: string[]) => string[],
  raster?: () => string[],
): NeuerSatz {
  if (vorhandene.includes(satz)) return 'schon-da';
  if (vorhandene.length >= EIGENE_MAX_ANZAHL) return 'voll';
  const id = satzKennung(satz);
  const alles = ladeOrdnung(lies(STORAGE_KEYS.SPRECHHILFE_ORDNUNG));
  const start = alles[START] ?? { r: [], aus: [] };
  alles[START] = {
    r: raster ? mischeOrdnung(raster(), start.r) : start.r,
    aus: [...start.aus.filter((k) => k !== id), id],
    ...(start.ein && { ein: start.ein }),
  };
  alles[PHRASES] = { r: [...new Set([id, ...aussagenVorher(alles[PHRASES]?.r)])], aus: [] };
  const ok =
    schreibe(STORAGE_KEYS.SPRECHHILFE_SAETZE, JSON.stringify([...vorhandene, satz])) &&
    schreibe(STORAGE_KEYS.SPRECHHILFE_ORDNUNG, JSON.stringify(alles));
  if (!ok) {
    schreibe(STORAGE_KEYS.SPRECHHILFE_SAETZE, JSON.stringify(vorhandene));
    return 'nicht-gespeichert';
  }
  bleibtGespeichert();
  return 'gespeichert';
}
