/**
 * Writing in the Sprechhilfe. Without DOM so that tests can check it.
 *
 * The sentence bar takes letters from the board as well as from the phone keyboard.
 * Someone tapping letters should not have to mind upper and lower case: the board
 * writes lower case, upper case at the start of a sentence. Casing follows the page language:
 * in Turkish, i belongs to İ and ı to I.
 */

export const FIELD_MAX_LENGTH = 200;

const AM_SENTENCE_STARTER = (text: string) => text === '' || /[.!?]\s$/.test(text);

/** Append a character from the board: lower case, upper case at sentence start, never two spaces, never beyond the limit. */
export function append(text: string, sign: string, language: string): string {
  if (text.length >= FIELD_MAX_LENGTH) return text;
  if (sign === ' ') return text === '' || text.endsWith(' ') ? text : `${text} `;
  const single = AM_SENTENCE_STARTER(text) ? sign.toLocaleUpperCase(language) : sign.toLocaleLowerCase(language);
  return text + single;
}

export function deleteLast(text: string): string {
  return Array.from(text).slice(0, -1).join('');
}

/**
 * Text for showing: clean up whitespace, start the sentence with a capital, and turn
 * text consisting only of capitals into normal casing (speech engines otherwise
 * spell out some all-caps words).
 */
export function prepareForShow(text: string, language: string): string {
  let t = text.replace(/\s+/g, ' ').trim();
  if (!t) return '';
  if (/\p{L}/u.test(t) && t === t.toLocaleUpperCase(language) && t !== t.toLocaleLowerCase(language)) {
    t = t.toLocaleLowerCase(language);
  }
  return t.charAt(0).toLocaleUpperCase(language) + t.slice(1);
}
