import { describe, expect, it } from 'vitest';
import { DEFAULT_START_IDS } from '../library';
import { mergeStart, checkOrder, BOARD, type OrderEntry } from '../order';
import { buildPages, removeOff, replaceIn, insert, swap } from '../board';

const T: OrderEntry = { r: [...DEFAULT_START_IDS, 's:a', 's:b'], aus: [DEFAULT_START_IDS[3]!], fest: true };
const visibleUids = (e: OrderEntry) => e.r.filter((k) => !e.aus.includes(k));
const pages = (e: OrderEntry, per = 6) => buildPages(visibleUids(e), per);

describe('one sequence for all tiles', () => {
  it('fills the pages consecutively; only the last may have gaps', () => {
    expect(pages(T).map((s) => s.length)).toEqual([6, 6, 6, 1]);
    expect(buildPages([])).toEqual([]);
  });

  it('appends new items at the end without moving a tile', () => {
    let e = T;
    for (const k of ['s:c', 'f:d']) {
      const before = pages(e).flat();
      e = insert(e, k);
      expect(pages(e).flat()).toEqual([...before, k]);
    }
    expect(insert(e, 's:a')).toBe(e);
  });

  it('swaps custom and bundled tiles freely, also across pages', () => {
    const flat = pages(T).flat();
    for (let i = 0; i < flat.length; i++) {
      for (let j = i + 1; j < flat.length; j++) {
        const expected = [...flat];
        [expected[i], expected[j]] = [flat[j]!, flat[i]!];
        expect(pages(swap(T, flat[i]!, flat[j]!)).flat()).toEqual(expected);
      }
    }
  });

  it('closes gaps after hiding, deleting and replacing', () => {
    expect(pages(removeOff(T, (k) => k === 's:b')).map((s) => s.length)).toEqual([6, 6, 6]);
    expect(pages({ ...T, aus: [...T.aus, 'hilfe'] }).map((s) => s.length)).toEqual([6, 6, 6]);
    expect(pages(replaceIn(T, 's:a', 's:neu')).flat()).toContain('s:neu');
  });

  it('splits the same sequence at 4 and 2 per page', () => {
    for (const per of [4, 2]) expect(pages(T, per).flat()).toEqual(pages(T).flat());
  });

  it('reads older fields and discards them', () => {
    expect(checkOrder({ [BOARD]: { r: ['a'], aus: [], fest: 'ja' } })[BOARD]).toEqual({ r: ['a'], aus: [] });
    expect(checkOrder({ [BOARD]: { r: ['a'], aus: [], fest: true, umbruch: 'a' } })[BOARD]).toEqual({ r: ['a'], aus: [], fest: true });
    expect(checkOrder({ arzt: { r: ['a'], aus: [], fest: true } }).arzt).toEqual({ r: ['a'], aus: [] });
    expect(mergeStart({ r: ['a'], aus: [], fest: true }, { r: ['a'], aus: [], fest: true }).fest).toBe(true);
  });
});
