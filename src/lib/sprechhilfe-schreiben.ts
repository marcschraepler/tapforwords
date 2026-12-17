/**
 * Schreiben in der Sprechhilfe. Ohne DOM, damit Tests es prüfen.
 *
 * Die Satzleiste nimmt Buchstaben von der Tafel ebenso wie von der Handytastatur.
 * Wer Buchstaben antippt, soll kein Groß und Klein beachten müssen: Die Tafel
 * schreibt klein, am Satzanfang groß.
 */

export const FELD_MAX_LAENGE = 200;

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
