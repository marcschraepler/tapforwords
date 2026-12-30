import { describe, expect, it } from 'vitest';
import { buildBackup, readBackup } from '../backup';
import { allTopics, loadTopics, mergeTopics, NO_TOPICS, orderOf, setOwnTopic, setVisible, swapTopics, withOrder, type TopicConfig } from '../topics';

const TOPICS: TopicConfig = {
  v: 1,
  topics: [
    { id: 'travel', on: false },
    { id: 'home', tiles: ['traurig', 's:1a2b', 'freude'], off: ['freude'] },
    { id: 't:garten', name: 'Mein Garten', symbol: 'thema', tiles: ['durst', 'f:9z'] },
  ],
};
const withTopics = (topics?: TopicConfig) => buildBackup([], [], {}, new Date(), undefined, {}, undefined, 'standard', 'system', {}, {}, topics);

describe('Topics in the backup', () => {
  it('come back complete: visibility, tiles, order and hidden tiles', () => {
    expect(readBackup(JSON.stringify(withTopics(TOPICS)))!.themen).toEqual(withOrder(TOPICS));
  });

  it('are left out if nothing was ever changed, so that loading does not touch the other device', () => {
    expect(withTopics()).not.toHaveProperty('themen');
    expect(readBackup(JSON.stringify(withTopics()))).not.toHaveProperty('themen');
  });

  it('that were set back to the standard are something else than no topics', () => {
    expect(readBackup(JSON.stringify(withTopics(NO_TOPICS)))!.themen).toEqual(withOrder(NO_TOPICS));
  });

  it('that are damaged do not count and do not prevent loading the rest', () => {
    for (const broken of [null, 7, 'x', [], {}, { topics: 'x' }]) {
      const read = readBackup(JSON.stringify({ ...withTopics(), saetze: ['Moin!'], themen: broken }))!;
      expect(read.saetze).toEqual(['Moin!']);
      expect(read).not.toHaveProperty('themen');
    }
    const partly = readBackup(JSON.stringify({ ...withTopics(), themen: { v: 1, topics: [null, { id: '<b>' }, TOPICS.topics[0]] } }))!;
    expect(partly.themen!.topics).toEqual([TOPICS.topics[0]]);
  });

  it('keep the photo of an own topic; a damaged one falls back to the symbol and is reported', () => {
    const photo = 'data:image/jpeg;base64,/9j/4AAQ';
    const withPhoto = (value: unknown) => readBackup(JSON.stringify({ ...withTopics(), themen: { v: 1, topics: [{ ...TOPICS.topics[2], photo: value }] } }))!;
    expect(withPhoto(photo).themen!.topics).toEqual([{ ...TOPICS.topics[2], photo }]);
    expect(withPhoto(photo)).not.toHaveProperty('fotosFehlen');
    for (const broken of ['https://example.org/x.jpg', 'data:text/html;base64,AAAA', `data:image/png;base64,${'A'.repeat(300_000)}`, 7]) {
      expect(withPhoto(broken).themen!.topics).toEqual([TOPICS.topics[2]]);
      expect(withPhoto(broken).fotosFehlen).toBe(true);
    }
  });

  it('of a newer version keep tiles and topics that are unknown here', () => {
    const newer: TopicConfig = { v: 1, topics: [{ id: 'neues-thema', on: true }, { id: 'home', tiles: ['traurig', 'neu-in-version-9'] }] };
    expect(readBackup(JSON.stringify(withTopics(newer)))!.themen).toEqual(withOrder(newer));
  });

  it('merge with those of the device: own topics that the file does not know stay', () => {
    const local: TopicConfig = { v: 1, topics: [{ id: 'doctor', on: false }, { id: 't:enkel', name: 'Enkel', symbol: 'freude', tiles: ['freude'] }] };
    expect(mergeTopics(local, TOPICS).topics.map((t) => t.id)).toEqual(['travel', 'home', 't:garten', 't:enkel']);
    expect(mergeTopics(mergeTopics(local, TOPICS), TOPICS)).toEqual(mergeTopics(local, TOPICS));
  });

  const enkel = swapTopics(setOwnTopic(NO_TOPICS, 't:enkel', { name: 'Enkel' }), 't:enkel', 'hospital');
  const throughFile = (c: TopicConfig) => readBackup(JSON.stringify(withTopics(c)))!.themen!;

  it('bring the order back, on a new device as well as on one that was sorted differently', () => {
    const saved = swapTopics(swapTopics(TOPICS, 't:garten', 'hospital'), 'travel', 'doctor');
    for (const device of [NO_TOPICS, swapTopics(NO_TOPICS, 'food', 'hospital')]) expect(orderOf(mergeTopics(device, throughFile(saved)))).toEqual(orderOf(saved));
    expect(orderOf(mergeTopics(enkel, throughFile(saved)))).toEqual([...orderOf(saved), 't:enkel']);
  });

  it('from before topics could be sorted leave the order of the device alone; new ones with the standard order bring it back', () => {
    const device = swapTopics(enkel, 'food', 'hospital');
    const older = readBackup(JSON.stringify({ ...withTopics(), themen: TOPICS }))!.themen!;
    expect(older).not.toHaveProperty('order');
    expect(orderOf(mergeTopics(device, older))).toEqual([...orderOf(device), 't:garten']);
    expect(orderOf(mergeTopics(device, throughFile(TOPICS)))).toEqual([...orderOf(TOPICS), 't:enkel']);
    expect(orderOf(mergeTopics(device, throughFile(setVisible(NO_TOPICS, 'food', true))))).toEqual([...orderOf(NO_TOPICS), 't:enkel']);
  });

  it('from before topics could be sorted keep the order of own topics on a device that was never sorted either', () => {
    const own = (...ids: string[]): TopicConfig => ({ v: 1, topics: ids.map((id) => ({ id: `t:${id}`, name: id, symbol: 'thema', tiles: ['durst'] })) });
    const older = (c: TopicConfig) => readBackup(JSON.stringify({ ...withTopics(), themen: c }))!.themen!;
    const device = own('a', 'b', 'c');
    const merged = mergeTopics(device, older(own('x', 'c', 'a', 'y')));
    expect(orderOf(merged)).toEqual([...orderOf(device), 't:x', 't:y']);
    expect(loadTopics(JSON.stringify(merged))).toEqual(merged);
    // Loading it again changes nothing.
    expect(mergeTopics(merged, older(own('x', 'c', 'a', 'y')))).toEqual({ ...merged, topics: expect.arrayContaining(merged.topics) });
    // A new device takes the order of the file.
    expect(orderOf(mergeTopics(NO_TOPICS, older(own('x', 'a'))))).toEqual([...orderOf(NO_TOPICS), 't:x', 't:a']);
    // Only settings of ready-made topics: nothing is pinned without need.
    expect(mergeTopics(NO_TOPICS, older(setVisible(NO_TOPICS, 'food', true)))).not.toHaveProperty('order');
  });

  it('with a damaged order keep everything else', () => {
    for (const order of [7, 'x', {}, [], [null, 3, '<b>']]) {
      const read = readBackup(JSON.stringify({ ...withTopics(), themen: { ...TOPICS, order } }))!.themen!;
      expect(read).toEqual(TOPICS);
      expect(allTopics(read)).toHaveLength(11);
    }
  });
});
