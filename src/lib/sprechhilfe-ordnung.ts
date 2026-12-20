/**
 * Reihenfolge und Ausblendung der mitgelieferten Sätze je Satzseite, dazu die Schlüssel,
 * die „Zurücksetzen“ entfernt. Ohne DOM, damit Tests sie direkt prüfen können.
 * Raster.astro wiederholt `ordne()` knapp vor dem ersten Paint; der Test hält beide zusammen.
 */
import { STORAGE_KEYS } from './constants';

export interface OrdnungEintrag {
  r: string[];
  aus: string[];
  /** Standardmäßig ausgeblendete mitgelieferte Kacheln, die ausdrücklich aktiviert wurden. */
  ein?: string[];
  /** Plätze frei belegt: `r` gilt auf allen Seiten, nicht nur auf Seite 1. */
  fest?: true;
  /** Vor dieser Kachel beginnt bei sechs je Seite eine neue Seite, auch wenn die vorige Lücken hat. */
  umbruch?: string;
}
export type Ordnung = Record<string, OrdnungEintrag>;

const MAX_JE_LISTE = 160;
const MAX_SEITEN = 20;

export const PHRASES = 'phrases';
/** Die eine Ordnung der Tafel; sie bleibt auch leer erhalten, sonst liefe die Übertragung aus `start` und `phrases` erneut. */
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

/** Eine gespeicherte leere Auswahl ist bereits eingerichtet. */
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

/** Alte Ordner- und Werkzeugkennungen auf Start, die in der neuen Architektur entfallen. */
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

/** Ehemals standardmäßig auf Start sichtbare direkte Aussagen, die nun optional über die Bibliothek wählbar sind. */
const VORMALS_STANDARD_AUF_START: readonly string[] = ['langsamer', 'aufschreiben', 'nicht-das'];

/** Zuordnung alter per-Situation-Symbolkennungen auf die eindeutigen Bibliotheks-IDs. */
const SITUATIONS_ID_MIGRATION: Record<string, Record<string, string>> = {
  zuhause: { danke: 'danke-familie' },
  arzt: { langsamer: 'arzt-langsamer', aufschreiben: 'arzt-aufschreiben', rezept: 'rezept-neu' },
  amt: { zeit: 'amt-zeit' },
  einkauf: { rezept: 'rezept-haben', danke: 'danke-geduld' },
  unterwegs: { toilette: 'wo-toilette', zuhause: 'nach-hause', danke: 'danke-geduld' },
};

const kennungen = (wert: unknown): string[] =>
  Array.isArray(wert) ? [...new Set(wert.filter((x): x is string => typeof x === 'string' && x.length > 0 && x.length <= 60))].slice(0, MAX_JE_LISTE) : [];

/** Nur die Tafel kennt feste Plätze; ein Umbruch ohne Platz in `r` ist wertlos. */
const plaetze = (e: Record<string, unknown>, r: readonly string[]): Pick<OrdnungEintrag, 'fest' | 'umbruch'> =>
  e.fest === true ? { fest: true, ...(typeof e.umbruch === 'string' && r.includes(e.umbruch) && { umbruch: e.umbruch }) } : {};

export function pruefeOrdnung(daten: unknown): Ordnung {
  if (!daten || typeof daten !== 'object' || Array.isArray(daten)) return {};
  return Object.fromEntries(
    Object.entries(daten)
      .filter((paar): paar is [string, Record<string, unknown>] => Boolean(paar[1]) && typeof paar[1] === 'object' && !Array.isArray(paar[1]))
      .map(([seite, e]) => {
        const ein = kennungen(e.ein);
        const r = kennungen(e.r);
        return [seite, { r, aus: kennungen(e.aus), ...(ein.length > 0 && { ein }), ...(seite === TAFEL && plaetze(e, r)) }] as const;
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
  return { ...eintrag, r: [...eintrag.r], aus };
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

/** Anders als `ordne()`: neue eigene Kacheln und optionale Aussagen stehen immer am Ende, damit sie keine gewohnte verschieben. */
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
 * Idempotente Migration von älteren Startseiten- und Situations-Ordnungen:
 * - Unveränderter Standard (kein start-Eintrag): übernimmt direkt die neue 2×6-Standardbelegung.
 * - Persönliche Ordnung mit alten Ordnern/Werkzeugen (z. B. „gespraech“, „zuhause“, „thema“, „wie-sehr“):
 *   entfernt die Ordner-/Werkzeugkacheln ohne große Mengen neuer Kacheln einzublenden, erhält alle direkten
 *   Aussagen, eigenen Sätze und Fotos in ihrer relativen Reihenfolge und hält zuvor sichtbare v2-Aussagen
 *   („langsamer“, „aufschreiben“, „nicht-das“) über `ein` sichtbar.
 * - Situations-Ordnungen: migriert alte kollidierende Symbol-IDs auf die neuen eindeutigen Bibliotheks-IDs.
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

  // 1. Situations-Ordnungen auf eindeutige Bibliotheks-IDs migrieren (nur wenn noch keine neuen Ziel-IDs enthalten sind)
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

  // 2. Start-Ordnung migrieren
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

/** Die Datei gilt nur für Kacheln, die sie kennt; was nur dieses Gerät hat, bleibt wie eingestellt. */
export function fuehreStartZusammen(lokal: OrdnungEintrag, datei: OrdnungEintrag): OrdnungEintrag {
  const bekannt = new Set([...datei.r, ...datei.aus, ...(datei.ein ?? [])]);
  const nurLokal = (liste: readonly string[] = []) => liste.filter((k) => !bekannt.has(k));
  const ein = [...new Set([...(datei.ein ?? []), ...nurLokal(lokal.ein)])];
  return {
    r: [...new Set([...datei.r, ...lokal.r])],
    aus: [...new Set([...datei.aus, ...nurLokal(lokal.aus)])],
    ...(ein.length > 0 && { ein }),
    ...(datei.fest && { fest: true as const, ...(datei.umbruch && { umbruch: datei.umbruch }) }),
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

/** Entwurf, Zeichnung und ein Satz auf dem Weg nach Start liegen im Sitzungsspeicher, die anderen im localStorage. */
export const ZURUECK_EIGENES: readonly string[] = [STORAGE_KEYS.SPRECHHILFE_SAETZE, STORAGE_KEYS.SPRECHHILFE_SATZBILDER, STORAGE_KEYS.SPRECHHILFE_KARTE, STORAGE_KEYS.SPRECHHILFE_VERLAUF, STORAGE_KEYS.SPRECHHILFE_ENTWURF, STORAGE_KEYS.SPRECHHILFE_ZEICHNUNG, STORAGE_KEYS.SPRECHHILFE_NEUER_SATZ, STORAGE_KEYS.SPRECHHILFE_KACHELN, STORAGE_KEYS.KOMMUNIKATIONSKARTE, STORAGE_KEYS.SPRECHHILFE_RUECKKEHR];
