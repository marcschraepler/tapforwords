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

/** Die eine Folge der sichtbaren Kacheln, fortlaufend auf Seiten verteilt; die Herkunft spielt keine Rolle. */
export const bildeSeiten = (sichtbar: readonly string[], je = KACHELN_JE_SEITE): string[][] => teile(sichtbar, je);

/**
 * Migration der Anordnungen ohne `fest`: Bis 1.4 standen ab Seite 2 erst die eigenen, dann die mitgelieferten Kacheln.
 * Diese gezeigte Folge wird zur gespeicherten, damit keine Kachel ihren Platz in der Reihe verliert.
 * `vollstaendig`: `eigene` enthält auch alle Fotos; sonst gelten die Fotos, die der Eintrag kennt.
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
