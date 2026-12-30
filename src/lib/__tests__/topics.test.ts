import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { appContent, LANGUAGES } from '../app';
import { BOARD_IDS, BOARD_TILES } from '../board-ids';
import { isCustomUid } from '../board';
import {
  addTiles, allTopics, applySelection, checkTopics, deleteTopic, forgetTile, isOwnTopicId, loadTopics, mergeTopics, MORE_TOPIC_IDS, MORE_TOPIC_SYMBOLS, moveTile, newTopicId, NO_TOPICS, OWN_TOPIC_SYMBOL, ownTopics,
  placesOf, PRESET_IDS, PRESETS, putBack, rebase, removeTile, replaceTile, resetTopic, sameTopics, setOwnTopic, setTiles, setVisible, shownTiles, TEMPLATE_IDS, TEMPLATE_TILES, toggleTile, TOPIC_NAME_MAX, topicOf, withoutOwn, type TopicConfig,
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
    const edited = moveTile(NO_TOPICS, 'home', 'angst', -1);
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

  it('moves one place and steps over tiles that are missing right now', () => {
    const c = setTiles(NO_TOPICS, garden, ['freude', 'f:laedt-noch', 'angst'], []);
    const there = (k: string) => k !== 'f:laedt-noch';
    expect(topicOf(moveTile(c, garden, 'angst', -1, there), garden)!.tiles).toEqual(['angst', 'f:laedt-noch', 'freude']);
    expect(moveTile(c, garden, 'freude', -1, there)).toBe(c);
    expect(moveTile(c, garden, 'angst', 1, there)).toBe(c);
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
    const before = setVisible(moveTile(setVisible(setOwnTopic(withGarden(), 't:still', { name: 'Ruhe' }), 't:still', false), 'home', 'angst', -1), 'travel', true);
    for (const id of PRESET_IDS) {
      const after = applySelection(before, PRESETS[id]);
      expect(visible(after).filter((t) => !isOwnTopicId(t)).sort(), id).toEqual([...PRESETS[id]].sort());
      expect(ownTopics(after)).toEqual(ownTopics(before));
      for (const t of allTopics(before)) expect(topicOf(after, t.id)).toMatchObject({ tiles: t.tiles, off: t.off, edited: t.edited });
      expect(allTopics(after).map((t) => t.id)).toEqual(allTopics(before).map((t) => t.id));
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
