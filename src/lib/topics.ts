/**
 * The topics under “More words” and what a person has changed about them: which ones are shown, which tiles stand in them
 * and in which order, and topics of their own. A thin layer over the library: topics refer to tiles by ID and never hold a
 * copy of a word, sentence or picture. No DOM and no texts, so that scripts in the browser and tests can use it directly.
 *
 * Only what differs from the ready-made topics is stored. Without an entry everything looks as it did before topics could
 * be changed. Rules and reasons: docs/topics.md.
 */
import { BOARD_IDS, BOARD_TILES, type BoardId } from './board-ids';
import { IMAGE_URL } from './photos';

/** Ready-made topics that exist only in the app: no public page, no PDF, no QR code. Hidden until somebody chooses them. */
export const MORE_TOPIC_IDS = ['conversation', 'food', 'leisure', 'feelings'] as const;
export type TemplateId = BoardId | (typeof MORE_TOPIC_IDS)[number];

/** Their order is the order under “More words”; new ones go to the end. */
export const TEMPLATE_IDS: readonly TemplateId[] = [...BOARD_IDS, ...MORE_TOPIC_IDS];

/** Changing the order of a list would move tiles people have learned: only add at the end. */
export const TEMPLATE_TILES: Readonly<Record<TemplateId, readonly string[]>> = {
  ...BOARD_TILES,
  conversation: ['zeit', 'langsamer', 'nicht-das', 'aufhoeren', 'entscheiden', 'mitreden', 'erzaehlen', 'andere-meinung', 'anderes-thema'],
  food: ['hunger', 'durst', 'vorlage-nicht-essen', 'vorlage-nicht-trinken', 'gefaellt', 'gefaellt-nicht', 'vorlage-ueber-essen'],
  leisure: ['vorlage-spazieren', 'vorlage-fernsehen', 'vorlage-telefonieren', 'vorlage-ueber-hobby', 'vorlage-ueber-urlaub', 'vorlage-ueber-wetter', 'zusammen', 'neues', 'freude'],
  feelings: ['freude', 'traurig', 'angst', 'wuetend', 'muede', 'vorlage-fuehle-gut', 'vorlage-fuehle-nicht-gut', 'vorlage-pause', 'vorlage-allein'],
};

/** Pictures of the topics without a public board; the six boards bring theirs from the situations. */
export const MORE_TOPIC_SYMBOLS: Readonly<Record<(typeof MORE_TOPIC_IDS)[number], string>> = {
  conversation: 'gespraech',
  food: 'hunger',
  leisure: 'zusammen',
  feelings: 'freude',
};
/** Picture of an own topic until somebody chooses another one. */
export const OWN_TOPIC_SYMBOL = 'thema';

/**
 * Communication sets: a selection of ready-made topics to start from. Editorial suggestions, not clinically validated, and
 * deliberately without any link to a severity of aphasia. They are no mode and leave no trace apart from the selection.
 */
export const PRESET_IDS = ['basic', 'home', 'hospital', 'out'] as const;
export type PresetId = (typeof PRESET_IDS)[number];
export const PRESETS: Readonly<Record<PresetId, readonly TemplateId[]>> = {
  basic: ['conversation', 'food', 'home'],
  home: ['home', 'conversation', 'food', 'leisure', 'feelings'],
  hospital: ['hospital', 'doctor', 'conversation', 'feelings'],
  out: ['travel', 'pharmacy', 'office', 'conversation'],
};

export const TOPIC_NAME_MAX = 40;
export const OWN_TOPICS_MAX = 20;
export const TOPIC_TILES_MAX = 160;
/**
 * The photo of an own topic is only ever shown as a small picture in a list. So small, all of them together stay far below
 * what the browser stores for a page, and they can live in the topic itself: draft, undo, backup and reset include them.
 */
export const TOPIC_PHOTO_EDGE = 320;
const TOPIC_PHOTO_MAX_CHARS = 200_000;
/** Well above everything the app can create, so that topics of a newer version are kept. */
const STORED_MAX = 100;

export interface StoredTopic {
  id: string;
  /** Only where it differs: the six known topics are shown, the four new ones are not, own ones are. */
  on?: boolean;
  /** Own topics only; the names of the others come from the texts of the language. */
  name?: string;
  /** Own topics only. */
  symbol?: string;
  /** Own topics only: a small photo (data: URL) shown instead of the symbol. */
  photo?: string;
  /** All tiles in their order, hidden ones too. Missing: the ready-made list applies. */
  tiles?: string[];
  /** Part of `tiles` that is not shown. */
  off?: string[];
}
export interface TopicConfig {
  v: 1;
  /** Ready-made topics in any order, own topics in the order they are shown. */
  topics: StoredTopic[];
}

export interface Topic {
  id: string;
  own: boolean;
  visible: boolean;
  /** The tiles differ from the ready-made topic; its public board would then show something else. */
  edited: boolean;
  name?: string;
  symbol?: string;
  photo?: string;
  tiles: string[];
  off: string[];
}

export const NO_TOPICS: TopicConfig = { v: 1, topics: [] };

export const isTemplateId = (id: string): id is TemplateId => (TEMPLATE_IDS as readonly string[]).includes(id);
export const isBoardId = (id: string): id is BoardId => (BOARD_IDS as readonly string[]).includes(id);
export const isOwnTopicId = (id: string): boolean => /^t:[a-z0-9]{1,30}$/.test(id);
export const cleanTopicName = (text: string): string => [...text.replace(/\s+/g, ' ').trim()].slice(0, TOPIC_NAME_MAX).join('').trim();

const shownByDefault = (id: string) => !(MORE_TOPIC_IDS as readonly string[]).includes(id);
const unique = <T>(list: readonly T[]): T[] => [...new Set(list)];
const same = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((k, i) => k === b[i]);

function checkIds(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  return unique(value.filter((k): k is string => typeof k === 'string' && k.length > 0 && k.length <= 60)).slice(0, TOPIC_TILES_MAX);
}

/** Drops what says nothing beyond the ready-made topic, so that going back to it leaves no trace. */
function compact(t: StoredTopic): StoredTopic | null {
  const own = isOwnTopicId(t.id);
  const tiles = t.tiles && (own || !isTemplateId(t.id) || t.off?.length || !same(t.tiles, TEMPLATE_TILES[t.id])) ? t.tiles : undefined;
  const off = tiles && t.off ? tiles.filter((k) => t.off!.includes(k)) : [];
  const result: StoredTopic = {
    id: t.id,
    ...(t.on !== undefined && (t.on !== shownByDefault(t.id) || (!own && !isTemplateId(t.id))) && { on: t.on }),
    ...(own && t.name && { name: t.name }),
    ...(own && t.symbol && { symbol: t.symbol }),
    ...(own && t.photo && { photo: t.photo }),
    ...((tiles || own) && { tiles: tiles ?? [] }),
    ...(off.length > 0 && { off }),
  };
  return own || Object.keys(result).length > 1 ? result : null;
}

/** Everything that comes from storage or a file. Unknown tiles and topics are kept: they may belong to a newer version or still be loading. */
export function checkTopics(data: unknown): TopicConfig {
  const raw = data && typeof data === 'object' && Array.isArray((data as { topics?: unknown }).topics) ? (data as { topics: unknown[] }).topics : [];
  const topics: StoredTopic[] = [];
  for (const x of raw) {
    if (topics.length >= STORED_MAX) break;
    if (!x || typeof x !== 'object') continue;
    const { id, on, name, symbol, photo, tiles, off } = x as Record<string, unknown>;
    if (typeof id !== 'string' || !/^[a-z][a-z0-9:-]{0,39}$/.test(id) || topics.some((t) => t.id === id)) continue;
    const list = checkIds(tiles);
    const topic = compact({
      id,
      ...(typeof on === 'boolean' && { on }),
      ...(typeof name === 'string' && cleanTopicName(name) && { name: cleanTopicName(name) }),
      ...(typeof symbol === 'string' && /^[a-z0-9-]{1,40}$/.test(symbol) && { symbol }),
      ...(typeof photo === 'string' && photo.length <= TOPIC_PHOTO_MAX_CHARS && IMAGE_URL.test(photo) && { photo }),
      ...(list && { tiles: list, off: checkIds(off) ?? [] }),
    });
    if (topic) topics.push(topic);
  }
  return { v: 1, topics };
}

export function loadTopics(raw: string | null): TopicConfig {
  if (!raw) return NO_TOPICS;
  try {
    return checkTopics(JSON.parse(raw));
  } catch {
    return NO_TOPICS;
  }
}

const stored = (c: TopicConfig, id: string): StoredTopic | undefined => c.topics.find((t) => t.id === id);

function build(id: string, t: StoredTopic | undefined): Topic {
  const own = isOwnTopicId(id);
  return {
    id,
    own,
    visible: t?.on ?? shownByDefault(id),
    edited: Boolean(t?.tiles),
    ...(own && { name: t?.name ?? '', symbol: t?.symbol ?? OWN_TOPIC_SYMBOL, ...(t?.photo && { photo: t.photo }) }),
    tiles: [...(t?.tiles ?? (isTemplateId(id) ? TEMPLATE_TILES[id] : []))],
    off: [...(t?.off ?? [])],
  };
}

/** All topics in their fixed order: the ready-made ones, then the own ones. */
export const allTopics = (c: TopicConfig): Topic[] => [...TEMPLATE_IDS.map((id) => build(id, stored(c, id))), ...c.topics.filter((t) => isOwnTopicId(t.id)).map((t) => build(t.id, t))];
export const topicOf = (c: TopicConfig, id: string): Topic | undefined => allTopics(c).find((t) => t.id === id);

/** What a board shows. `there` leaves out tiles that do not exist on this device (yet). */
export const shownTiles = (t: Topic, there: (uid: string) => boolean = () => true): string[] => t.tiles.filter((k) => !t.off.includes(k) && there(k));

/** The one way to change a topic; own topics that do not exist yet go to the end. */
function change(c: TopicConfig, id: string, patch: Partial<StoredTopic>): TopicConfig {
  const before = stored(c, id);
  const after = compact({ ...before, ...patch, id });
  if (!before) return after ? { ...c, topics: [...c.topics, after] } : c;
  return { ...c, topics: c.topics.flatMap((t) => (t.id !== id ? [t] : after ? [after] : [])) };
}

export const setVisible = (c: TopicConfig, id: string, on: boolean): TopicConfig => change(c, id, { on });
/** `off` that is not part of `tiles` drops out; an unchanged ready-made list is not stored. */
export const setTiles = (c: TopicConfig, id: string, tiles: readonly string[], off: readonly string[]): TopicConfig =>
  change(c, id, { tiles: unique(tiles).slice(0, TOPIC_TILES_MAX), off: [...off] });
/** New tiles go to the end, in the order given; nothing stands in a topic twice. */
export function addTiles(c: TopicConfig, id: string, uids: readonly string[]): TopicConfig {
  const t = topicOf(c, id);
  return t ? setTiles(c, id, [...t.tiles, ...uids], t.off) : c;
}
export function removeTile(c: TopicConfig, id: string, uid: string): TopicConfig {
  const t = topicOf(c, id);
  return t ? setTiles(c, id, t.tiles.filter((k) => k !== uid), t.off) : c;
}
export function toggleTile(c: TopicConfig, id: string, uid: string): TopicConfig {
  const t = topicOf(c, id);
  return t ? setTiles(c, id, t.tiles, t.off.includes(uid) ? t.off.filter((k) => k !== uid) : [...t.off, uid]) : c;
}
/** One place up or down among the tiles that exist here; ones that are missing right now stay where they are. */
export function moveTile(c: TopicConfig, id: string, uid: string, step: -1 | 1, there: (uid: string) => boolean = () => true): TopicConfig {
  const t = topicOf(c, id);
  if (!t) return c;
  const known = t.tiles.filter(there);
  const other = known[known.indexOf(uid) + step];
  if (!known.includes(uid) || other === undefined) return c;
  return setTiles(c, id, t.tiles.map((k) => (k === uid ? other : k === other ? uid : k)), t.off);
}
/** Back to the ready-made tiles. Whether the topic is shown is another decision and stays. */
export const resetTopic = (c: TopicConfig, id: string): TopicConfig => (isTemplateId(id) ? change(c, id, { tiles: undefined, off: undefined }) : c);

export const newTopicId = (): string => `t:${[...crypto.getRandomValues(new Uint8Array(8))].map((b) => b.toString(16).padStart(2, '0')).join('')}`;
export const ownTopics = (c: TopicConfig): Topic[] => allTopics(c).filter((t) => t.own);
export const setOwnTopic = (c: TopicConfig, id: string, patch: { name?: string; symbol?: string; photo?: string }): TopicConfig =>
  isOwnTopicId(id) ? change(c, id, { ...patch, ...(patch.name !== undefined && { name: cleanTopicName(patch.name) }) }) : c;
/** Removes the topic and its references; the tiles themselves belong to the person and stay. */
export const deleteTopic = (c: TopicConfig, id: string): TopicConfig => (isOwnTopicId(id) ? { ...c, topics: c.topics.filter((t) => t.id !== id) } : c);

/** A changed sentence gives its tile a new ID; the place in every topic stays. */
export function replaceTile(c: TopicConfig, before: string, after: string): TopicConfig {
  const at = (list?: string[]) => list && unique(list.map((k) => (k === before ? after : k)));
  return { ...c, topics: c.topics.map((t) => (t.tiles?.includes(before) ? { ...t, tiles: at(t.tiles), ...(t.off && { off: at(t.off) }) } : t)) };
}

export type Places = { id: string; index: number; off: boolean }[];
export const placesOf = (c: TopicConfig, uid: string): Places =>
  c.topics.flatMap((t) => (t.tiles?.includes(uid) ? [{ id: t.id, index: t.tiles.indexOf(uid), off: Boolean(t.off?.includes(uid)) }] : []));
/** The tile was deleted: no topic may keep a reference to it. */
export const forgetTile = (c: TopicConfig, uid: string): TopicConfig => placesOf(c, uid).reduce((o, p) => removeTile(o, p.id, uid), c);
/** “Undo” after deleting. Topics that are gone meanwhile stay gone. */
export const putBack = (c: TopicConfig, uid: string, places: Places): TopicConfig =>
  places.reduce((o, { id, index, off }) => {
    const t = topicOf(o, id);
    if (!t || (t.own && !stored(o, id)) || t.tiles.includes(uid)) return o;
    return setTiles(o, id, [...t.tiles.slice(0, index), uid, ...t.tiles.slice(index)], off ? [...t.off, uid] : t.off);
  }, c);

/** Shows exactly these ready-made topics. Own topics, tiles and their order are none of its business. */
export const applySelection = (c: TopicConfig, visible: readonly string[]): TopicConfig => TEMPLATE_IDS.reduce((o, id) => setVisible(o, id, visible.includes(id)), c);

/** “Delete my own data”: own topics and own tiles in the others. Which ready-made topics are shown is a setting and stays, like the order of the home page. */
export function withoutOwn(c: TopicConfig, isOwnTile: (uid: string) => boolean): TopicConfig {
  const rest = { ...c, topics: c.topics.filter((t) => !isOwnTopicId(t.id)) };
  return unique(rest.topics.flatMap((t) => t.tiles ?? []).filter(isOwnTile)).reduce(forgetTile, rest);
}

/**
 * A backup is loaded: its topics apply as they were saved, including ready-made ones it left unchanged. Own topics that only
 * exist on this device are kept behind them; nothing is deleted without a word.
 */
export function mergeTopics(local: TopicConfig, file: TopicConfig): TopicConfig {
  const inFile = new Set(file.topics.map((t) => t.id));
  return { v: 1, topics: [...file.topics, ...local.topics.filter((t) => isOwnTopicId(t.id) && !inFile.has(t.id))] };
}

const key = (t: StoredTopic | undefined) => (t ? JSON.stringify([t.on, t.name, t.symbol, t.photo, t.tiles, t.off]) : '');
export const sameTopics = (a: TopicConfig, b: TopicConfig): boolean =>
  same(a.topics.filter((t) => isOwnTopicId(t.id)).map((t) => t.id), b.topics.filter((t) => isOwnTopicId(t.id)).map((t) => t.id)) &&
  unique([...a.topics, ...b.topics].map((t) => t.id)).every((id) => key(stored(a, id)) === key(stored(b, id)));

/**
 * Saves a draft although another window has stored something meanwhile: only the topics changed in the draft are written.
 * `conflict`: both changed the same topic; then nothing may be written before the person has been told.
 */
export function rebase(base: TopicConfig, draft: TopicConfig, latest: TopicConfig): { config: TopicConfig; conflict: boolean } {
  let config = latest;
  let conflict = false;
  for (const id of unique([...base.topics, ...draft.topics].map((t) => t.id))) {
    const [was, mine, now] = [key(stored(base, id)), key(stored(draft, id)), key(stored(latest, id))];
    if (mine === was || mine === now) continue;
    if (now !== was) conflict = true;
    const t = stored(draft, id);
    config = !t ? { ...config, topics: config.topics.filter((x) => x.id !== id) } : stored(config, id) ? { ...config, topics: config.topics.map((x) => (x.id === id ? t : x)) } : { ...config, topics: [...config.topics, t] };
  }
  return { config, conflict };
}
