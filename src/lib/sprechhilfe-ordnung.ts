/**
 * Order and hiding of the built-in sentences per sentence page, plus the keys
 * that „Zurücksetzen“ removes. Without DOM so that tests can check them directly.
 * Raster.astro repeats `ordne()` just before the first paint; the test keeps the two in step.
 */
import { STORAGE_KEYS } from './constants';

export interface OrdnungEintrag {
  r: string[];
  aus: string[];
  /** Built-in tiles hidden by default that were explicitly activated. */
  ein?: string[];
  /** `r` is the one sequence of all pages. If it is missing, the board dates from before `vereinheitliche()`. */
  fest?: true;
}
export type Ordnung = Record<string, OrdnungEintrag>;

const MAX_JE_LISTE = 160;
const MAX_SEITEN = 20;

export const PHRASES = 'phrases';
/** The one order of the board; it is kept even when empty, otherwise the transfer from `start` and `phrases` would run again. */
export const TAFEL = 'tafel';
const VORHERIGE_STANDARD_PHRASES_IDS = [
  'langsamer', 'ja-oder-nein', 'nicht-das', 'entscheiden',
  'mitreden', 'erzaehlen', 'mit-mir-reden', 'familie-anrufen',
] as const;
export const STANDARD_PHRASES_IDS = [
  'langsamer', 'ja-oder-nein', 'nicht-das', 'entscheiden', 'mitreden', 'mit-mir-reden',
] as const;

export function unveraenderteAussagen(ids: readonly string[]): boolean {
  return ids.length === VORHERIGE_STANDARD_PHRASES_IDS.length &&
    VORHERIGE_STANDARD_PHRASES_IDS.every((id, index) => ids[index] === id);
}

/** A stored empty selection counts as already set up. */
export function initialeAussagen(
  gespeichert: readonly string[] | undefined,
  listenansicht: boolean,
  home: readonly string[],
  persoenlich: readonly string[],
): string[] {
  const grundlage = gespeichert !== undefined && !unveraenderteAussagen(gespeichert)
    ? gespeichert : listenansicht ? home : STANDARD_PHRASES_IDS;
  return [...new Set([...grundlage, ...persoenlich])];
}

/** Old folder and tool identifiers on Start that are dropped in the new architecture. */
export const ALTE_START_ORDNER: readonly string[] = [
  'gespraech',
  'zuhause',
  'station',
  'arzt',
  'amt',
  'einkauf',
  'unterwegs',
  'thema',
  'wie-sehr',
];

/** Direct statements formerly visible on Start by default that can now be chosen optionally from the library. */
const VORMALS_STANDARD_AUF_START: readonly string[] = ['langsamer', 'aufschreiben', 'nicht-das'];

/** Mapping of old per-situation symbol identifiers to the unique library IDs. */
const SITUATIONS_ID_MIGRATION: Record<string, Record<string, string>> = {
  zuhause: { danke: 'danke-familie' },
  arzt: { langsamer: 'arzt-langsamer', aufschreiben: 'arzt-aufschreiben', rezept: 'rezept-neu' },
  amt: { zeit: 'amt-zeit' },
  einkauf: { rezept: 'rezept-haben', danke: 'danke-geduld' },
  unterwegs: { toilette: 'wo-toilette', zuhause: 'nach-hause', danke: 'danke-geduld' },
};

const kennungen = (wert: unknown): string[] =>
  Array.isArray(wert) ? [...new Set(wert.filter((x): x is string => typeof x === 'string' && x.length > 0 && x.length <= 60))].slice(0, MAX_JE_LISTE) : [];

export function pruefeOrdnung(daten: unknown): Ordnung {
  if (!daten || typeof daten !== 'object' || Array.isArray(daten)) return {};
  return Object.fromEntries(
    Object.entries(daten)
      .filter((paar): paar is [string, Record<string, unknown>] => Boolean(paar[1]) && typeof paar[1] === 'object' && !Array.isArray(paar[1]))
      .map(([seite, e]) => {
        const ein = kennungen(e.ein);
        const r = kennungen(e.r);
        return [seite, { r, aus: kennungen(e.aus), ...(ein.length > 0 && { ein }), ...(seite === TAFEL && e.fest === true && { fest: true as const }) }] as const;
      })
      .filter(([seite, e]) => seite === PHRASES || seite === TAFEL || e.r.length > 0 || e.aus.length > 0 || (e.ein?.length ?? 0) > 0)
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

/** New built-in sentences go after their predecessor, removed ones drop out. */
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
  return { ...eintrag, r: [...eintrag.r], aus };
}

/** Page keys of the start page: fixed tiles (name of the picture), own sentences and photos. */
export const START = 'start';

function kurz(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(36);
}
export const satzKennung = (satz: string): string => `s:${kurz(satz)}`;
export const fotoKennung = (id: string): string => `f:${kurz(id)}`;

/** Unlike `ordne()`: new own tiles and optional statements always go to the end, so they do not move a familiar one. */
export function ordneStart(
  feste: readonly string[],
  eigene: readonly string[],
  eintrag?: OrdnungEintrag,
  standardAus: readonly string[] = [],
): { reihenfolge: string[]; aus: Set<string> } {
  const alle = [...feste, ...eigene];
  const standardAusSet = new Set(standardAus);
  const einSet = new Set(eintrag?.ein ?? []);
  const reihenfolge = [...new Set(eintrag?.r ?? [])].filter((k) => alle.includes(k));
  const regulaerFeste = feste.filter((k) => !standardAusSet.has(k));
  regulaerFeste.forEach((kennung, i) => {
    if (reihenfolge.includes(kennung)) return;
    const vor = i > 0 ? reihenfolge.indexOf(regulaerFeste[i - 1]) : -1;
    reihenfolge.splice(vor < 0 ? reihenfolge.length : vor + 1, 0, kennung);
  });
  reihenfolge.push(...eigene.filter((k) => !reihenfolge.includes(k)));
  reihenfolge.push(...feste.filter((k) => standardAusSet.has(k) && !reihenfolge.includes(k)));
  const aus = new Set((eintrag?.aus ?? []).filter((k) => alle.includes(k)));
  for (const k of standardAus) {
    if (alle.includes(k) && !einSet.has(k)) aus.add(k);
  }
  return { reihenfolge, aus };
}

/**
 * Idempotent migration of older start page and situation orders:
 * - Unchanged default (no start entry): takes over the new 2×6 default layout directly.
 * - Personal order with old folders/tools (e.g. „gespraech“, „zuhause“, „thema“, „wie-sehr“):
 *   removes the folder/tool tiles without showing large numbers of new tiles, keeps all direct
 *   statements, own sentences and photos in their relative order and keeps previously visible v2 statements
 *   („langsamer“, „aufschreiben“, „nicht-das“) visible via `ein`.
 * - Situation orders: migrates old colliding symbol IDs to the new unique library IDs.
 */
export function migriereStartOrdnung(
  ordnung: Ordnung,
  kacheln?: Record<string, unknown>,
): { ordnung: Ordnung; geaendert: boolean; kachelnGeaendert: boolean } {
  let kachelnGeaendert = false;
  if (kacheln) {
    for (const alt of ALTE_START_ORDNER) {
      if (Object.hasOwn(kacheln, alt)) {
        delete kacheln[alt];
        kachelnGeaendert = true;
      }
    }
  }

  let geaendert = false;
  const neuOrdnung: Ordnung = { ...ordnung };

  // 1. Migrate situation orders to unique library IDs (only if they contain no new target IDs yet)
  for (const [seite, karte] of Object.entries(SITUATIONS_ID_MIGRATION)) {
    const eintrag = neuOrdnung[seite];
    if (!eintrag) continue;
    const zielWerte = new Set(Object.values(karte));
    const schonMigriert = [...eintrag.r, ...eintrag.aus, ...(eintrag.ein ?? [])].some((k) => zielWerte.has(k));
    if (schonMigriert) continue;
    const mappeListe = (liste: readonly string[]) => {
      let geaendertListe = false;
      const neu: string[] = [];
      for (const k of liste) {
        const ziel = karte[k] ?? k;
        if (ziel !== k) geaendertListe = true;
        if (!neu.includes(ziel)) neu.push(ziel);
      }
      return { neu, geaendertListe };
    };
    const rRes = mappeListe(eintrag.r);
    const ausRes = mappeListe(eintrag.aus);
    const einRes = eintrag.ein ? mappeListe(eintrag.ein) : undefined;
    if (rRes.geaendertListe || ausRes.geaendertListe || einRes?.geaendertListe) {
      neuOrdnung[seite] = {
        r: rRes.neu,
        aus: ausRes.neu,
        ...(einRes && einRes.neu.length > 0 && { ein: einRes.neu }),
      };
      geaendert = true;
    }
  }

  // 2. Migrate the start order
  const start = neuOrdnung[START];
  if (!start) return { ordnung: neuOrdnung, geaendert, kachelnGeaendert };

  const ordnerSet = new Set(ALTE_START_ORDNER);
  const hatAlteOrdner =
    start.r.some((k) => ordnerSet.has(k)) ||
    start.aus.some((k) => ordnerSet.has(k)) ||
    (start.ein?.some((k) => ordnerSet.has(k)) ?? false);

  if (!hatAlteOrdner) return { ordnung: neuOrdnung, geaendert, kachelnGeaendert };

  const r = start.r.filter((k) => !ordnerSet.has(k));
  const aus = start.aus.filter((k) => !ordnerSet.has(k));
  const ein = (start.ein ?? []).filter((k) => !ordnerSet.has(k));

  for (const k of VORMALS_STANDARD_AUF_START) {
    if (r.includes(k) && !aus.includes(k) && !ein.includes(k)) {
      ein.push(k);
    }
  }

  const neuStart: OrdnungEintrag = { r, aus, ...(ein.length > 0 && { ein }) };
  if (neuStart.r.length > 0 || neuStart.aus.length > 0 || (neuStart.ein?.length ?? 0) > 0) neuOrdnung[START] = neuStart;
  else delete neuOrdnung[START];
  return { ordnung: neuOrdnung, geaendert: true, kachelnGeaendert };
}

/** Identifiers missing right now (deleted with undo, photo not loaded yet) keep their place. */
export function mischeOrdnung(neu: readonly string[], alt: readonly string[]): string[] {
  const ergebnis = [...neu];
  alt.forEach((kennung, i) => {
    if (ergebnis.includes(kennung)) return;
    const vor = alt.slice(0, i).reverse().find((k) => ergebnis.includes(k));
    ergebnis.splice(vor === undefined ? 0 : ergebnis.indexOf(vor) + 1, 0, kennung);
  });
  return ergebnis;
}

/** The file applies only to tiles it knows; whatever only this device has stays as set. */
export function fuehreStartZusammen(lokal: OrdnungEintrag, datei: OrdnungEintrag): OrdnungEintrag {
  const bekannt = new Set([...datei.r, ...datei.aus, ...(datei.ein ?? [])]);
  const nurLokal = (liste: readonly string[] = []) => liste.filter((k) => !bekannt.has(k));
  const ein = [...new Set([...(datei.ein ?? []), ...nurLokal(lokal.ein)])];
  return {
    r: [...new Set([...datei.r, ...lokal.r])],
    aus: [...new Set([...datei.aus, ...nurLokal(lokal.aus)])],
    ...(ein.length > 0 && { ein }),
    ...(datei.fest && { fest: true as const }),
  };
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
  STORAGE_KEYS.SPRECHHILFE_KACHELGROESSE,
  STORAGE_KEYS.SPRECHHILFE_DARSTELLUNG,
];

/** Draft, drawing and a sentence on its way to Start live in session storage, the others in localStorage. */
export const ZURUECK_EIGENES: readonly string[] = [STORAGE_KEYS.SPRECHHILFE_SAETZE, STORAGE_KEYS.SPRECHHILFE_SATZBILDER, STORAGE_KEYS.SPRECHHILFE_KARTE, STORAGE_KEYS.SPRECHHILFE_VERLAUF, STORAGE_KEYS.SPRECHHILFE_ENTWURF, STORAGE_KEYS.SPRECHHILFE_ZEICHNUNG, STORAGE_KEYS.SPRECHHILFE_NEUER_SATZ, STORAGE_KEYS.SPRECHHILFE_KACHELN, STORAGE_KEYS.KOMMUNIKATIONSKARTE, STORAGE_KEYS.SPRECHHILFE_RUECKKEHR];
