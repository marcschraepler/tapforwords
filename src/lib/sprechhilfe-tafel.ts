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

/** Stelle des Umbruchs unter den sichtbaren Kacheln; ist er ausgeblendet, gilt die nächste sichtbare. */
function umbruchStelle(sichtbar: readonly string[], eintrag?: OrdnungEintrag): number {
  if (!eintrag?.fest || !eintrag.umbruch) return -1;
  const ab = eintrag.r.indexOf(eintrag.umbruch);
  if (ab < 0) return -1;
  const kennung = eintrag.r.slice(ab).find((k) => sichtbar.includes(k));
  return kennung === undefined ? -1 : sichtbar.indexOf(kennung);
}

/**
 * Seitenaufteilung der sichtbaren Kennungen in Ordnungsreihenfolge: Seite 1 bleibt, wie gespeichert; danach alle
 * übrigen eigenen Kacheln, dann alle übrigen mitgelieferten. Hinzufügen verändert Seite 1 daher nie.
 * Mit `fest` gilt die gespeicherte Reihenfolge auf allen Seiten.
 */
export function bildeSeiten(
  sichtbar: readonly string[],
  istEigen: (kennung: string) => boolean,
  je = KACHELN_JE_SEITE,
  eintrag?: OrdnungEintrag,
): string[][] {
  // Andere Dichten teilen dieselbe Reihenfolge nur anders auf.
  if (je !== KACHELN_JE_SEITE) return teile(folgeDerTafel(sichtbar, istEigen, eintrag), je);
  if (eintrag?.fest) {
    const i = umbruchStelle(sichtbar, eintrag);
    return i > 0 ? [...teile(sichtbar.slice(0, i), je), ...teile(sichtbar.slice(i), je)] : teile(sichtbar, je);
  }
  const rest = sichtbar.slice(je);
  return [sichtbar.slice(0, je), ...teile(rest.filter(istEigen), je), ...teile(rest.filter((k) => !istEigen(k)), je)].filter((s) => s.length > 0);
}

export const folgeDerTafel = (sichtbar: readonly string[], istEigen: (kennung: string) => boolean, eintrag?: OrdnungEintrag): string[] =>
  bildeSeiten(sichtbar, istEigen, KACHELN_JE_SEITE, eintrag).flat();

/** Sichtbare Kennungen allein aus dem Eintrag, für Seiten ohne Raster. */
export const sichtbareKennungen = (e: OrdnungEintrag): string[] =>
  e.r.filter((k) => !e.aus.includes(k) && (istEigeneKennung(k) || STANDARD_START_IDS.includes(k) || Boolean(e.ein?.includes(k))));

/** Macht aus der heutigen Anzeige feste Plätze, ohne dass sich etwas bewegt. */
export function friereEin(e: OrdnungEintrag, sichtbar: readonly string[], istEigen: (kennung: string) => boolean): OrdnungEintrag {
  if (e.fest) return e;
  const seiten = bildeSeiten(sichtbar, istEigen);
  const luecke = seiten.findIndex((s, i) => i < seiten.length - 1 && s.length < KACHELN_JE_SEITE);
  return { ...e, r: mischeOrdnung(seiten.flat(), e.r), fest: true, ...(luecke >= 0 && { umbruch: seiten[luecke + 1][0] }) };
}

export function tausche(e: OrdnungEintrag, a: string, b: string): OrdnungEintrag {
  const um = (k: string) => (k === a ? b : k === b ? a : k);
  return { ...e, r: e.r.map(um), ...(e.umbruch && { umbruch: um(e.umbruch) }) };
}

export function fuegeEin(e: OrdnungEintrag, kennung: string, sichtbar: readonly string[]): OrdnungEintrag {
  if (e.r.includes(kennung)) return e;
  const i = umbruchStelle(sichtbar, e);
  const r = [...e.r];
  if (i > 0 && i % KACHELN_JE_SEITE !== 0) r.splice(r.indexOf(e.umbruch!), 0, kennung);
  else r.push(kennung);
  return { ...e, r };
}

export function ersetzeIn(e: OrdnungEintrag, alt: string, neu: string): OrdnungEintrag {
  const um = (k: string) => (k === alt ? neu : k);
  return { ...e, r: e.r.map(um), aus: e.aus.map(um), ...(e.ein && { ein: e.ein.map(um) }), ...(e.umbruch && { umbruch: um(e.umbruch) }) };
}

export function entferneAus(e: OrdnungEintrag, weg: (kennung: string) => boolean): OrdnungEintrag {
  const ohne = (liste: readonly string[]) => liste.filter((k) => !weg(k));
  const { umbruch, ...rest } = e;
  const nach = umbruch === undefined ? undefined : e.r.slice(Math.max(0, e.r.indexOf(umbruch))).find((k) => !weg(k));
  return { ...rest, r: ohne(e.r), aus: ohne(e.aus), ...(e.ein && { ein: ohne(e.ein) }), ...(nach && { umbruch: nach }) };
}
