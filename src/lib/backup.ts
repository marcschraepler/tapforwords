/**
 * Backup of the custom sentences, photos, card and order as a file: Safari deletes website data
 * after seven days without a visit, and a new phone starts out empty. The file
 * is created and stays on the device; the server never sees it.
 */
import { IMAGE_URL, PHOTO_MAX_COUNT, cleanPhotoText } from './photos';
import { cleanSentence, cleanWord, checkSentenceImages, type SentenceImages } from './sentences';
import { CUSTOM_MAX_COUNT } from './limits';
import { isRecordingUrl } from './recording';
import { migrateStartOrder, checkOrder, type Order } from './order';
import { cleanCard, type Card } from './card';
import { checkAppearance, DISPLAY_OPTION_NAMES, DISPLAY_OPTIONS, type Appearance, type DisplayOption } from './appearance';
import { checkSize, type TileSize } from './tile-size';
import { checkTopics, withOrder, type TopicConfig } from './topics';
import { TEMPO_DEFAULT, tempoName, type Gender, type TempoName } from './voice';

export const BACKUP_KIND = 'sprechhilfe-sicherung';

export interface BackupPhoto {
  id: string;
  text: string;
  erstellt: number;
  /** data: URL; JSON carries no binary data. */
  bild: string;
  wort?: string;
}

export interface DefaultChange {
  w?: string;
  s?: string;
  b?: string;
}

export interface Backup {
  art: typeof BACKUP_KIND;
  version: 1;
  erstellt: string;
  saetze: string[];
  fotos: BackupPhoto[];
  /** Missing in files from before 07.12.2026; the version stays 1 so that old versions keep reading them. */
  ordnung?: Order;
  karte?: Card;
  satzbilder?: SentenceImages;
  kacheln?: Record<string, DefaultChange>;
  /** Only set if not “standard”; older files do not know it. */
  groesse?: Exclude<TileSize, 'standard'>;
  /** Only set if not “hell”. */
  darstellung?: Exclude<Appearance, 'system'>;
  /** Only set if switched on; loading never switches them off. */
  grosseSchrift?: true;
  hoherKontrast?: true;
  /** The voice itself is missing on purpose: its name only exists on the old device. */
  tempo?: TempoName;
  geschlecht?: Gender;
  haptik?: 'aus';
  /** Own recordings (data: URL) under the identifier of their tile; older versions of the app ignore the field. */
  aufnahmen?: Record<string, string>;
  /** Only set if topics were ever changed; without the field, loading leaves the topics of the device alone. */
  themen?: TopicConfig;
}

export type SpeechChoice = Pick<Backup, 'tempo' | 'geschlecht' | 'haptik'>;

/** Only what differs from the default, so that loading never resets a choice on the new device. */
export function checkSpeechChoice(raw: { tempo?: unknown; geschlecht?: unknown; haptik?: unknown }): SpeechChoice {
  const tempo = tempoName(typeof raw.tempo === 'string' ? raw.tempo : null);
  return {
    ...(tempo !== TEMPO_DEFAULT && { tempo }),
    ...((raw.geschlecht === 'w' || raw.geschlecht === 'm') && { geschlecht: raw.geschlecht }),
    ...(raw.haptik === 'aus' && { haptik: 'aus' as const }),
  };
}

/** A downscaled photo (1200 px, JPEG) is around 300 KB; ten times that catches foreign files. */
export const IMAGE_MAX_CHARS = 4_000_000;

function checkTiles(raw: unknown): Record<string, DefaultChange> | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const result: Record<string, DefaultChange> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!k || k.length > 80 || k === '__proto__' || k === 'constructor' || k === 'prototype' || !v || typeof v !== 'object' || Array.isArray(v)) continue;
    const x = v as Record<string, unknown>;
    const entry: DefaultChange = {};
    if (typeof x.w === 'string') {
      const w = cleanWord(x.w);
      if (w) entry.w = w;
    }
    if (typeof x.s === 'string') {
      const s = cleanSentence(x.s);
      if (s) entry.s = s;
    }
    if (typeof x.b === 'string' && /^(?:bild:)?[a-z0-9-]{0,40}$/.test(x.b)) entry.b = x.b;
    if (Object.keys(entry).length > 0) result[k] = entry;
  }
  return Object.keys(result).length > 0 ? result : undefined;
}

function checkRecordings(raw: unknown): { recordings: Record<string, string>; damaged: boolean } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { recordings: {}, damaged: raw !== undefined };
  const all = Object.entries(raw as Record<string, unknown>);
  const valid = all.filter((e): e is [string, string] => /^[sf]:/.test(e[0]) && e[0].length <= 250 && isRecordingUrl(e[1])).slice(0, CUSTOM_MAX_COUNT + PHOTO_MAX_COUNT);
  return { recordings: Object.fromEntries(valid), damaged: valid.length < all.length };
}

export function buildBackup(
  sentences: readonly string[],
  photos: readonly BackupPhoto[],
  order: Order = {},
  now = new Date(),
  card?: Card,
  sentenceImages: SentenceImages = {},
  tiles?: Record<string, DefaultChange>,
  size: TileSize = 'standard',
  appearance: Appearance = 'system',
  speech: SpeechChoice = {},
  recordings: Record<string, string> = {},
  topics?: TopicConfig,
  display: readonly DisplayOption[] = [],
): Backup {
  return {
    art: BACKUP_KIND,
    version: 1,
    erstellt: now.toISOString(),
    saetze: [...sentences],
    fotos: [...photos],
    ordnung: order,
    ...(Object.keys(sentenceImages).length > 0 && { satzbilder: sentenceImages }),
    ...(card && { karte: card }),
    ...(tiles && Object.keys(tiles).length > 0 && { kacheln: tiles }),
    ...(size !== 'standard' && { groesse: size }),
    ...(appearance !== 'system' && { darstellung: appearance }),
    ...speech,
    ...(Object.keys(recordings).length > 0 && { aufnahmen: recordings }),
    ...(topics && { themen: withOrder(topics) }),
    ...Object.fromEntries(display.map((name) => [DISPLAY_OPTIONS[name].field, true])),
  };
}

/** `null` if the file is not a backup; otherwise only what the Sprechhilfe itself could create. */
export function readBackup(text: string): { saetze: string[]; fotos: BackupPhoto[]; ordnung: Order; satzbilder?: SentenceImages; karte?: Card; kacheln?: Record<string, DefaultChange>; groesse?: Exclude<TileSize, 'standard'>; darstellung?: Exclude<Appearance, 'system'>; anzeige?: DisplayOption[]; sprechen?: SpeechChoice; aufnahmen?: Record<string, string>; aufnahmenFehlen?: true; fotosFehlen?: true; themen?: TopicConfig } | null {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  if (!raw || typeof raw !== 'object') return null;
  const s = raw as Partial<Record<keyof Backup, unknown>>;
  if (s.art !== BACKUP_KIND || s.version !== 1) return null;
  const sentences = (Array.isArray(s.saetze) ? s.saetze : [])
    .filter((x): x is string => typeof x === 'string')
    .map(cleanSentence)
    .filter(Boolean)
    .slice(0, CUSTOM_MAX_COUNT);
  const rawPhotos: unknown[] = Array.isArray(s.fotos) ? s.fotos : [];
  const photos = rawPhotos
    .filter((f): f is BackupPhoto => {
      if (!f || typeof f !== 'object') return false;
      const x = f as Record<string, unknown>;
      return (
        typeof x.id === 'string' &&
        x.id.length > 0 &&
        x.id.length <= 100 &&
        typeof x.text === 'string' &&
        typeof x.erstellt === 'number' &&
        Number.isFinite(x.erstellt) &&
        typeof x.bild === 'string' &&
        x.bild.length <= IMAGE_MAX_CHARS &&
        IMAGE_URL.test(x.bild)
      );
    })
    .map((f) => {
      const word = typeof f.wort === 'string' ? cleanWord(f.wort) : '';
      return { id: f.id, text: cleanPhotoText(f.text), erstellt: f.erstellt, bild: f.bild, ...(word && { wort: word }) };
    })
    .slice(0, PHOTO_MAX_COUNT);
  const card = cleanCard(s.karte);
  const sentenceImages = checkSentenceImages(s.satzbilder);
  const tiles = checkTiles(s.kacheln);
  const migrated = migrateStartOrder(checkOrder(s.ordnung), tiles);
  const cleanedTiles = tiles && Object.keys(tiles).length > 0 ? tiles : undefined;
  const size = checkSize(s.groesse);
  const appearance = checkAppearance(s.darstellung);
  const display = DISPLAY_OPTION_NAMES.filter((name) => s[DISPLAY_OPTIONS[name].field] === true);
  const speech = checkSpeechChoice(s);
  const { recordings, damaged } = checkRecordings(s.aufnahmen);
  // Anything but a list of topics is damaged and must not count as “no topics changed”.
  const topics = Array.isArray((s.themen as { topics?: unknown } | null | undefined)?.topics) ? checkTopics(s.themen) : undefined;
  const rawTopics = (topics ? (s.themen as { topics: unknown[] }).topics : []) as ({ photo?: unknown } | null)[];
  // A topic whose photo is damaged falls back to its symbol; the report must say so.
  const topicPhotoLost = rawTopics.filter((x) => x?.photo !== undefined).length > (topics?.topics.filter((x) => x.photo).length ?? 0);
  const missing = topicPhotoLost || photos.length < Math.min(rawPhotos.length, PHOTO_MAX_COUNT);
  return { saetze: sentences, fotos: photos, ordnung: migrated.ordnung, ...(Object.keys(sentenceImages).length > 0 && { satzbilder: sentenceImages }), ...(card && { karte: card }), ...(cleanedTiles && { kacheln: cleanedTiles }), ...(size !== 'standard' && { groesse: size }), ...(appearance !== 'system' && { darstellung: appearance }), ...(display.length > 0 && { anzeige: display }), ...(Object.keys(speech).length > 0 && { sprechen: speech }), ...(Object.keys(recordings).length > 0 && { aufnahmen: recordings }), ...(damaged && { aufnahmenFehlen: true as const }), ...(missing && { fotosFehlen: true as const }), ...(topics && { themen: topics }) };
}

export function fileName(prefix: string, now = new Date()): string {
  return `${prefix}-${now.toISOString().slice(0, 10)}.json`;
}
