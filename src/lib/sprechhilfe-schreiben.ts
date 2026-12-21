/**
 * Writing in the Sprechhilfe. Without DOM so that tests can check it.
 *
 * The sentence bar takes letters from the board as well as from the phone keyboard.
 * Someone tapping letters should not have to mind upper and lower case: the board
 * writes lower case, upper case at the start of a sentence.
 */

export const FELD_MAX_LAENGE = 200;

const AM_SATZANFANG = (text: string) => text === '' || /[.!?]\s$/.test(text);

/** Append a character from the board: lower case, upper case at sentence start, never two spaces, never beyond the limit. */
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
 * Text for showing: clean up whitespace, start the sentence with a capital, and turn
 * text consisting only of capitals into normal casing (speech engines otherwise
 * spell out some all-caps words).
 */
export function bereiteZumZeigen(text: string): string {
  let t = text.replace(/\s+/g, ' ').trim();
  if (!t) return '';
  if (/\p{L}/u.test(t) && t === t.toLocaleUpperCase('de') && t !== t.toLocaleLowerCase('de')) {
    t = t.toLocaleLowerCase('de');
  }
  return t.charAt(0).toLocaleUpperCase('de') + t.slice(1);
}
