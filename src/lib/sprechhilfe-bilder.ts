export const KACHELBILD_ORDNER = '/sprechhilfe-bilder/kacheln/';

export const kachelbild = (symbol: string) => `${KACHELBILD_ORDNER}${symbol.replace(/^bild:/, '')}.webp`;

/** First readable letter (or digit) as a calm monogram when a sentence has no image. */
export const anfangszeichen = (text: string): string =>
  Array.from(text.trim().replace(/^[^\p{L}\p{N}]+/u, ''))[0]?.toLocaleUpperCase() || '•';
