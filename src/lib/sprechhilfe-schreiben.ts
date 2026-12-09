/**
 * Schreiben und Verlauf der Sprechhilfe. Ohne DOM, damit Tests es prüfen.
 *
 * Die Satzleiste nimmt Buchstaben von der Tafel ebenso wie von der Handytastatur.
 * Wer Buchstaben antippt, soll kein Groß und Klein beachten müssen: Die Tafel
 * schreibt klein, am Satzanfang groß.
 */

import { SPRECHHILFE_BASEN, type Sprache } from './sprechhilfe-basen';

export const FELD_MAX_LAENGE = 200;
export const VERLAUF_MAX_ANZAHL = 10;

const AM_SATZANFANG = (text: string) => text === '' || /[.!?]\s$/.test(text);

/** Zeichen von der Tafel anhängen: klein, am Satzanfang groß, nie zwei Leerzeichen, nie über die Grenze. */
export function anhaengen(text: string, zeichen: string): string {
  if (text.length >= FELD_MAX_LAENGE) return text;
  if (zeichen === ' ') return text === '' || text.endsWith(' ') ? text : `${text} `;
  const einzel = AM_SATZANFANG(text) ? zeichen.toLocaleUpperCase('de') : zeichen.toLocaleLowerCase('de');
  return text + einzel;
}

export function loescheLetztes(text: string): string {
  return Array.from(text).slice(0, -1).join('');
}

/**
 * Text zum Zeigen: Leerraum bereinigen, den Satz groß beginnen, und Text, der
 * nur aus Großbuchstaben besteht, in normale Schreibung bringen (Sprachausgaben
 * buchstabieren sonst manche Großschreibung).
 */
export function bereiteZumZeigen(text: string): string {
  let t = text.replace(/\s+/g, ' ').trim();
  if (!t) return '';
  if (/\p{L}/u.test(t) && t === t.toLocaleUpperCase('de') && t !== t.toLocaleLowerCase('de')) {
    t = t.toLocaleLowerCase('de');
  }
  return t.charAt(0).toLocaleUpperCase('de') + t.slice(1);
}

/** Ob eine Aussage in „Zuletzt gezeigt“ gehört: keine Einzelwörter wie Ja oder Nein, nichts Leeres. */
export function gehoertInVerlauf(satz: string): boolean {
  return satz.trim().length > 4;
}

/** Die Sprache gehört zum Satz, damit er später mit passender Stimme gesprochen wird. Ältere Einträge haben keine. */
export interface VerlaufEintrag {
  satz: string;
  sprache?: Sprache;
}

export function merkeVerlauf(liste: readonly VerlaufEintrag[], satz: string, sprache?: Sprache): VerlaufEintrag[] {
  const t = satz.trim();
  if (!gehoertInVerlauf(t)) return [...liste];
  const rest = liste.filter((e) => e.satz !== t || (e.sprache !== undefined && e.sprache !== sprache));
  return [sprache ? { satz: t, sprache } : { satz: t }, ...rest].slice(0, VERLAUF_MAX_ANZAHL);
}

export function ladeVerlauf(roh: string | null): VerlaufEintrag[] {
  if (!roh) return [];
  try {
    const daten = JSON.parse(roh) as unknown;
    if (!Array.isArray(daten)) return [];
    return daten
      .map((e): VerlaufEintrag | null => {
        if (typeof e === 'string') return { satz: e };
        const { satz, sprache } = (e ?? {}) as { satz?: unknown; sprache?: unknown };
        if (typeof satz !== 'string') return null;
        return typeof sprache === 'string' && Object.hasOwn(SPRECHHILFE_BASEN, sprache) ? { satz, sprache: sprache as Sprache } : { satz };
      })
      .filter((e): e is VerlaufEintrag => e !== null && gehoertInVerlauf(e.satz))
      .slice(0, VERLAUF_MAX_ANZAHL);
  } catch {
    return [];
  }
}
