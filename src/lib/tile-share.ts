/**
 * Passing on single own tiles as a file. Unlike the backup, it only carries what was picked and only ever adds:
 * no order, no settings, no changed default tiles and no aphasia card.
 */
import { BACKUP_KIND, IMAGE_MAX_CHARS, IMAGE_URL } from './backup';
import { CUSTOM_MAX_COUNT } from './limits';
import { PHOTO_MAX_COUNT, cleanPhotoText } from './photos';
import { isRecordingUrl } from './recording';
import { cleanSentence, cleanWord } from './sentences';

export const TILES_KIND = 'tap-for-words-tiles';
export const TILES_VERSION = 1;

export interface SharedTile {
  /** Spoken sentence; only a photo tile may have none. */
  text: string;
  word?: string;
  /** Name of a bundled picture. */
  symbol?: string;
  /** The identifier recognises the same photo when a file is added twice. */
  photo?: { id: string; created: number; image: string };
  recording?: string;
}

export interface TilesFile {
  kind: typeof TILES_KIND;
  version: typeof TILES_VERSION;
  created: string;
  tiles: SharedTile[];
}

export type TilesRead =
  | { result: 'tiles'; tiles: SharedTile[]; damaged: boolean }
  | { result: 'backup' | 'newer' | 'wrong' };

export const TILES_MAX = CUSTOM_MAX_COUNT + PHOTO_MAX_COUNT;
/** All photos at their limit; checked before reading, so that a foreign file cannot fill the memory. */
export const TILES_MAX_BYTES = PHOTO_MAX_COUNT * IMAGE_MAX_CHARS + 25_000_000;

export const buildTiles = (tiles: readonly SharedTile[], now = new Date()): TilesFile => ({ kind: TILES_KIND, version: TILES_VERSION, created: now.toISOString(), tiles: [...tiles] });

const record = (x: unknown): Record<string, unknown> | null => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, unknown>) : null);

/** The patterns check the characters only; Base64 of an impossible length would break the preview. */
function decodes(url: string): boolean {
  try {
    atob(url.slice(url.indexOf(',') + 1));
    return true;
  } catch {
    return false;
  }
}

/** `null` for a tile this app could not have created. `lost`: the tile is usable, but something of it is not. */
function checkTile(raw: unknown, symbols: ReadonlySet<string>): { tile: SharedTile; lost: boolean } | null {
  const x = record(raw);
  if (!x || typeof x.text !== 'string') return null;
  const word = typeof x.word === 'string' ? cleanWord(x.word) : '';
  const recording = isRecordingUrl(x.recording) && decodes(x.recording) ? x.recording : undefined;
  const lost = x.recording !== undefined && !recording;
  const more = { ...(word && { word }), ...(recording && { recording }) };
  if (x.photo !== undefined) {
    const p = record(x.photo);
    if (!p || typeof p.id !== 'string' || !/^[\w-]{1,100}$/.test(p.id) || typeof p.created !== 'number' || !Number.isFinite(p.created)) return null;
    if (typeof p.image !== 'string' || p.image.length > IMAGE_MAX_CHARS || !IMAGE_URL.test(p.image) || !decodes(p.image)) return null;
    return { tile: { text: cleanPhotoText(x.text), ...more, photo: { id: p.id, created: p.created, image: p.image } }, lost };
  }
  const text = cleanSentence(x.text);
  if (!text) return null;
  // A picture of a later version is unknown here: the tile then shows its first letter instead of a broken picture.
  const symbol = typeof x.symbol === 'string' && symbols.has(x.symbol) ? x.symbol : '';
  return { tile: { text, ...more, ...(symbol && { symbol }) }, lost };
}

export function readTiles(text: string, symbols: ReadonlySet<string>): TilesRead {
  let raw: Record<string, unknown> | null;
  try {
    raw = record(JSON.parse(text));
  } catch {
    return { result: 'wrong' };
  }
  if (raw?.art === BACKUP_KIND) return { result: 'backup' };
  if (raw?.kind !== TILES_KIND || typeof raw.version !== 'number') return { result: 'wrong' };
  if (raw.version > TILES_VERSION) return { result: 'newer' };
  if (raw.version !== TILES_VERSION || !Array.isArray(raw.tiles)) return { result: 'wrong' };
  const tiles: SharedTile[] = [];
  const seen = new Set<string>();
  let damaged = raw.tiles.length > TILES_MAX;
  for (const entry of raw.tiles.slice(0, TILES_MAX)) {
    const checked = checkTile(entry, symbols);
    if (!checked || checked.lost) damaged = true;
    if (!checked) continue;
    const key = checked.tile.photo ? `f:${checked.tile.photo.id}` : `s:${checked.tile.text}`;
    if (seen.has(key)) continue;
    seen.add(key);
    tiles.push(checked.tile);
  }
  return tiles.length > 0 ? { result: 'tiles', tiles, damaged } : { result: 'wrong' };
}
