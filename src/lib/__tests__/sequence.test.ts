// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadBoard, loadBoardOrDefault } from '../client/inventory';
import { saveNewSentence } from '../client/custom-save';
import { STORAGE_KEYS } from '../constants';
import { DEFAULT_START_IDS } from '../library';
import { photoUid, loadOrder, sentenceUid, BOARD, type OrderEntry } from '../order';
import { buildPages, unify } from '../board';

const S = DEFAULT_START_IDS;
const X = sentenceUid('Mama');
const Y = photoUid('foto-1');
const Z = sentenceUid('Papa');
const visibleUids = (e: OrderEntry) => e.r.filter((k) => !e.aus.includes(k));
const pages = (e: OrderEntry) => buildPages(visibleUids(e));
const raw = () => localStorage.getItem(STORAGE_KEYS.ORDER);
const put = (board: object, sentences: string[] = []) => {
  localStorage.setItem(STORAGE_KEYS.ORDER, JSON.stringify({ tafel: board }));
  localStorage.setItem(STORAGE_KEYS.SENTENCES, JSON.stringify(sentences));
};

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe('migration of arrangements from the time with a separate page for own items', () => {
  it('leaves a board without own items in its order', () => {
    const e = unify({ r: [...S], aus: [] }, []);
    expect(e).toEqual({ r: [...S], aus: [], fest: true });
  });

  it('adopts the displayed sequence: the own tile stays in position seven, the gap closes', () => {
    const e = unify({ r: [...S, X], aus: [] }, [X]);
    expect(pages(e)).toEqual([S.slice(0, 6), [X, ...S.slice(6, 11)], S.slice(11, 17), S.slice(17)]);
  });

  it('keeps several own sentences and photos including hidden ones', () => {
    const e = unify({ r: [...S, X, Y, Z], aus: [S[7]!] }, [X, Z, Y], true);
    expect(pages(e).flat()).toEqual([...S.slice(0, 6), X, Y, Z, ...S.slice(6).filter((k) => k !== S[7])]);
    expect(e.aus).toEqual([S[7]]);
    expect(new Set(e.r).size).toBe(e.r.length);
    expect(e.r).toHaveLength(S.length + 3);
  });

  it('keeps a self-chosen position on page 1', () => {
    const e = unify({ r: [X, ...S], aus: [] }, [X]);
    expect(pages(e).flat()).toEqual([X, ...S]);
  });

  it.each([{}, { umbruch: S[6] }])('keeps the sequence with `fest` and discards the page break (%o)', (more) => {
    put({ r: [...S.slice(0, 6), X, ...S.slice(6)], aus: [], fest: true, ...more }, ['Mama']);
    const e = loadBoard([X], true)!;
    expect(pages(e).map((s) => s.length)).toEqual([6, 6, 6, 1]);
    expect(e).not.toHaveProperty('umbruch');
  });

  it('runs repeatedly without difference and only saves once the photos are loaded', () => {
    put({ r: [...S, X, Y], aus: [] }, ['Mama']);
    const before = raw();
    const withoutPhotos = loadBoard()!;
    expect(pages(withoutPhotos).flat().slice(6, 8)).toEqual([X, Y]);
    expect(raw()).toBe(before);
    const withValue = loadBoard([X, Y], true)!;
    expect(withValue).toEqual(withoutPhotos);
    const stored = raw();
    expect(loadOrder(stored)[BOARD]).toEqual(withValue);
    expect(loadBoard([X, Y], true)).toEqual(withValue);
    expect(raw()).toBe(stored);
  });

  it('places a photo without a stored position only when it loads', () => {
    put({ r: [...S], aus: [] });
    expect(pages(loadBoard([Y], true)!).flat()[6]).toBe(Y);
  });

  it('shows the sequence even if the browser refuses to save', () => {
    put({ r: [...S, X], aus: [] }, ['Mama']);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('full');
    });
    expect(pages(loadBoard([X], true)!).flat()[6]).toBe(X);
    expect(saveNewSentence('Papa', ['Mama'])).toBe('nicht-gespeichert');
  });
});

describe('new tiles', () => {
  it('are at the end and stay there after reloading', () => {
    const texts: string[] = [];
    let before = pages(loadBoardOrDefault([])).flat();
    for (const sentence of ['Mama', 'Papa', 'Oma']) {
      expect(saveNewSentence(sentence, texts)).toBe('gespeichert');
      texts.push(sentence);
      const now = pages(loadBoard(texts.map(sentenceUid), true)!).flat();
      expect(now).toEqual([...before, sentenceUid(sentence)]);
      before = now;
    }
  });

  it('is at the end after the migration', () => {
    put({ r: [...S, X], aus: [] }, ['Mama']);
    saveNewSentence('Papa', ['Mama']);
    const flat = pages(loadBoard([X, Z], true)!).flat();
    expect(flat[6]).toBe(X);
    expect(flat.at(-1)).toBe(Z);
  });
});
