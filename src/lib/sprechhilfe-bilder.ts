export const KACHELBILD_ORDNER = '/sprechhilfe-bilder/kacheln/';

export const kachelbild = (symbol: string) => `${KACHELBILD_ORDNER}${symbol.replace(/^bild:/, '')}.webp`;

/** Erster lesbarer Buchstabe (oder Ziffer) als ruhiges Monogramm, wenn ein Satz kein Bild hat. */
export const anfangszeichen = (text: string): string =>
  Array.from(text.trim().replace(/^[^\p{L}\p{N}]+/u, ''))[0]?.toLocaleUpperCase() || '•';
