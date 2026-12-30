// @vitest-environment jsdom
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { tileGrid } from '../client/tiles';
import { homePage } from '../client/home';
import { TERMS } from '../terms';
import { STORAGE_KEYS } from '../constants';
import { DEFAULT_START_IDS } from '../library';
import { loadOrder, BOARD } from '../order';
import { LANGUAGES, appContent } from '../app';
import { SORT_TEXTS } from '../sort-texts';

vi.mock('../client/turnstile', () => ({ botProtection: () => async () => {} }));

const page = resolve(process.cwd(), 'dist/de/index.html');

describe.skipIf(!existsSync(page))('Tafel: Kacheln anordnen im DOM', () => {
  let root: HTMLElement;
  let from: AbortController;
  const f = appContent('de');
  const w = f.boardTools;
  const q = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const tile = (k: string) => q(`.app-arrange-tile[data-uid="${k}"]`);
  const tap = (k: string) => tile(k).click();
  const follow = () => [...root.querySelectorAll<HTMLElement>('.app-arrange-tile')].map((el) => el.dataset.uid);
  const swapped = (a: string, b: string) => DEFAULT_START_IDS.map((k) => (k === a ? b : k === b ? a : k));
  const stored = () => loadOrder(localStorage.getItem(STORAGE_KEYS.ORDER))[BOARD];
  const mode = () => root.dataset.appMode;
  const level = (g: string) => q(`[data-app-size-choice="${g}"]`);
  const chosenLevel = () => [...root.querySelectorAll<HTMLElement>('[data-app-size-choice][aria-checked="true"]')].map((k) => k.dataset.appSizeChoice);
  const pageCount = () => root.querySelectorAll('.app-overview ul').length;
  const rememberedSize = () => localStorage.getItem(STORAGE_KEYS.TILE_SIZE);
  const start = (hash = '', size = '') => {
    history.replaceState(null, '', hash || '/');
    const dok = new DOMParser().parseFromString(readFileSync(page, 'utf8'), 'text/html');
    root = document.importNode(dok.querySelector<HTMLElement>('[data-app-root]')!, true);
    if (size) q('[data-app-tiles]').dataset.appSize = size;
    document.body.append(root);
    from = new AbortController();
    homePage(root, from.signal, () => undefined);
  };
  /** Opened directly, there is no history to go back to: “Zurück” is then a normal link to the settings, which jsdom cannot follow. */
  let left: string[] = [];
  const follows = (e: Event) => {
    const link = (e.target as Element).closest?.<HTMLAnchorElement>('a[data-app-arrange-leave]');
    if (!link || e.defaultPrevented) return;
    e.preventDefault();
    left.push(link.pathname);
  };
  // A real tap, not `click()`: that one swallows the nested click with which the link is followed.
  const leave = () => q('[data-app-arrange-leave]').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  const discard = () => q('[data-app-alarm-yes]').click();
  const asks = () => q('[data-app-alarm]').hasAttribute('open');
  const settings = [f.pfade.hilfe];
  const startImMode = async () => {
    start('#kacheln-anordnen');
    await vi.waitFor(() => expect(mode()).toBe('anordnen'));
  };

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    left = [];
    document.addEventListener('click', follows);
  });
  afterEach(() => {
    document.removeEventListener('click', follows);
    from.abort();
    document.body.innerHTML = '';
    vi.restoreAllMocks();
    history.replaceState(null, '', '/');
  });

  it('starts via the anchor with title, hint and all tiles by page', async () => {
    await startImMode();
    expect(q('.app-title').textContent).toBe(TERMS.de.myHome);
    expect(q('[data-app-arrange-text]').textContent).toBe(SORT_TEXTS.de.tiles[0]);
    expect(q('[data-app-arrange]').hidden).toBe(false);
    expect(q('[data-app-overview]').hidden).toBe(false);
    expect([...root.querySelectorAll('.app-overview h2')].map((h) => h.textContent)).toEqual(['Startseite', 'Seite 2', 'Seite 3']);
    expect(follow()).toEqual([...DEFAULT_START_IDS]);
    expect(root.querySelectorAll('.app-arrange-tile > .app-arrange-handle[aria-hidden="true"]')).toHaveLength(18);
  });

  it('hides paging with only one page; the board has no own entry to tile management', () => {
    localStorage.setItem(STORAGE_KEYS.ORDER, JSON.stringify({ tafel: { r: [...DEFAULT_START_IDS], aus: DEFAULT_START_IDS.slice(3) } }));
    start();
    tileGrid(root, from.signal);
    const bar = q('[data-app-paging]');
    expect(bar.hidden).toBe(true);
    expect(bar.hasAttribute('data-one')).toBe(true);
    expect(root.querySelector('[data-app-arrange-start], .app-pagegroup')).toBeNull();
    expect(q('[data-app-settings-link]').getAttribute('href')).toBe(appContent('de').pfade.hilfe);
  });

  it.each([
    ['gross', 5],
    ['sehr-gross', 9],
  ])('splits the overview for „%s“ like the board', async (size, pages) => {
    localStorage.setItem(STORAGE_KEYS.TILE_SIZE, size);
    start('#kacheln-anordnen', size);
    await vi.waitFor(() => expect(mode()).toBe('anordnen'));
    expect(root.querySelectorAll('.app-overview ul')).toHaveLength(pages);
    expect(follow()).toEqual([...DEFAULT_START_IDS]);
  });

  it('shows own tiles in their place and keeps filling pages continuously when swapping', async () => {
    localStorage.setItem(STORAGE_KEYS.SENTENCES, JSON.stringify(['Eins', 'Zwei']));
    await startImMode();
    const sizes = () => [...root.querySelectorAll('.app-overview ul')].map((u) => u.children.length);
    expect(sizes()).toEqual([6, 6, 6, 2]);
    const custom = follow()[18]!;
    tap('hilfe');
    tap(custom);
    expect(sizes()).toEqual([6, 6, 6, 2]);
    expect(follow()[0]).toBe(custom);
    expect(follow()[18]).toBe('hilfe');
  });

  it('marks the tile without speaking and clears the selection on tapping again', async () => {
    await startImMode();
    tap('hilfe');
    expect(tile('hilfe').getAttribute('aria-pressed')).toBe('true');
    expect(root.querySelectorAll('[data-app-chosen]')).toHaveLength(1);
    expect(tile('hilfe').hasAttribute('data-app-chosen')).toBe(true);
    expect(tile('hilfe').firstElementChild!.className).toBe('app-arrange-handle');
    expect(tile('hilfe').closest('[data-sentence]')).toBeNull();
    expect(q('[data-app-arrange-text]').textContent).toBe(w.chooseSecond);
    tap('hilfe');
    expect(tile('hilfe').getAttribute('aria-pressed')).toBe('false');
    expect(q('[data-app-arrange-text]').textContent).toBe(SORT_TEXTS.de.tiles[0]);
  });

  it('on the second tap swaps only the two places, stays in the mode and saves only with „Fertig“', async () => {
    await startImMode();
    tap('hilfe');
    tap('durst');
    const expected = swapped('hilfe', 'durst');
    expect(localStorage.getItem(STORAGE_KEYS.ORDER)).toBeNull();
    expect(follow()).toEqual(expected);
    expect(mode()).toBe('anordnen');
    expect(document.activeElement).toBe(tile('hilfe'));
    expect(q('[data-app-undo]').hidden).toBe(true);
    q('[data-app-arrange-done]').click();
    await vi.waitFor(() => expect(left).toEqual(settings));
    expect(stored()!.fest).toBe(true);
    expect(stored()!.r.filter((k) => DEFAULT_START_IDS.includes(k))).toEqual(expected);
  });

  it('saves several swaps exactly as the overview shows them, also with own tiles', async () => {
    localStorage.setItem(STORAGE_KEYS.SENTENCES, JSON.stringify(['Eins', 'Zwei']));
    await startImMode();
    const pages = () => [...root.querySelectorAll('.app-overview ul')].map((u) => [...u.querySelectorAll<HTMLElement>('.app-arrange-tile')].map((k) => k.dataset.uid));
    const custom = follow()[6]!;
    for (const [a, b] of [['hilfe', custom], ['durst', 'hilfe'], [custom, 'hunger']]) {
      tap(a);
      tap(b);
    }
    const shown = pages();
    q('[data-app-arrange-done]').click();
    from.abort();
    document.body.innerHTML = '';
    await startImMode();
    expect(pages()).toEqual(shown);
  });

  it.each([
    ['without stored order', null],
    ['with stored order', JSON.stringify({ tafel: { r: [...DEFAULT_START_IDS].reverse(), aus: ['hunger'], fest: true } })],
  ])('„Zurück“ asks after several swaps and „Rückgängig“ and then discards everything (%s)', async (_, state) => {
    if (state) localStorage.setItem(STORAGE_KEYS.ORDER, state);
    await startImMode();
    const before = follow();
    for (const [a, b] of [['hilfe', 'durst'], ['toilette', 'hilfe'], ['durst', 'toilette']]) {
      tap(a);
      tap(b);
    }
    q('[data-app-arrange-back]').click();
    tap('hilfe');
    tap(before[8]!);
    tap('durst');
    expect(follow()).not.toEqual(before);
    const draft = follow();
    leave();
    expect([asks(), left, follow()]).toEqual([true, [], draft]);
    q('[data-app-alarm-stay]').click();
    expect([asks(), left, follow()]).toEqual([false, [], draft]);
    leave();
    discard();
    await vi.waitFor(() => expect(left).toEqual(settings));
    expect(localStorage.getItem(STORAGE_KEYS.ORDER)).toBe(state);
    from.abort();
    document.body.innerHTML = '';
    start();
    history.replaceState(null, '', '#kacheln-anordnen');
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    await vi.waitFor(() => expect(mode()).toBe('anordnen'));
    expect(follow()).toEqual(before);
    expect(q('[data-app-arrange-back]').getAttribute('aria-disabled')).toBe('true');
  });

  it.each(LANGUAGES)('labels „Zurück“ and „Rückgängig“ differently (%s)', (language) => {
    const dok = new DOMParser().parseFromString(readFileSync(resolve(process.cwd(), `dist${appContent(language).pfade.tafel}index.html`), 'utf8'), 'text/html');
    start();
    const [a, b] = ['leave', 'back'].map((n) => dok.querySelector(`[data-app-arrange-${n}]`)!.textContent!.trim());
    expect(a).not.toBe('');
    expect(a).not.toBe(b);
  });

  it('takes back each swap individually with „Rückgängig“', async () => {
    await startImMode();
    const back = q('[data-app-arrange-back]');
    expect(back.getAttribute('aria-disabled')).toBe('true');
    tap('hilfe');
    tap('durst');
    const afterOne = follow();
    tap('toilette');
    tap('hunger');
    back.click();
    expect(follow()).toEqual(afterOne);
    expect(back.getAttribute('aria-disabled')).toBe('false');
    back.click();
    expect(follow()).toEqual([...DEFAULT_START_IDS]);
    expect(back.getAttribute('aria-disabled')).toBe('true');
    back.click();
    expect(follow()).toEqual([...DEFAULT_START_IDS]);
  });

  it('shows the storage error on „Fertig“ and keeps the draft when the browser refuses to store', async () => {
    await startImMode();
    tap('hilfe');
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('voll', 'QuotaExceededError');
    });
    tap('durst');
    q('[data-app-arrange-done]').click();
    expect(q('[data-app-saveerror]').hidden).toBe(false);
    expect(localStorage.getItem(STORAGE_KEYS.ORDER)).toBeNull();
    expect(mode()).toBe('anordnen');
    expect(follow()).toEqual(swapped('hilfe', 'durst'));
    expect(q('[data-app-arrange-back]').getAttribute('aria-disabled')).toBe('false');
    leave();
    discard();
    await vi.waitFor(() => expect(left).toEqual(settings));
  });

  it('a second “Fertig” before the page has changed does not go back further', async () => {
    await startImMode();
    level('gross').click();
    const back = vi.spyOn(history, 'go');
    const twice = () => q('[data-app-arrange-done]').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    twice();
    const after = back.mock.calls.length;
    twice();
    expect(back.mock.calls.length).toBe(after);
    await vi.waitFor(() => expect(left).toEqual(settings));
  });

  const onlyDiese = (ids: string[]) => localStorage.setItem(STORAGE_KEYS.ORDER, JSON.stringify({ tafel: { r: [...DEFAULT_START_IDS], aus: DEFAULT_START_IDS.filter((k) => !ids.includes(k)) } }));

  it('starts even without a visible tile so that hidden ones can be brought back', async () => {
    onlyDiese([]);
    await startImMode();
    const retrieve = q('[data-app-arrange-hidden]');
    expect(retrieve.hidden).toBe(false);
    expect(retrieve.querySelector('[data-app-number]')!.textContent).toBe(`(${DEFAULT_START_IDS.length})`);
    retrieve.click();
    expect(q('dialog[data-app-hidden-sheet]').hasAttribute('open')).toBe(true);
    q('[data-app-unhide]').click();
    expect(follow()).toHaveLength(1);
    q('[data-app-hidden-close]').click();
    // Restoring applies at once and is not part of the draft.
    leave();
    expect(asks()).toBe(false);
    await vi.waitFor(() => expect(left).toEqual(settings));
  });

  it('shows no restore button without hidden tiles', async () => {
    await startImMode();
    expect(q('[data-app-arrange-hidden]').hidden).toBe(true);
  });

  it('lets the size be chosen even with a single tile, without asking to swap', async () => {
    onlyDiese(['hilfe']);
    await startImMode();
    expect(q('[data-app-arrange-text]').textContent).toBe('');
    level('gross').click();
    q('[data-app-arrange-done]').click();
    expect(rememberedSize()).toBe('gross');
  });

  describe('Size and order together', () => {
    it('regroups at once, keeps the order and saves only with „Fertig“', async () => {
      await startImMode();
      expect(chosenLevel()).toEqual(['standard']);
      for (const [g, n] of [['gross', 5], ['sehr-gross', 9], ['standard', 3], ['gross', 5]] as const) {
        level(g).click();
        expect(chosenLevel()).toEqual([g]);
        expect(pageCount()).toBe(n);
        expect(follow()).toEqual([...DEFAULT_START_IDS]);
      }
      expect(rememberedSize()).toBeNull();
      expect(q('[data-app-tiles]').dataset.appSize).toBeUndefined();
      q('[data-app-arrange-done]').click();
      await vi.waitFor(() => expect(left).toEqual(settings));
      expect(rememberedSize()).toBe('gross');
      expect(q('[data-app-tiles]').dataset.appSize).toBe('gross');
      expect(localStorage.getItem(STORAGE_KEYS.ORDER)).toBeNull();
    });

    it('leaves the size untouched when only swapping', async () => {
      localStorage.setItem(STORAGE_KEYS.TILE_SIZE, 'gross');
      start('#kacheln-anordnen', 'gross');
      await vi.waitFor(() => expect(mode()).toBe('anordnen'));
      tap('hilfe');
      tap('durst');
      q('[data-app-arrange-done]').click();
      expect(rememberedSize()).toBe('gross');
      expect(stored()!.r.filter((k) => DEFAULT_START_IDS.includes(k))).toEqual(swapped('hilfe', 'durst'));
    });

    it('saves swap, size and swap together; own tiles remain, without gaps', async () => {
      localStorage.setItem(STORAGE_KEYS.SENTENCES, JSON.stringify(['Eins', 'Zwei']));
      await startImMode();
      const custom = follow()[18]!;
      tap('hilfe');
      tap(custom);
      level('gross').click();
      tap('durst');
      tap('hunger');
      const shown = follow();
      expect(shown).toHaveLength(20);
      expect(pageCount()).toBe(5);
      q('[data-app-arrange-done]').click();
      from.abort();
      document.body.innerHTML = '';
      start('#kacheln-anordnen', rememberedSize()!);
      await vi.waitFor(() => expect(mode()).toBe('anordnen'));
      expect(follow()).toEqual(shown);
      expect(pageCount()).toBe(5);
      level('standard').click();
      expect(follow()).toEqual(shown);
      expect([...root.querySelectorAll('.app-overview ul')].map((u) => u.children.length)).toEqual([6, 6, 6, 2]);
    });

    it('takes back size changes and swaps in reverse order; the same level is not a step', async () => {
      await startImMode();
      const back = q('[data-app-arrange-back]');
      level('standard').click();
      expect(back.getAttribute('aria-disabled')).toBe('true');
      level('gross').click();
      tap('hilfe');
      tap('durst');
      level('sehr-gross').click();
      back.click();
      expect([chosenLevel(), pageCount(), follow()]).toEqual([['gross'], 5, swapped('hilfe', 'durst')]);
      back.click();
      expect([chosenLevel(), follow()]).toEqual([['gross'], [...DEFAULT_START_IDS]]);
      back.click();
      expect([chosenLevel(), pageCount()]).toEqual([['standard'], 3]);
      expect(back.getAttribute('aria-disabled')).toBe('true');
      q('[data-app-arrange-done]').click();
      expect(rememberedSize()).toBeNull();
      expect(localStorage.getItem(STORAGE_KEYS.ORDER)).toBeNull();
    });

    it('discards both with „Zurück“ after the question', async () => {
      localStorage.setItem(STORAGE_KEYS.TILE_SIZE, 'sehr-gross');
      start('#kacheln-anordnen', 'sehr-gross');
      await vi.waitFor(() => expect(mode()).toBe('anordnen'));
      level('standard').click();
      tap('hilfe');
      tap('durst');
      leave();
      discard();
      await vi.waitFor(() => expect(left).toEqual(settings));
      expect(rememberedSize()).toBe('sehr-gross');
      expect(q('[data-app-tiles]').dataset.appSize).toBe('sehr-gross');
      expect(localStorage.getItem(STORAGE_KEYS.ORDER)).toBeNull();
    });

    it.each([
      ['size', STORAGE_KEYS.TILE_SIZE],
      ['Reihenfolge', STORAGE_KEYS.ORDER],
    ])('saves nothing when only the %s cannot be stored, and a second „Fertig“ succeeds', async (_, locked) => {
      await startImMode();
      level('gross').click();
      tap('hilfe');
      tap('durst');
      const set = Storage.prototype.setItem;
      const lock = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, k, v) {
        if (k === locked) throw new DOMException('voll', 'QuotaExceededError');
        set.call(this, k, v);
      });
      q('[data-app-arrange-done]').click();
      expect(mode()).toBe('anordnen');
      expect(q('[data-app-saveerror]').hidden).toBe(false);
      expect([rememberedSize(), localStorage.getItem(STORAGE_KEYS.ORDER)]).toEqual([null, null]);
      expect([chosenLevel(), follow()]).toEqual([['gross'], swapped('hilfe', 'durst')]);
      lock.mockRestore();
      q('[data-app-arrange-done]').click();
      await vi.waitFor(() => expect(left).toEqual(settings));
      expect(q('[data-app-saveerror]').hidden).toBe(true);
      expect(rememberedSize()).toBe('gross');
      expect(stored()!.r.filter((k) => DEFAULT_START_IDS.includes(k))).toEqual(swapped('hilfe', 'durst'));
    });
  });

  it('leads to the settings with „Fertig“, without the anchor so that „Zurück“ there reaches the board', async () => {
    await startImMode();
    q('[data-app-arrange-done]').click();
    await vi.waitFor(() => expect(left).toEqual(settings));
    expect(location.hash).toBe('');
  });

  describe('from the „Satz bearbeiten“ sheet', () => {
    const open = (k: string) => {
      q('[data-app-large-edit]').dataset.appUid = k;
      q('[data-app-large-edit]').click();
    };

    it('shows „Position ändern“ only for existing tiles and starts the mode with the tile preselected', async () => {
      start();
      q('[data-app-tile-new]').click();
      expect(q('[data-app-position]').hidden).toBe(true);
      q('[data-app-sheet-close]').click();
      open('hilfe');
      expect(q('[data-app-position]').hidden).toBe(false);
      q('[data-app-position]').click();
      await vi.waitFor(() => expect(mode()).toBe('anordnen'));
      expect(tile('hilfe').getAttribute('aria-pressed')).toBe('true');
    });

    it('asks first with unsaved changes: „Weiter bearbeiten“ stays, „Verwerfen“ starts the mode', async () => {
      start();
      open('hilfe');
      const wordField = q<HTMLInputElement>('#app-word');
      wordField.value = 'Geändert';
      q('[data-app-position]').click();
      expect(q('[data-app-alarm]').hasAttribute('open')).toBe(true);
      q('[data-app-alarm-stay]').click();
      expect(mode()).toBeUndefined();
      q('[data-app-position]').click();
      q('[data-app-alarm-yes]').click();
      await vi.waitFor(() => expect(mode()).toBe('anordnen'));
    });
  });
});
