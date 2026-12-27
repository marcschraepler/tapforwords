// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BUNDLED_IDS } from '../board';
import { STORAGE_KEYS } from '../constants';
import { addToHome, isOnHome } from '../client/inventory';
import { HOME_TEXTS } from '../home-texts';
import { DEFAULT_START_IDS } from '../library';
import { BOARD_TEMPLATES } from '../board-templates';
import { COPY_COUNTER, LATER_IDS, NEW_DEVICE_SCRIPT, NEW_START_STORED, untouchedStart, waitingTiles } from '../new-device';
import { BOARD, loadOrder, orderStart, mergeStart } from '../order';

const SIX = ['hilfe', 'toilette', 'durst', 'schmerzen', 'verstehe', 'noch-einmal'];
const order = () => localStorage.getItem(STORAGE_KEYS.ORDER);
const open = (worker?: unknown) => {
  vi.stubGlobal('navigator', worker === undefined ? {} : { serviceWorker: worker });
  // eslint-disable-next-line @typescript-eslint/no-implied-eval
  new Function(NEW_DEVICE_SCRIPT)();
};
const visible = () => {
  const { sequence, aus } = orderStart(BUNDLED_IDS, [], loadOrder(order())[BOARD], BUNDLED_IDS.filter((k) => !DEFAULT_START_IDS.includes(k)));
  return sequence.filter((k) => !aus.has(k));
};

beforeEach(() => {
  localStorage.clear();
  vi.unstubAllGlobals();
});

describe('home page of a new device', () => {
  it('starts with six tiles; the other twelve wait without counting as hidden by somebody', () => {
    open();
    expect(visible()).toEqual(SIX);
    expect(loadOrder(order())[BOARD]?.aus).toEqual(LATER_IDS);
    expect(LATER_IDS).toHaveLength(12);
    expect(waitingTiles(loadOrder(order())[BOARD]!)).toEqual(LATER_IDS);
    expect(untouchedStart(loadOrder(order()))).toBe(true);
  });

  it.each([...Object.values(STORAGE_KEYS).filter((k) => k.startsWith('navigator-')), COPY_COUNTER])('leaves a device with %s alone', (key) => {
    localStorage.setItem(key, 'x');
    open();
    expect(localStorage.length).toBe(1);
    expect(localStorage.getItem(key)).toBe('x');
  });

  it('keeps all 18 for somebody who never changed anything but whom the worker knows', () => {
    open({ controller: {} });
    expect(order()).toBeNull();
    expect(visible()).toEqual(DEFAULT_START_IDS);
  });

  it('asks for the worker of another language too and corrects itself', async () => {
    const reload = vi.fn();
    vi.stubGlobal('location', { reload });
    open({ controller: null, getRegistrations: async () => [{}] });
    await vi.waitFor(() => expect(reload).toHaveBeenCalledTimes(1));
    expect(order()).toBeNull();
    open();
    expect(order()).toBeNull();
  });

  it('stays with six if there is no worker at all', async () => {
    open({ controller: null, getRegistrations: async () => [] });
    await Promise.resolve();
    expect(order()).toBe(NEW_START_STORED);
  });
});

describe('tiles that wait', () => {
  it('are all on a ready-made board, otherwise a new device could not reach them', () => {
    const onBoards = new Set(BOARD_TEMPLATES.flatMap((b) => b.phrases));
    expect(LATER_IDS.filter((k) => !onBoards.has(k))).toEqual([]);
  });

  it('are recognised on a device that started with 1.21 or 1.22', () => {
    const before = { [BOARD]: { r: [...DEFAULT_START_IDS], aus: [...LATER_IDS], fest: true as const } };
    expect(untouchedStart(before)).toBe(true);
    expect(waitingTiles(before[BOARD]!)).toEqual(LATER_IDS);
    expect(waitingTiles({ r: [...DEFAULT_START_IDS], aus: ['hunger', 'zeit'], fest: true })).toEqual([]);
  });

  it('stop waiting once somebody has added them', () => {
    open();
    expect(addToHome('hunger')).toBe(true);
    const board = loadOrder(order())[BOARD]!;
    expect(waitingTiles(board)).toEqual(LATER_IDS.filter((k) => k !== 'hunger'));
    expect(board.aus).not.toContain('hunger');
  });

  it('count as hidden after a merge if one device hid them on purpose', () => {
    const fresh = { r: [...DEFAULT_START_IDS], aus: [...LATER_IDS], fest: true as const, later: [...LATER_IDS] };
    const used = { r: [...DEFAULT_START_IDS], aus: ['hunger'], fest: true as const };
    expect(waitingTiles(mergeStart(used, fresh))).toEqual(LATER_IDS.filter((k) => k !== 'hunger'));
    expect(waitingTiles(mergeStart(fresh, used))).not.toContain('hunger');
  });
});

describe('adding a tile to the home page', () => {
  it('puts it at the end, once, even if it stood further ahead before', () => {
    open();
    expect(isOnHome('toilette')).toBe(true);
    for (const uid of ['traurig', 'aufstehen', 'aufstehen']) expect(addToHome(uid)).toBe(true);
    expect(visible()).toEqual([...SIX, 'traurig', 'aufstehen']);
    expect(isOnHome('aufstehen')).toBe(true);
  });

  it('keeps all 18 in place on a device without an arrangement', () => {
    addToHome('aufstehen');
    expect(visible()).toEqual([...DEFAULT_START_IDS, 'aufstehen']);
  });

  it('ignores what is no tile of the app', () => {
    expect(addToHome('fremd')).toBe(false);
    expect(order()).toBeNull();
  });
});

it.each(Object.entries(HOME_TEXTS))('%s: the accessible name contains the visible text', (_, t) => {
  expect(t.addLabel.toLowerCase()).toContain(t.add.toLowerCase());
  expect(t.there).not.toBe(t.add);
});
