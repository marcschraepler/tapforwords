export const KACHELBILD_ORDNER = '/sprechhilfe-bilder/kacheln/';

export const kachelbild = (symbol: string) => `${KACHELBILD_ORDNER}${symbol.replace(/^bild:/, '')}.webp`;
