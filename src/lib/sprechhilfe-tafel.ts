/**
 * Die eine Tafel: Reihenfolge und Ausblendung der Kacheln stehen unter dem Schlüssel `tafel`
 * der Ordnung. `start` und `phrases` bleiben unverändert im Speicher liegen und werden nur
 * noch hier gelesen, wenn `tafel` fehlt. Ohne DOM, damit Tests es direkt prüfen.
 */
import { ALLE_AUSSAGEN_IDS, STANDARD_START_IDS } from './sprechhilfe-bibliothek';
import {
  initialeAussagen,
  migriereStartOrdnung,
  mischeOrdnung,
  ordneStart,
  PHRASES,
  START,
  STANDARD_PHRASES_IDS,
  TAFEL,
  unveraenderteAussagen,
  type Ordnung,
  type OrdnungEintrag,
} from './sprechhilfe-ordnung';

export { TAFEL };

/** Die zwölf Kacheln der Startseite vor der Tafel; nur die Migration und die Kachelzählung brauchen sie noch. */
export const ALTE_START_IDS: readonly string[] = STANDARD_START_IDS.slice(0, 12);

export const KACHELN_JE_SEITE = 6;

export const istEigeneKennung = (kennung: string): boolean => /^[sf]:/.test(kennung);

/** Alle mitgelieferten Kachelkennungen in der Reihenfolge des Rasters: erst die 18 der Tafel, dann die übrigen. */
export const MITGELIEFERTE_IDS: readonly string[] = [
  ...STANDARD_START_IDS,
  ...ALLE_AUSSAGEN_IDS.filter((id) => !STANDARD_START_IDS.includes(id)),
];

export interface TafelQuelle {
  ordnung: Ordnung;
  /** Kennungen der eigenen Sätze und Fotos, soweit schon bekannt (Fotos laden erst später). */
  eigene: readonly string[];
  /** Mitgelieferte Kacheln mit eigenem Wort oder Bild. */
  geaendert: readonly string[];
  /** Frühere Listenansicht: „Worte“ übernahm dann die Startseite. */
  listenansicht: boolean;
  feste?: readonly string[];
}

/** Ob es etwas zu übertragen gibt; ohne Ordnung und ohne Eigenes wird nichts geschrieben. */
export const brauchtTafel = (ordnung: Ordnung, eigene: readonly string[]): boolean =>
  ordnung[TAFEL] === undefined && (ordnung[START] !== undefined || ordnung[PHRASES] !== undefined || eigene.length > 0);

/**
 * Überträgt die alte Startseite und „Worte“ auf die Tafel: sichtbar ist, was auf Start oder in „Worte“ sichtbar war;
 * was in beiden fehlte, bleibt ausgeblendet. Läuft nur, wenn `tafel` fehlt, und liefert immer dasselbe.
 */
export function baueTafel(quelle: TafelQuelle): OrdnungEintrag {
  const { ordnung, listenansicht } = quelle;
  const feste = quelle.feste ?? MITGELIEFERTE_IDS;
  const start = migriereStartOrdnung(ordnung).ordnung[START];
  const gespeichert = ordnung[PHRASES]?.r;
  // Ein Foto, das noch nicht geladen ist, behält seinen Platz über die Kennung in der alten Ordnung.
  const eigene = [
    ...new Set([
      ...quelle.eigene,
      ...[...(start?.r ?? []), ...(start?.aus ?? []), ...(start?.ein ?? []), ...(gespeichert ?? [])].filter(istEigeneKennung),
    ]),
  ];

  const alteFeste = [...ALTE_START_IDS, ...feste.filter((k) => !ALTE_START_IDS.includes(k))];
  const { reihenfolge, aus: ausStart } = ordneStart(alteFeste, eigene, start, alteFeste.filter((k) => !ALTE_START_IDS.includes(k)));
  const sichtbarStart = reihenfolge.filter((k) => !ausStart.has(k));

  const geaendert = gespeichert === undefined || unveraenderteAussagen(gespeichert) ? quelle.geaendert : [];
  const worte = initialeAussagen(gespeichert, listenansicht, sichtbarStart, [
    ...eigene,
    ...geaendert,
    ...(start?.ein ?? []).filter((k) => gespeichert === undefined && !ausStart.has(k)),
  ]);

  const sichtbar = [...new Set([...sichtbarStart, ...worte])].filter((k) => istEigeneKennung(k) || feste.includes(k));
  const aus = STANDARD_START_IDS.filter((k) => !sichtbar.includes(k));
  const platz = [...reihenfolge, ...STANDARD_PHRASES_IDS].filter((k) => STANDARD_START_IDS.includes(k));
  const ein = sichtbar.filter((k) => !istEigeneKennung(k) && !STANDARD_START_IDS.includes(k));
  return { r: mischeOrdnung(sichtbar, platz), aus, ...(ein.length > 0 && { ein }) };
}

function teile<T>(liste: readonly T[], je: number): T[][] {
  const seiten: T[][] = [];
  for (let i = 0; i < liste.length; i += je) seiten.push(liste.slice(i, i + je));
  return seiten;
}

/**
 * Seitenaufteilung der sichtbaren Kennungen in Ordnungsreihenfolge: Seite 1 bleibt, wie gespeichert; danach alle
 * übrigen eigenen Kacheln, dann alle übrigen mitgelieferten. Hinzufügen verändert Seite 1 daher nie.
 */
export function bildeSeiten(sichtbar: readonly string[], istEigen: (kennung: string) => boolean, je = KACHELN_JE_SEITE): string[][] {
  const rest = sichtbar.slice(je);
  return [sichtbar.slice(0, je), ...teile(rest.filter(istEigen), je), ...teile(rest.filter((k) => !istEigen(k)), je)].filter((s) => s.length > 0);
}
