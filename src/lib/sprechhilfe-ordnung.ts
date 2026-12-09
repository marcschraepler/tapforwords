/**
 * Reihenfolge und Ausblendung der mitgelieferten Sätze je Satzseite, dazu die Schlüssel,
 * die „Zurücksetzen“ entfernt. Ohne DOM, damit Tests sie direkt prüfen können.
 * Raster.astro wiederholt `ordne()` knapp vor dem ersten Paint; der Test hält beide zusammen.
 */
import { STORAGE_KEYS } from './constants';

export interface OrdnungEintrag {
  r: string[];
  aus: string[];
}
export type Ordnung = Record<string, OrdnungEintrag>;

const MAX_JE_LISTE = 80;
const MAX_SEITEN = 20;

const kennungen = (wert: unknown): string[] =>
  Array.isArray(wert) ? [...new Set(wert.filter((x): x is string => typeof x === 'string' && x.length > 0 && x.length <= 60))].slice(0, MAX_JE_LISTE) : [];

export function pruefeOrdnung(daten: unknown): Ordnung {
  if (!daten || typeof daten !== 'object' || Array.isArray(daten)) return {};
  return Object.fromEntries(
    Object.entries(daten)
      .filter((paar): paar is [string, Record<string, unknown>] => Boolean(paar[1]) && typeof paar[1] === 'object' && !Array.isArray(paar[1]))
      .map(([seite, e]) => [seite, { r: kennungen(e.r), aus: kennungen(e.aus) }] as const)
      .filter(([, e]) => e.r.length > 0 || e.aus.length > 0)
      .slice(0, MAX_SEITEN),
  );
}

export function ladeOrdnung(roh: string | null): Ordnung {
  if (!roh) return {};
  try {
    return pruefeOrdnung(JSON.parse(roh));
  } catch {
    return {};
  }
}

export const kennungVon = (symbol: string | undefined, index: number): string => (symbol ? symbol.replace(/^bild:/, '') : `i${index}`);

/** Neue mitgelieferte Sätze stehen hinter ihrem Vorgänger, entfernte fallen weg. */
export function ordne(standard: readonly string[], eintrag?: OrdnungEintrag): { reihenfolge: string[]; aus: Set<string> } {
  const reihenfolge = [...new Set(eintrag?.r ?? [])].filter((k) => standard.includes(k));
  standard.forEach((kennung, i) => {
    if (reihenfolge.includes(kennung)) return;
    const vor = i > 0 ? reihenfolge.indexOf(standard[i - 1]) : -1;
    reihenfolge.splice(vor < 0 ? reihenfolge.length : vor + 1, 0, kennung);
  });
  return { reihenfolge, aus: new Set((eintrag?.aus ?? []).filter((k) => standard.includes(k))) };
}

export function verschiebe(reihenfolge: readonly string[], kennung: string, schritt: -1 | 1): string[] {
  const kopie = [...reihenfolge];
  const von = kopie.indexOf(kennung);
  const nach = von + schritt;
  if (von < 0 || nach < 0 || nach >= kopie.length) return kopie;
  [kopie[von], kopie[nach]] = [kopie[nach], kopie[von]];
  return kopie;
}

export function schalteAus(eintrag: OrdnungEintrag, kennung: string): OrdnungEintrag {
  const aus = eintrag.aus.includes(kennung) ? eintrag.aus.filter((k) => k !== kennung) : [...eintrag.aus, kennung];
  return { r: [...eintrag.r], aus };
}

/** Seitenschlüssel der Startseite: feste Kacheln (Name des Bilds), eigene Sätze und Fotos. */
export const START = 'start';

function kurz(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(36);
}
export const satzKennung = (satz: string): string => `s:${kurz(satz)}`;
export const fotoKennung = (id: string): string => `f:${kurz(id)}`;

/** Anders als `ordne()`: neue eigene Kacheln stehen immer am Ende, damit sie keine gewohnte verschieben. */
export function ordneStart(feste: readonly string[], eigene: readonly string[], eintrag?: OrdnungEintrag): { reihenfolge: string[]; aus: Set<string> } {
  const alle = [...feste, ...eigene];
  const reihenfolge = [...new Set(eintrag?.r ?? [])].filter((k) => alle.includes(k));
  feste.forEach((kennung, i) => {
    if (reihenfolge.includes(kennung)) return;
    const vor = i > 0 ? reihenfolge.indexOf(feste[i - 1]) : -1;
    reihenfolge.splice(vor < 0 ? reihenfolge.length : vor + 1, 0, kennung);
  });
  reihenfolge.push(...eigene.filter((k) => !reihenfolge.includes(k)));
  return { reihenfolge, aus: new Set((eintrag?.aus ?? []).filter((k) => alle.includes(k))) };
}

/** Gerade fehlende Kennungen (gelöscht mit Rückgängig, Foto noch nicht geladen) behalten ihren Platz. */
export function mischeOrdnung(neu: readonly string[], alt: readonly string[]): string[] {
  const ergebnis = [...neu];
  alt.forEach((kennung, i) => {
    if (ergebnis.includes(kennung)) return;
    const vor = alt.slice(0, i).reverse().find((k) => ergebnis.includes(k));
    ergebnis.splice(vor === undefined ? 0 : ergebnis.indexOf(vor) + 1, 0, kennung);
  });
  return ergebnis;
}

export const ZURUECK_EINSTELLUNGEN: readonly string[] = [
  STORAGE_KEYS.SPRECHHILFE_TEMPO,
  STORAGE_KEYS.SPRECHHILFE_STIMME,
  STORAGE_KEYS.SPRECHHILFE_STIMME_FR,
  STORAGE_KEYS.SPRECHHILFE_STIMME_IT,
  STORAGE_KEYS.SPRECHHILFE_STIMME_EN,
  STORAGE_KEYS.SPRECHHILFE_STIMME_SV,
  STORAGE_KEYS.SPRECHHILFE_STIMME_ES,
  STORAGE_KEYS.SPRECHHILFE_STIMME_PT,
  STORAGE_KEYS.SPRECHHILFE_STIMME_NL,
  STORAGE_KEYS.SPRECHHILFE_STIMME_PL,
  STORAGE_KEYS.SPRECHHILFE_GESCHLECHT,
  STORAGE_KEYS.SPRECHHILFE_ANSICHT,
];

/** Entwurf, Zeichnung und ein Satz auf dem Weg nach Start liegen im Sitzungsspeicher, die anderen im localStorage. */
export const ZURUECK_EIGENES: readonly string[] = [STORAGE_KEYS.SPRECHHILFE_SAETZE, STORAGE_KEYS.SPRECHHILFE_SATZBILDER, STORAGE_KEYS.SPRECHHILFE_KARTE, STORAGE_KEYS.SPRECHHILFE_VERLAUF, STORAGE_KEYS.SPRECHHILFE_ENTWURF, STORAGE_KEYS.SPRECHHILFE_ZEICHNUNG, STORAGE_KEYS.SPRECHHILFE_NEUER_SATZ];
