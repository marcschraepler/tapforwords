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

/** Their order applies until somebody sorts the topics; new ones go to the end. */
export const TEMPLATE_IDS: readonly TemplateId[] = [...BOARD_IDS, ...MORE_TOPIC_IDS];

/**
 * The topics that existed when topics could not be sorted yet. Settings without an order show them first, then the own topics.
 * Never change this list: a topic added later belongs behind the own ones, or it would move what people have learned.
 */
const FIRST_TEMPLATE_IDS: readonly string[] = ['hospital', 'doctor', 'pharmacy', 'office', 'home', 'travel', 'conversation', 'food', 'leisure', 'feelings'];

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
  topics: StoredTopic[];
  /**
   * IDs of all topics, ready-made and own ones mixed, in the order the person has chosen. Missing: nobody has sorted them
   * yet; the first ready-made ones come first, then the own ones as they stand in `topics`, then ready-made ones added later.
   */
  order?: string[];
}

export interface Topic {
  id: string;
  own: boolean;
  visible: boolean;
  /** The list of tiles differs from the ready-made topic. */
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

const TOPIC_ID = /^[a-z][a-z0-9:-]{0,39}$/;
/** Nothing usable counts like an order that was never set. */
function checkOrder(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const ids = unique(value.filter((id): id is string => typeof id === 'string' && TOPIC_ID.test(id))).slice(0, 2 * STORED_MAX);
  return ids.length > 0 ? ids : undefined;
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
  const order = checkOrder((data as { order?: unknown } | null | undefined)?.order);
  for (const x of raw) {
    if (topics.length >= STORED_MAX) break;
    if (!x || typeof x !== 'object') continue;
    const { id, on, name, symbol, photo, tiles, off } = x as Record<string, unknown>;
    if (typeof id !== 'string' || !TOPIC_ID.test(id) || topics.some((t) => t.id === id)) continue;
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
  return { v: 1, topics, ...(order && { order }) };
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

/** Every place in the order, also those of topics only a newer version knows. Topics without a place go to the end, deleted ones have none. */
const sequence = (c: TopicConfig): string[] => {
  const own = c.topics.map((t) => t.id).filter(isOwnTopicId);
  return unique([...(c.order ?? []), ...FIRST_TEMPLATE_IDS, ...own, ...TEMPLATE_IDS]).filter((id) => !isOwnTopicId(id) || own.includes(id));
};
/** The one order of all topics, for “My topics” and “More words” alike. */
export const orderOf = (c: TopicConfig): string[] => sequence(c).filter((id) => isTemplateId(id) || isOwnTopicId(id));
export const allTopics = (c: TopicConfig): Topic[] => orderOf(c).map((id) => build(id, stored(c, id)));
export const topicOf = (c: TopicConfig, id: string): Topic | undefined => allTopics(c).find((t) => t.id === id);

/** Its public board would show something else than the person has chosen: other tiles, or other words or pictures on them. */
export const isPersonal = (t: Topic, changedTiles: readonly string[]): boolean => t.edited || t.tiles.some((k) => changedTiles.includes(k));

/** What a board shows. `there` leaves out tiles that do not exist on this device (yet). */
export const shownTiles = (t: Topic, there: (uid: string) => boolean = () => true): string[] => t.tiles.filter((k) => !t.off.includes(k) && there(k));

/** The one way to change a topic; own topics that do not exist yet go to the end. */
function change(c: TopicConfig, id: string, patch: Partial<StoredTopic>): TopicConfig {
  const before = stored(c, id);
  const after = compact({ ...before, ...patch, id });
  if (!before) return after ? { ...c, topics: [...c.topics, after] } : c;
  return { ...c, topics: c.topics.flatMap((t) => (t.id !== id ? [t] : after ? [after] : [])) };
}

/** Puts a topic in the place of another one; those in between move up or down by one. */
export function moveTopic(c: TopicConfig, id: string, target: string): TopicConfig {
  const order = sequence(c);
  const to = order.indexOf(target);
  if (id === target || to < 0 || !order.includes(id)) return c;
  const rest = order.filter((k) => k !== id);
  return { ...c, order: [...rest.slice(0, to), id, ...rest.slice(to)] };
}
export function swapTopics(c: TopicConfig, a: string, b: string): TopicConfig {
  const order = sequence(c);
  if (a === b || !order.includes(a) || !order.includes(b)) return c;
  return { ...c, order: order.map((k) => (k === a ? b : k === b ? a : k)) };
}
/** For a backup: says in which order the topics stand even if nobody has sorted them, unlike a backup from before topics could be sorted. */
export const withOrder = (c: TopicConfig): TopicConfig => ({ ...c, order: sequence(c) });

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
  isOwnTopicId(id) ? change(stored(c, id) ? c : { ...c, order: [...sequence(c), id] }, id, { ...patch, ...(patch.name !== undefined && { name: cleanTopicName(patch.name) }) }) : c;
const withoutTopics = (c: TopicConfig, gone: (id: string) => boolean): TopicConfig => ({ ...c, topics: c.topics.filter((t) => !gone(t.id)), ...(c.order && { order: c.order.filter((id) => !gone(id)) }) });
/** Removes the topic and its references; the tiles themselves belong to the person and stay. */
export const deleteTopic = (c: TopicConfig, id: string): TopicConfig => (isOwnTopicId(id) ? withoutTopics(c, (k) => k === id) : c);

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

/** “Delete my own data”: own topics and own tiles in the others. Which ready-made topics are shown and in which order is a setting and stays, like the order of the home page. */
export function withoutOwn(c: TopicConfig, isOwnTile: (uid: string) => boolean): TopicConfig {
  const rest = withoutTopics(c, isOwnTopicId);
  return unique(rest.topics.flatMap((t) => t.tiles ?? []).filter(isOwnTile)).reduce(forgetTile, rest);
}

/**
 * A backup is loaded: its topics apply as they were saved, including ready-made ones it left unchanged. Own topics that only
 * exist on this device are kept behind them; nothing is deleted without a word. A file from before topics could be sorted says
 * nothing about their order, so the one of this device stays, sorted or not, and its new topics go to the end.
 */
export function mergeTopics(local: TopicConfig, file: TopicConfig): TopicConfig {
  const inFile = new Set(file.topics.map((t) => t.id));
  const topics = [...file.topics, ...local.topics.filter((t) => isOwnTopicId(t.id) && !inFile.has(t.id))];
  const order = file.order ?? (local.order || local.topics.some((t) => isOwnTopicId(t.id)) ? sequence(local) : undefined);
  return order ? withOrder({ v: 1, topics, order }) : { v: 1, topics };
}

const key = (t: StoredTopic | undefined) => (t ? JSON.stringify([t.on, t.name, t.symbol, t.photo, t.tiles, t.off]) : '');
export const sameTopics = (a: TopicConfig, b: TopicConfig): boolean =>
  same(orderOf(a), orderOf(b)) &&
  unique([...a.topics, ...b.topics].map((t) => t.id)).every((id) => key(stored(a, id)) === key(stored(b, id)));

/**
 * Saves a draft although another window has stored something meanwhile: only what was changed in the draft is written.
 * `conflict`: both changed the same topic, or both sorted the topics differently; then nothing may be written before the person has been told.
 */
export function rebase(base: TopicConfig, draft: TopicConfig, latest: TopicConfig): { config: TopicConfig; conflict: boolean } {
  let config = latest;
  let conflict = false;
  const added = (c: TopicConfig) => sequence(c).filter((id) => !sequence(base).includes(id));
  /** New topics at the end and deleted ones are no sorting. */
  const sorted = (c: TopicConfig) => !same(sequence(c), [...sequence(base).filter((id) => sequence(c).includes(id)), ...added(c)]);
  if (sorted(draft)) {
    const both = (c: TopicConfig, other: TopicConfig) => sequence(c).filter((id) => sequence(other).includes(id));
    conflict = sorted(latest) && !same(both(draft, latest), both(latest, draft));
    config = { ...latest, order: [...sequence(draft), ...added(latest)] };
  } else if (latest.order || draft.order) config = { ...latest, order: [...sequence(latest), ...added(draft)] };
  for (const id of unique([...base.topics, ...draft.topics].map((t) => t.id))) {
    const [was, mine, now] = [key(stored(base, id)), key(stored(draft, id)), key(stored(latest, id))];
    if (mine === was || mine === now) continue;
    if (now !== was) conflict = true;
    const t = stored(draft, id);
    config = !t ? { ...config, topics: config.topics.filter((x) => x.id !== id) } : stored(config, id) ? { ...config, topics: config.topics.map((x) => (x.id === id ? t : x)) } : { ...config, topics: [...config.topics, t] };
  }
  // A topic without an entry is a deleted own one or a ready-made one back in its original state; only the first loses its place.
  return { config: { ...config, ...(config.order && { order: sequence(config) }) }, conflict };
}
