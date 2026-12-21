/**
 * Own sentences of Tap for Words: sanitise, load, pack into a link.
 * No DOM, so tests can check them directly (client/sprechhilfe.ts uses them).
 */
import { EIGENE_MAX_ANZAHL, EIGENE_MAX_LAENGE, WORT_MAX_LAENGE } from './sprechhilfe-grenzen';

/** Word and painted image for an own sentence. Separate from the sentence list so that links and old states stay the same. */
export interface Satzbild {
  w?: string;
  b?: string;
}
export type Satzbilder = Record<string, Satzbild>;

export const bereinigeWort = (text: string): string => text.replace(/\s+/g, ' ').trim().slice(0, WORT_MAX_LAENGE);

export function pruefeSatzbilder(daten: unknown): Satzbilder {
  if (!daten || typeof daten !== 'object' || Array.isArray(daten)) return {};
  const paare = Object.entries(daten).flatMap(([satz, wert]): [string, Satzbild][] => {
    if (!wert || typeof wert !== 'object') return [];
    const { w, b } = wert as Record<string, unknown>;
    const wort = typeof w === 'string' ? bereinigeWort(w) : '';
    const bild = typeof b === 'string' && /^[a-z0-9-]{1,40}$/.test(b) ? b : '';
    return wort || bild ? [[satz, { ...(wort && { w: wort }), ...(bild && { b: bild }) }]] : [];
  });
  return Object.fromEntries(paare.slice(0, EIGENE_MAX_ANZAHL));
}

export function ladeSatzbilder(roh: string | null): Satzbilder {
  if (!roh) return {};
  try {
    return pruefeSatzbilder(JSON.parse(roh));
  } catch {
    return {};
  }
}

export const bildVon = (bilder: Satzbilder, satz: string): Satzbild | undefined => (Object.hasOwn(bilder, satz) ? bilder[satz] : undefined);

export function bereinigeSatz(text: string): string {
  return text.replace(/\s+/g, ' ').trim().slice(0, EIGENE_MAX_LAENGE);
}

export function ladeEigene(roh: string | null): string[] {
  if (!roh) return [];
  try {
    const daten = JSON.parse(roh) as unknown;
    if (!Array.isArray(daten)) return [];
    return daten
      .filter((s): s is string => typeof s === 'string')
      .map(bereinigeSatz)
      .filter(Boolean)
      .slice(0, EIGENE_MAX_ANZAHL);
  } catch {
    return [];
  }
}

function zuBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binaer = '';
  bytes.forEach((b) => (binaer += String.fromCharCode(b)));
  return btoa(binaer).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function vonBase64Url(text: string): string {
  const b64 = text.replace(/-/g, '+').replace(/_/g, '/');
  const binaer = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
  return new TextDecoder().decode(Uint8Array.from(binaer, (c) => c.charCodeAt(0)));
}

export function kodiereSaetze(saetze: readonly string[]): string {
  return zuBase64Url(JSON.stringify(saetze));
}

export function dekodiereSaetze(kodiert: string): string[] {
  try {
    return ladeEigene(vonBase64Url(kodiert));
  } catch {
    return [];
  }
}

export function fuegeHinzu(liste: readonly string[], neu: readonly string[]): string[] {
  const ergebnis = [...liste];
  for (const satz of neu.map(bereinigeSatz)) {
    if (satz && !ergebnis.includes(satz) && ergebnis.length < EIGENE_MAX_ANZAHL) ergebnis.push(satz);
  }
  return ergebnis;
}


export interface ImportErgebnis {
  saetze: string[];
  /** Sentences in the link, including those above the maximum number. */
  gesamt: number;
  /** Sentences that were longer than allowed and were shortened. */
  gekuerzt: number;
}

/** Reads a shared link and reports what was changed so that nothing disappears silently. */
export function leseImport(kodiert: string): ImportErgebnis {
  let roh: unknown;
  try {
    roh = JSON.parse(vonBase64Url(kodiert));
  } catch {
    return { saetze: [], gesamt: 0, gekuerzt: 0 };
  }
  if (!Array.isArray(roh)) return { saetze: [], gesamt: 0, gekuerzt: 0 };
  const texte = roh.filter((s): s is string => typeof s === 'string').map((s) => s.replace(/\s+/g, ' ').trim()).filter(Boolean);
  return {
    saetze: texte.map(bereinigeSatz).slice(0, EIGENE_MAX_ANZAHL),
    gesamt: texte.length,
    gekuerzt: texte.filter((s) => s.length > EIGENE_MAX_LAENGE).length,
  };
}

export interface HinzufuegeBericht {
  liste: string[];
  uebernommen: number;
  schonDa: number;
  keinPlatz: number;
}

export function fuegeHinzuMitBericht(liste: readonly string[], neu: readonly string[]): HinzufuegeBericht {
  const ergebnis = [...liste];
  let uebernommen = 0;
  let schonDa = 0;
  let keinPlatz = 0;
  for (const satz of neu.map(bereinigeSatz)) {
    if (!satz) continue;
    if (ergebnis.includes(satz)) schonDa++;
    else if (ergebnis.length >= EIGENE_MAX_ANZAHL) keinPlatz++;
    else {
      ergebnis.push(satz);
      uebernommen++;
    }
  }
  return { liste: ergebnis, uebernommen, schonDa, keinPlatz };
}

/** Replace a sentence in another position; `null` if the new text already exists. */
export function ersetzeSatz(liste: readonly string[], index: number, neu: string): string[] | null {
  const satz = bereinigeSatz(neu);
  if (!satz || index < 0 || index >= liste.length) return null;
  if (liste.some((s, i) => i !== index && s === satz)) return null;
  return liste.map((s, i) => (i === index ? satz : s));
}

/** Put a deleted sentence back in its old position. */
export function setzeWiederEin(liste: readonly string[], satz: string, index: number): string[] {
  if (liste.includes(satz) || liste.length >= EIGENE_MAX_ANZAHL) return [...liste];
  const kopie = [...liste];
  kopie.splice(Math.min(Math.max(index, 0), kopie.length), 0, satz);
  return kopie;
}
