import { describe, expect, it } from 'vitest';
import { LANGUAGES } from '../bases';
import { buildBackup } from '../backup';
import { DATA_TEXTS } from '../data-texts';
import { readTiles, buildTiles, TILES_KIND, TILES_MAX, type SharedTile } from '../tile-share';
import { TILE_SHARE_TEXTS } from '../tile-share-texts';

const JPEG = 'data:image/jpeg;base64,/9j/AAAA';
const WAV = 'data:audio/wav;base64,UklGRgAA';
const symbols = new Set(['hilfe', 'danke']);
const read = (tiles: unknown, more: object = {}) => readTiles(JSON.stringify({ kind: TILES_KIND, version: 1, tiles, ...more }), symbols);
const photo = (id = 'a-1') => ({ id, created: 1, image: JPEG });

describe('Passing on tiles: file', () => {
  it('returns sentence, word, picture, photo and recording unchanged', () => {
    const tiles: SharedTile[] = [
      { text: 'Mein Hund', word: 'Bello', photo: photo(), recording: WAV },
      { text: 'Ich gehe in den Garten.', word: 'Garten', symbol: 'danke' },
    ];
    expect(readTiles(JSON.stringify(buildTiles(tiles)), symbols)).toEqual({ result: 'tiles', tiles, damaged: false });
  });

  it('carries nothing but tiles, whatever else the file claims', () => {
    const r = read([{ text: 'A.', order: 1, uid: 'x' }], { karte: { name: 'X' }, ordnung: { tafel: {} }, darstellung: 'dunkel' });
    expect(r).toEqual({ result: 'tiles', tiles: [{ text: 'A.' }], damaged: false });
  });

  it('tells a backup, a newer version and a foreign file apart', () => {
    expect(readTiles(JSON.stringify(buildBackup(['A.'], [])), symbols).result).toBe('backup');
    expect(read([{ text: 'A.' }], { version: 2 }).result).toBe('newer');
    for (const text of ['', '{', 'null', '[]', '"x"', '{"kind":"other","version":1,"tiles":[]}']) expect(readTiles(text, symbols).result, text).toBe('wrong');
    for (const tiles of [undefined, {}, [], [null, 3, {}]]) expect(read(tiles).result).toBe('wrong');
    expect(read([{ text: 'A.' }], { version: '1' }).result).toBe('wrong');
  });

  it('refuses manipulated photos, identifiers and recordings and says so', () => {
    for (const bad of [
      { ...photo(), image: 'data:image/svg+xml;base64,PHN2Zz4=' },
      { ...photo(), image: 'https://example.com/a.jpg' },
      { ...photo(), image: `data:image/jpeg;base64,${'A'.repeat(4_000_001)}` },
      { ...photo(), image: 'data:image/jpeg;base64,AAAAA' },
      { ...photo(), id: '<img>' },
      { ...photo(), created: 'now' },
      'x',
    ])
      expect(read([{ text: 'A', photo: bad }, { text: 'B.' }])).toEqual({ result: 'tiles', tiles: [{ text: 'B.' }], damaged: true });
    expect(read([{ text: 'A.', recording: 'data:text/html;base64,UklGRgAA' }])).toEqual({ result: 'tiles', tiles: [{ text: 'A.' }], damaged: true });
  });

  it('shortens texts, drops unknown pictures and repeated tiles', () => {
    const r = read([{ text: `  a\n${'b'.repeat(300)}`, word: 'w'.repeat(99), symbol: '../x' }, { text: 'A.' }, { text: 'A. ' }]);
    if (r.result !== 'tiles') throw new Error(r.result);
    expect(r.tiles).toHaveLength(2);
    expect(r.tiles[0].text).toHaveLength(200);
    expect(r.tiles[0].word).toHaveLength(30);
    expect(r.tiles[0].symbol).toBeUndefined();
  });

  it('reads no more tiles than a board can hold', () => {
    const r = read(Array.from({ length: 200 }, (_, i) => ({ text: `Satz ${i}.` })));
    if (r.result !== 'tiles') throw new Error(r.result);
    expect(r.tiles).toHaveLength(TILES_MAX);
    expect(r.damaged).toBe(true);
  });
});

describe('Passing on tiles: texts', () => {
  it.each(LANGUAGES)('names the buttons exactly as they are labelled (%s)', (language) => {
    const s = TILE_SHARE_TEXTS[language];
    expect(s.created).toContain(s.add);
    expect(s.created).toMatch(/\{settings\}.*\{myData\}/);
    expect(s.isBackup).toContain(DATA_TEXTS[language].restore);
    expect(s.isBackup).toContain(s.give);
    expect(s.added).toContain('{n}');
    for (const text of Object.values(s)) expect(text.trim()).not.toBe('');
  });
});
