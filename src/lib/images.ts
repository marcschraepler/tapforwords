export const TILE_IMAGE_FOLDER = '/sprechhilfe-bilder/kacheln/';

export const tileImage = (symbol: string) => `${TILE_IMAGE_FOLDER}${symbol.replace(/^bild:/, '')}.webp`;

/** First readable letter (or digit) as a calm monogram when a sentence has no image. */
export const initials = (text: string): string =>
  Array.from(text.trim().replace(/^[^\p{L}\p{N}]+/u, ''))[0]?.toLocaleUpperCase() || '•';
