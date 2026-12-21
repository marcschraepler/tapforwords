/**
 * The one board: order and hiding of the tiles are stored under the key `tafel`
 * of the ordering. `start` and `phrases` remain unchanged in storage and are only
 * still read here when `tafel` is missing. No DOM, so tests can check it directly.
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

/** The twelve tiles of the start page before the board; only the migration and the tile count still need them. */
export const ALTE_START_IDS: readonly string[] = STANDARD_START_IDS.slice(0, 12);

export const KACHELN_JE_SEITE = 6;

export const istEigeneKennung = (kennung: string): boolean => /^[sf]:/.test(kennung);

/** All bundled tile IDs in grid order: first the 18 of the board, then the rest. */
export const MITGELIEFERTE_IDS: readonly string[] = [
  ...STANDARD_START_IDS,
  ...ALLE_AUSSAGEN_IDS.filter((id) => !STANDARD_START_IDS.includes(id)),
];

export interface TafelQuelle {
  ordnung: Ordnung;
  /** IDs of own sentences and photos, as far as already known (photos load later). */
  eigene: readonly string[];
  /** Bundled tiles with own word or image. */
  geaendert: readonly string[];
  /** Former list view: „Worte“ then took over the start page. */
  listenansicht: boolean;
  feste?: readonly string[];
}

/** Whether there is anything to transfer; without an ordering and without own content nothing is written. */
export const brauchtTafel = (ordnung: Ordnung, eigene: readonly string[]): boolean =>
  ordnung[TAFEL] === undefined && (ordnung[START] !== undefined || ordnung[PHRASES] !== undefined || eigene.length > 0);

/**
 * Transfers the old start page and „Worte“ to the board: visible is what was visible on Start or in „Worte“;
 * what was missing in both stays hidden. Runs only when `tafel` is missing and always returns the same.
 */
export function baueTafel(quelle: TafelQuelle): OrdnungEintrag {
  const { ordnung, listenansicht } = quelle;
  const feste = quelle.feste ?? MITGELIEFERTE_IDS;
  const start = migriereStartOrdnung(ordnung).ordnung[START];
  const gespeichert = ordnung[PHRASES]?.r;
  // A photo not yet loaded keeps its place via the ID in the old ordering.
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

/** The one sequence of visible tiles, distributed continuously over pages; the origin does not matter. */
export const bildeSeiten = (sichtbar: readonly string[], je = KACHELN_JE_SEITE): string[][] => teile(sichtbar, je);

/**
 * Migration of arrangements without `fest`: up to 1.4, from page 2 on the own tiles came first, then the bundled ones.
 * This displayed sequence becomes the stored one so that no tile loses its place in the row.
 * `vollstaendig`: `eigene` also contains all photos; otherwise the photos known to the entry apply.
 */
export function vereinheitliche(e: OrdnungEintrag, eigene: readonly string[], vollstaendig = false): OrdnungEintrag {
  if (e.fest) return e;
  const bekannt = [...new Set([...eigene, ...(vollstaendig ? [] : e.r.filter((k) => k.startsWith('f:')))])];
  const standardAus = MITGELIEFERTE_IDS.filter((k) => !STANDARD_START_IDS.includes(k));
  const { reihenfolge, aus } = ordneStart(MITGELIEFERTE_IDS, bekannt, e, standardAus);
  const sichtbar = reihenfolge.filter((k) => !aus.has(k));
  const rest = sichtbar.slice(KACHELN_JE_SEITE);
  const folge = [...sichtbar.slice(0, KACHELN_JE_SEITE), ...rest.filter(istEigeneKennung), ...rest.filter((k) => !istEigeneKennung(k))];
  return { ...e, r: mischeOrdnung(folge, e.r), fest: true };
}

export function tausche(e: OrdnungEintrag, a: string, b: string): OrdnungEintrag {
  return { ...e, r: e.r.map((k) => (k === a ? b : k === b ? a : k)) };
}

export const fuegeEin = (e: OrdnungEintrag, kennung: string): OrdnungEintrag => (e.r.includes(kennung) ? e : { ...e, r: [...e.r, kennung] });

export function ersetzeIn(e: OrdnungEintrag, alt: string, neu: string): OrdnungEintrag {
  const um = (k: string) => (k === alt ? neu : k);
  return { ...e, r: e.r.map(um), aus: e.aus.map(um), ...(e.ein && { ein: e.ein.map(um) }) };
}

export function entferneAus(e: OrdnungEintrag, weg: (kennung: string) => boolean): OrdnungEintrag {
  const ohne = (liste: readonly string[]) => liste.filter((k) => !weg(k));
  return { ...e, r: ohne(e.r), aus: ohne(e.aus), ...(e.ein && { ein: ohne(e.ein) }) };
}
