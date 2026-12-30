import { describe, expect, it, vi } from 'vitest';
import { existsSync } from 'node:fs';
import { appContent, LANGUAGES } from '../app';
import { BOARD_IDS, BOARD_TILES } from '../board-ids';
import { isCustomUid } from '../board';
import {
  addTiles, allTopics, applySelection, checkTopics, deleteTopic, forgetTile, isOwnTopicId, loadTopics, isPersonal, mergeTopics, MORE_TOPIC_IDS, MORE_TOPIC_SYMBOLS, newTopicId, NO_TOPICS, orderOf, OWN_TOPIC_SYMBOL, ownTopics,
  placesOf, PRESET_IDS, PRESETS, putBack, rebase, removeTile, replaceTile, resetTopic, sameTopics, setOwnTopic, setTiles, setVisible, shownTiles, swapTiles, swapTopics, TEMPLATE_IDS, TEMPLATE_TILES, toggleTile, TOPIC_NAME_MAX, topicOf, withoutOwn, type TopicConfig,
} from '../topics';
import { TOPIC_TEXTS } from '../topic-texts';

const visible = (c: TopicConfig) => allTopics(c).filter((t) => t.visible).map((t) => t.id);
const again = (c: TopicConfig) => loadTopics(JSON.stringify(c));
const garden = 't:garden';
const withGarden = (c: TopicConfig = NO_TOPICS) => addTiles(setOwnTopic(c, garden, { name: 'Mein Garten' }), garden, ['s:tomaten', 'schoen', 'vorlage-spazieren']);

describe('topics: what is there without any choice', () => {
  it('shows the six known topics in their order and hides the new ones', () => {
    expect(visible(NO_TOPICS)).toEqual(['hospital', 'doctor', 'pharmacy', 'office', 'home', 'travel']);
    expect(allTopics(NO_TOPICS).map((t) => t.id)).toEqual([...BOARD_IDS, ...MORE_TOPIC_IDS]);
    for (const id of BOARD_IDS) expect(topicOf(NO_TOPICS, id)).toMatchObject({ edited: false, own: false, tiles: BOARD_TILES[id], off: [] });
  });

  it('only refers to tiles and pictures that exist, in every language, and never twice', () => {
    for (const language of LANGUAGES) {
      const ids = appContent(language).library.phrases.map((p) => p.id);
      for (const id of TEMPLATE_IDS) {
        expect(TEMPLATE_TILES[id].filter((k) => !ids.includes(k)), `${language} ${id}`).toEqual([]);
        expect(new Set(TEMPLATE_TILES[id]).size).toBe(TEMPLATE_TILES[id].length);
      }
      expect(Object.keys(TOPIC_TEXTS[language]).sort()).toEqual(Object.keys(TOPIC_TEXTS.de).sort());
    }
    for (const s of [...Object.values(MORE_TOPIC_SYMBOLS), OWN_TOPIC_SYMBOL]) expect(existsSync(`public/sprechhilfe-bilder/kacheln/${s}.webp`), s).toBe(true);
  });

  it('works with nothing, damaged or foreign data in storage', () => {
    for (const raw of [null, '', 'kein json', '[]', '3', 'null', '{"topics":3}', '{"topics":[null,3,{},{"id":7},{"id":"<b>"}]}']) expect(loadTopics(raw), String(raw)).toEqual(NO_TOPICS);
  });

  it('repairs single damaged fields without losing the topic', () => {
    const c = checkTopics({ topics: [{ id: garden, name: `  Mein\n Garten ${'x'.repeat(80)}`, symbol: '../boese', tiles: ['schoen', 3, '', 'schoen', null], off: ['weg'] }, { id: garden, name: 'zweimal' }, { id: 'home', on: 'nein', tiles: 'x' }] });
    expect(c.topics).toHaveLength(1);
    expect(topicOf(c, garden)).toMatchObject({ symbol: OWN_TOPIC_SYMBOL, tiles: ['schoen'], off: [], visible: true });
    expect([...topicOf(c, garden)!.name!].length).toBeLessThanOrEqual(TOPIC_NAME_MAX);
  });

  it('keeps topics and tiles of a newer version, without showing what it does not know', () => {
    const c = checkTopics({ topics: [{ id: 'music', on: true, tiles: ['neu'] }, { id: 'home', tiles: ['freude', 'gibt-es-noch-nicht'] }] });
    expect(allTopics(c).map((t) => t.id)).not.toContain('music');
    const later = again(setVisible(c, 'doctor', false));
    expect(later.topics.find((t) => t.id === 'music')).toEqual({ id: 'music', on: true, tiles: ['neu'] });
    expect(topicOf(later, 'home')!.tiles).toEqual(['freude', 'gibt-es-noch-nicht']);
    expect(shownTiles(topicOf(later, 'home')!, (k) => k === 'freude')).toEqual(['freude']);
  });
});

describe('topics: changes', () => {
  it('hides and shows a topic without touching its tiles, its place or the others, and leaves no trace', () => {
    const edited = swapTiles(NO_TOPICS, 'home', 'angst', 'freude');
    const hidden = setVisible(edited, 'home', false);
    expect(visible(hidden)).toEqual(['hospital', 'doctor', 'pharmacy', 'office', 'travel']);
    const back = setVisible(hidden, 'home', true);
    expect(visible(back)).toEqual([...BOARD_IDS]);
    expect(topicOf(back, 'home')!.tiles).toEqual(topicOf(edited, 'home')!.tiles);
    expect(setVisible(setVisible(NO_TOPICS, 'home', false), 'home', true)).toEqual(NO_TOPICS);
    expect(setVisible(setVisible(NO_TOPICS, 'food', true), 'food', false)).toEqual(NO_TOPICS);
  });

  it('creates, renames and deletes own topics; new ones go to the end', () => {
    let c = withGarden();
    c = setOwnTopic(c, 't:familie', { name: 'Meine Familie', symbol: 'person' });
    expect(ownTopics(c).map((t) => [t.name, t.symbol])).toEqual([['Mein Garten', OWN_TOPIC_SYMBOL], ['Meine Familie', 'person']]);
    c = again(setOwnTopic(c, garden, { name: ' Garten  und Balkon ' }));
    expect(ownTopics(c).map((t) => t.name)).toEqual(['Garten und Balkon', 'Meine Familie']);
    expect(topicOf(c, garden)!.tiles).toEqual(['s:tomaten', 'schoen', 'vorlage-spazieren']);
    expect(ownTopics(deleteTopic(c, garden)).map((t) => t.id)).toEqual(['t:familie']);
    expect(deleteTopic(c, 'home')).toBe(c);
    expect(isOwnTopicId(newTopicId())).toBe(true);
    expect(newTopicId()).not.toBe(newTopicId());
  });

  it('puts a tile into several topics, never twice into one, always at the end', () => {
    let c = addTiles(withGarden(), 'home', ['s:tomaten', 'freude', 's:tomaten']);
    expect(topicOf(c, 'home')!.tiles).toEqual([...BOARD_TILES.home, 's:tomaten']);
    c = removeTile(c, 'home', 's:tomaten');
    expect(topicOf(c, 'home')!.edited).toBe(false);
    expect(topicOf(c, garden)!.tiles).toContain('s:tomaten');
  });

  it('hides a tile in one topic only and shows it again in the same place', () => {
    const off = toggleTile(NO_TOPICS, 'home', 'angst');
    expect(shownTiles(topicOf(off, 'home')!)).toEqual(BOARD_TILES.home.filter((k) => k !== 'angst'));
    expect(topicOf(off, 'home')!.edited).toBe(true);
    expect(toggleTile(again(off), 'home', 'angst')).toEqual(NO_TOPICS);
  });

  it('swaps exactly two tiles over any distance; hidden and missing ones keep their place', () => {
    const c = setTiles(NO_TOPICS, garden, ['freude', 'f:laedt-noch', 'hunger', 'angst', 's:neu-in-version-9'], ['hunger', 'angst']);
    const swapped = swapTiles(c, garden, 'angst', 'freude');
    expect(topicOf(swapped, garden)).toMatchObject({ tiles: ['angst', 'f:laedt-noch', 'hunger', 'freude', 's:neu-in-version-9'], off: ['angst', 'hunger'] });
    expect(sameTopics(swapTiles(swapped, garden, 'freude', 'angst'), c)).toBe(true);
    for (const same of [swapTiles(c, garden, 'freude', 'freude'), swapTiles(c, garden, 'freude', 'weg'), swapTiles(c, 't:weg', 'freude', 'angst')]) expect(same).toBe(c);
    expect(swapTiles(swapTiles(NO_TOPICS, 'home', 'angst', 'freude'), 'home', 'angst', 'freude')).toEqual(NO_TOPICS);
  });

  it('resets the tiles of a ready-made topic but not whether it is shown', () => {
    const c = resetTopic(addTiles(setVisible(NO_TOPICS, 'food', true), 'food', ['s:kuchen']), 'food');
    expect(topicOf(c, 'food')).toMatchObject({ visible: true, edited: false, tiles: TEMPLATE_TILES.food });
  });

  it('follows the new ID of an edited sentence in every topic, in the same place', () => {
    const c = replaceTile(toggleTile(addTiles(withGarden(), 'home', ['s:tomaten']), garden, 's:tomaten'), 's:tomaten', 's:kirschen');
    expect(topicOf(c, garden)).toMatchObject({ tiles: ['s:kirschen', 'schoen', 'vorlage-spazieren'], off: ['s:kirschen'] });
    expect(topicOf(c, 'home')!.tiles.at(-1)).toBe('s:kirschen');
  });

  it('forgets a deleted tile everywhere and puts it back exactly', () => {
    const before = toggleTile(addTiles(withGarden(), 'home', ['s:tomaten']), garden, 's:tomaten');
    const places = placesOf(before, 's:tomaten');
    const after = forgetTile(before, 's:tomaten');
    expect(JSON.stringify(after)).not.toContain('s:tomaten');
    expect(ownTopics(after)).toHaveLength(1);
    expect(sameTopics(putBack(after, 's:tomaten', places), before)).toBe(true);
    expect(ownTopics(putBack(deleteTopic(after, garden), 's:tomaten', places))).toHaveLength(0);
  });

  it('“delete my own data” keeps only which ready-made topics are shown', () => {
    const c = withoutOwn(addTiles(setVisible(withGarden(), 'travel', false), 'home', ['f:enkel', 'schoen']), isCustomUid);
    expect(ownTopics(c)).toEqual([]);
    expect(topicOf(c, 'home')!.tiles).toEqual([...BOARD_TILES.home, 'schoen']);
    expect(topicOf(c, 'travel')!.visible).toBe(false);
  });
});

describe('topics: the order', () => {
  const start = [...BOARD_IDS, ...MORE_TOPIC_IDS];
  const mixed = swapTopics(swapTopics(withGarden(), garden, 'hospital'), 'food', 'doctor');

  it('of settings from before topics could be sorted stays exactly as it was', () => {
    const before = checkTopics({ topics: [{ id: 't:b', name: 'B' }, { id: 'travel', on: false }, { id: 't:a', name: 'A' }] });
    expect(before).not.toHaveProperty('order');
    expect(orderOf(before)).toEqual([...start, 't:b', 't:a']);
    expect(orderOf(setVisible(before, 'food', true))).toEqual(orderOf(before));
  });

  it('mixes ready-made and own topics freely: two of them swap over any distance, all others stay', () => {
    expect(orderOf(mixed)).toEqual([garden, 'food', 'pharmacy', 'office', 'home', 'travel', 'conversation', 'doctor', 'leisure', 'feelings', 'hospital']);
    const swapped = swapTopics(withGarden(), garden, 'hospital');
    expect([orderOf(swapped)[0], orderOf(swapped).at(-1)]).toEqual([garden, 'hospital']);
    expect(swapTopics(swapped, 'hospital', garden).order).toEqual([...start, garden]);
    for (const c of [swapTopics(mixed, garden, garden), swapTopics(mixed, 'nope', garden), swapTopics(mixed, garden, 'nope')]) expect(c).toBe(mixed);
    expect(orderOf(again(mixed))).toEqual(orderOf(mixed));
  });

  it('a ready-made topic added in a later version goes behind the own ones, sorted or not', async () => {
    // Fixed on purpose: this list must never change, whatever is added to BOARD_IDS or MORE_TOPIC_IDS.
    const first = ['hospital', 'doctor', 'pharmacy', 'office', 'home', 'travel', 'conversation', 'food', 'leisure', 'feelings'];
    expect(TEMPLATE_IDS.slice()).toEqual(expect.arrayContaining(first));
    vi.resetModules();
    vi.doMock('../board-ids', () => ({ BOARD_IDS: ['garage', ...BOARD_IDS], BOARD_TILES: { garage: ['hilfe'], ...BOARD_TILES } }));
    try {
      const later = await import('../topics');
      expect(later.TEMPLATE_IDS[0]).toBe('garage');
      const old = later.checkTopics({ topics: [{ id: 't:b', name: 'B' }, { id: 'doctor', on: false }, { id: 't:a', name: 'A' }] });
      expect(later.orderOf(later.NO_TOPICS)).toEqual([...first, 'garage']);
      expect(later.orderOf(old)).toEqual([...first, 't:b', 't:a', 'garage']);
      expect(later.orderOf(later.checkTopics(mixed))).toEqual([...orderOf(mixed), 'garage']);
      expect(later.orderOf(later.mergeTopics(later.NO_TOPICS, old))).toEqual([...first, 't:b', 't:a', 'garage']);
      const added = later.setOwnTopic(old, 't:c', { name: 'C' });
      expect(later.orderOf(added)).toEqual([...first, 't:b', 't:a', 'garage', 't:c']);
      expect(later.rebase(old, later.setVisible(old, 'food', true), old).conflict).toBe(false);
    } finally {
      vi.doUnmock('../board-ids');
      vi.resetModules();
    }
  });

  it('is not touched by hiding, showing, renaming, a photo, other tiles, a reset or a set', () => {
    let c = setVisible(setVisible(mixed, 'food', false), 'food', true);
    c = setOwnTopic(c, garden, { name: 'Balkon', photo: 'data:image/jpeg;base64,/9j/' });
    c = resetTopic(addTiles(setVisible(c, garden, false), 'home', ['schoen']), 'home');
    for (const id of PRESET_IDS) c = applySelection(c, PRESETS[id]);
    expect(orderOf(c)).toEqual(orderOf(mixed));
    expect(orderOf(withoutOwn(mixed, isCustomUid))).toEqual(orderOf(mixed).filter((id) => id !== garden));
  });

  it('new topics go to the end, own ones as well as ready-made ones this order does not know yet', () => {
    const added = setOwnTopic(mixed, 't:neu', { name: 'Neu' });
    expect(orderOf(added)).toEqual([...orderOf(mixed), 't:neu']);
    const older = checkTopics({ ...added, order: orderOf(added).filter((id) => id !== 'feelings') });
    expect(orderOf(older)).toEqual([...orderOf(added).filter((id) => id !== 'feelings'), 'feelings']);
  });

  it('forgets deleted topics, shows none twice and keeps the place of topics from a newer version', () => {
    const gone = deleteTopic(mixed, garden);
    expect(gone.order).not.toContain(garden);
    expect(orderOf(gone)).toEqual(orderOf(mixed).filter((id) => id !== garden));
    const c = checkTopics({ topics: [{ id: 'music', on: true }], order: ['food', 'music', 'food', 't:weg', 7, '<b>', 'home'] });
    expect(orderOf(c)).toEqual(['food', 'home', ...start.filter((id) => id !== 'food' && id !== 'home')]);
    expect(swapTopics(c, 'home', 'food').order!.slice(0, 3)).toEqual(['home', 'music', 'food']);
    for (const order of [7, 'x', {}, [], [null]]) expect(checkTopics({ topics: [], order })).toEqual(NO_TOPICS);
  });

  it('counts as a change, but sorting back does not', () => {
    const moved = swapTopics(NO_TOPICS, 'food', 'hospital');
    expect(sameTopics(moved, NO_TOPICS)).toBe(false);
    expect(sameTopics(swapTopics(moved, 'food', 'leisure'), NO_TOPICS)).toBe(false);
    expect(sameTopics(swapTopics(moved, 'food', 'hospital'), NO_TOPICS)).toBe(true);
  });

  it('two windows: independent changes are combined, two different orders are a conflict', () => {
    const base = withGarden();
    const sorted = swapTopics(base, garden, 'hospital');
    const other = setVisible(setOwnTopic(deleteTopic(setOwnTopic(base, 't:x', { name: 'X' }), 't:x'), 't:neu', { name: 'Neu' }), 'doctor', false);
    for (const [draft, latest] of [[sorted, other], [other, sorted]]) {
      const { config, conflict } = rebase(base, draft, latest);
      expect(conflict).toBe(false);
      expect(orderOf(config)).toEqual([garden, ...start.slice(1), 'hospital', 't:neu']);
      expect(topicOf(config, 'doctor')!.visible).toBe(false);
    }
    const both = rebase(base, sorted, swapTopics(base, 'home', 'travel'));
    expect(both.conflict).toBe(true);
    expect(orderOf(both.config)).toEqual(orderOf(sorted));
    expect(rebase(base, sorted, sorted).conflict).toBe(false);
    expect(rebase(base, deleteTopic(base, garden), sorted).conflict).toBe(false);
    // A new topic that was swapped at once keeps that place.
    const first = swapTopics(setOwnTopic(base, 't:neu', { name: 'Neu' }), 't:neu', 'hospital');
    expect(orderOf(rebase(base, first, setVisible(base, 'food', true)).config)[0]).toBe('t:neu');
  });

  it('a ready-made topic that is back in its original state keeps its place when it is saved', () => {
    const base = setVisible(mixed, 'doctor', false);
    expect(orderOf(rebase(base, setVisible(base, 'doctor', true), base).config)).toEqual(orderOf(mixed));
  });

  it('a draft that was undone completely changes nothing another window has stored', () => {
    const latest = swapTopics(setVisible(mixed, 'doctor', false), 'leisure', 'hospital');
    const { config, conflict } = rebase(mixed, mixed, latest);
    expect(conflict).toBe(false);
    expect(sameTopics(config, latest)).toBe(true);
  });
});

describe('topics: personal tiles', () => {
  it('a changed tile makes exactly the topics personal in which it stands', () => {
    const personal = (c: TopicConfig, changed: string[]) => BOARD_IDS.filter((id) => isPersonal(topicOf(c, id)!, changed));
    expect(personal(NO_TOPICS, [])).toEqual([]);
    expect(personal(NO_TOPICS, ['traurig'])).toEqual(BOARD_IDS.filter((id) => BOARD_TILES[id].includes('traurig')));
    expect(personal(NO_TOPICS, ['traurig'])).toContain('home');
    expect(personal(swapTiles(NO_TOPICS, 'travel', BOARD_TILES.travel[1], BOARD_TILES.travel[0]), [])).toEqual(['travel']);
  });
});

describe('communication sets', () => {
  it('only name ready-made topics', () => {
    for (const id of PRESET_IDS) {
      expect(PRESETS[id].filter((t) => !TEMPLATE_IDS.includes(t)), id).toEqual([]);
      expect(new Set(PRESETS[id]).size).toBe(PRESETS[id].length);
    }
    expect(PRESETS).toEqual({
      basic: ['conversation', 'food', 'home'],
      home: ['home', 'conversation', 'food', 'leisure', 'feelings'],
      hospital: ['hospital', 'doctor', 'conversation', 'feelings'],
      out: ['travel', 'pharmacy', 'office', 'conversation'],
    });
  });

  it('change nothing but the visibility of ready-made topics', () => {
    const before = setVisible(swapTiles(setVisible(setOwnTopic(withGarden(), 't:still', { name: 'Ruhe' }), 't:still', false), 'home', 'angst', 'freude'), 'travel', true);
    for (const id of PRESET_IDS) {
      const after = applySelection(before, PRESETS[id]);
      expect(visible(after).filter((t) => !isOwnTopicId(t)).sort(), id).toEqual([...PRESETS[id]].sort());
      expect(ownTopics(after)).toEqual(ownTopics(before));
      for (const t of allTopics(before)) expect(topicOf(after, t.id)).toMatchObject({ tiles: t.tiles, off: t.off, edited: t.edited });
      expect(allTopics(after).map((t) => t.id)).toEqual(allTopics(before).map((t) => t.id));
      // Choosing it a second time must not leave an empty “Undo” step.
      expect(sameTopics(applySelection(after, PRESETS[id]), after), id).toBe(true);
    }
  });
});

describe('topics: backup and several windows', () => {
  it('a loaded backup applies as saved and keeps own topics that only exist here', () => {
    const local = setVisible(addTiles(setOwnTopic(withGarden(), 't:hier', { name: 'Nur hier' }), 'home', ['schoen']), 'doctor', false);
    const file = setVisible(setOwnTopic(NO_TOPICS, garden, { name: 'Garten aus der Datei' }), 'food', true);
    const c = mergeTopics(local, file);
    expect(ownTopics(c).map((t) => t.name)).toEqual(['Garten aus der Datei', 'Nur hier']);
    expect(visible(c)).toEqual([...BOARD_IDS, 'food', garden, 't:hier']);
    expect(topicOf(c, 'home')!.edited).toBe(false);
    expect(mergeTopics(c, file)).toEqual(c);
  });

  it('a second window: other topics are kept, the same topic is a conflict', () => {
    const base = withGarden();
    const latest = setVisible(setOwnTopic(base, 't:neu', { name: 'Aus dem anderen Fenster' }), 'doctor', false);
    const draft = addTiles(base, 'home', ['schoen']);
    const { config, conflict } = rebase(base, draft, latest);
    expect(conflict).toBe(false);
    expect(topicOf(config, 'home')!.tiles.at(-1)).toBe('schoen');
    expect(topicOf(config, 'doctor')!.visible).toBe(false);
    expect(ownTopics(config)).toHaveLength(2);
    expect(rebase(base, setVisible(base, 'home', false), addTiles(base, 'home', ['schoen'])).conflict).toBe(true);
    expect(rebase(base, setVisible(base, 'home', false), setVisible(base, 'home', false)).conflict).toBe(false);
    expect(ownTopics(rebase(base, deleteTopic(base, garden), latest).config).map((t) => t.id)).toEqual(['t:neu']);
  });
});
