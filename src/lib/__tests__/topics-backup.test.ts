import { describe, expect, it } from 'vitest';
import { buildBackup, readBackup } from '../backup';
import { mergeTopics, NO_TOPICS, type TopicConfig } from '../topics';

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
    expect(readBackup(JSON.stringify(withTopics(TOPICS)))!.themen).toEqual(TOPICS);
  });

  it('are left out if nothing was ever changed, so that loading does not touch the other device', () => {
    expect(withTopics()).not.toHaveProperty('themen');
    expect(readBackup(JSON.stringify(withTopics()))).not.toHaveProperty('themen');
  });

  it('that were set back to the standard are something else than no topics', () => {
    expect(readBackup(JSON.stringify(withTopics(NO_TOPICS)))!.themen).toEqual(NO_TOPICS);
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
    expect(readBackup(JSON.stringify(withTopics(newer)))!.themen).toEqual(newer);
  });

  it('merge with those of the device: own topics that the file does not know stay', () => {
    const local: TopicConfig = { v: 1, topics: [{ id: 'doctor', on: false }, { id: 't:enkel', name: 'Enkel', symbol: 'freude', tiles: ['freude'] }] };
    expect(mergeTopics(local, TOPICS).topics.map((t) => t.id)).toEqual(['travel', 'home', 't:garten', 't:enkel']);
    expect(mergeTopics(mergeTopics(local, TOPICS), TOPICS)).toEqual(mergeTopics(local, TOPICS));
  });
});
