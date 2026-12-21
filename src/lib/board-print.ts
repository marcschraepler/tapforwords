import { orderStart, sentenceUid, type OrderEntry } from './order';
import { imageFrom, type SentenceImages } from './sentences';
import type { DefaultChange } from './backup';
import { BUNDLED_IDS } from './board';
import { DEFAULT_START_IDS } from './library';

export interface PrintSource {
  wort: string;
  text: string;
  bild?: string;
  level?: number;
}
export interface PrintPhoto {
  uid: string;
  wort?: string;
  text: string;
}
export interface PrintTile {
  uid: string;
  wort: string;
  satz?: string;
  bild?: string;
  level?: number;
  foto?: true;
}

const withoutSeparation = (text: string) => text.replace(/\u00ad/g, '');
const withoutPrefix = (image: string) => image.replace(/^bild:/, '');

/** The tiles of the board in their order, as they should appear on paper; hidden and deleted ones are absent. */
export function buildPrint(q: {
  bundled: Record<string, PrintSource>;
  eintrag: OrderEntry;
  saetze: readonly string[];
  satzbilder: SentenceImages;
  fotos: readonly PrintPhoto[];
  changes: Record<string, DefaultChange>;
}): { kacheln: PrintTile[]; personal: boolean } {
  const custom = [...q.saetze.map(sentenceUid), ...q.fotos.map((f) => f.uid)];
  const defaultOff = BUNDLED_IDS.filter((k) => !DEFAULT_START_IDS.includes(k));
  const { sequence, aus: off } = orderStart(BUNDLED_IDS, custom, q.eintrag, defaultOff);
  const follow = sequence.filter((k) => !off.has(k));
  let personal = false;
  const tiles = follow.flatMap((uid): PrintTile[] => {
    const sentence = q.saetze.find((s) => sentenceUid(s) === uid);
    const photo = q.fotos.find((f) => f.uid === uid);
    const fixed = q.bundled[uid];
    const ov = q.changes[uid];
    if (sentence !== undefined || photo || ov) personal = true;
    let word: string;
    let full: string;
    let image: string | undefined;
    if (sentence !== undefined) {
      const extra = imageFrom(q.satzbilder, sentence);
      [word, full, image] = [extra?.w ?? sentence, sentence, extra?.b];
    } else if (photo) {
      [word, full] = [photo.wort || photo.text, photo.text];
    } else if (fixed) {
      [word, full, image] = [ov?.w || fixed.wort, ov?.s || fixed.text, ov?.b !== undefined ? ov.b : fixed.bild];
    } else return [];
    word = withoutSeparation(word);
    full = withoutSeparation(full);
    const imageName = image ? withoutPrefix(image) : undefined;
    return [
      {
        uid,
        wort: word,
        ...(full && full !== word && { satz: full }),
        ...(imageName && { bild: imageName }),
        ...(fixed?.level !== undefined && !imageName && { level: fixed.level }),
        ...(photo && { foto: true as const }),
      },
    ];
  });
  return { kacheln: tiles, personal };
}
