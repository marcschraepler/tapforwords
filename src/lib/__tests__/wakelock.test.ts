// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AWAKE_TIMEOUT_MS, keepAwake } from '../client/wakelock';
import { SOUND_START_EVENT } from '../client/speak';

const MINUTE = 60_000;

class Lock extends EventTarget {
  released = false;
  release = vi.fn(async () => this.end());
  /** What the browser does by itself, for example when the battery runs low. */
  end() {
    if (this.released) return;
    this.released = true;
    this.dispatchEvent(new Event('release'));
  }
}

let locks: Lock[];
let request: ReturnType<typeof vi.fn>;
let page: AbortController;
const held = () => locks.filter((l) => !l.released).length;
const settle = () => vi.advanceTimersByTimeAsync(0);

function show(state: 'visible' | 'hidden') {
  Object.defineProperty(document, 'visibilityState', { value: state, configurable: true });
  document.dispatchEvent(new Event('visibilitychange'));
}

function open(content: string) {
  document.body.innerHTML = `<div data-app-root>${content}<dialog data-app-large></dialog></div>`;
  const root = document.querySelector<HTMLElement>('[data-app-root]')!;
  const dialog = root.querySelector('dialog')!;
  keepAwake(root, dialog, page.signal);
  return { root, dialog };
}
const BOARD = '<ul data-app-tiles><li><button>Durst</button></li></ul>';
const DRAW = '<canvas data-app-canvas></canvas>';
const WRITE = '<div data-app-write><textarea></textarea></div>';
const CARD = '<div data-app-card-view></div>';
const act = (el: Element, kind: string, init: PointerEventInit = {}) => el.dispatchEvent(new PointerEvent(kind, { bubbles: true, ...init }));

describe('keeping the display on', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    locks = [];
    request = vi.fn(async () => {
      const lock = new Lock();
      locks.push(lock);
      return lock;
    });
    vi.stubGlobal('navigator', { wakeLock: { request } });
    show('visible');
    page = new AbortController();
  });
  afterEach(() => {
    page.abort();
    vi.unstubAllGlobals();
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  it('does nothing in browsers without the function', () => {
    vi.stubGlobal('navigator', {});
    const { root } = open(BOARD);
    expect(() => act(root, 'pointerdown')).not.toThrow();
  });

  it('asks for nothing while a board is merely open', async () => {
    open(BOARD);
    await vi.advanceTimersByTimeAsync(MINUTE);
    expect(request).not.toHaveBeenCalled();
  });

  it.each([['board', BOARD, 'click'], ['drawing', DRAW, 'pointerdown'], ['writing', WRITE, 'input'], ['keyboard', WRITE, 'keydown']])('%s: use keeps it on, five minutes without use let it go', async (_, content, kind) => {
    const { root } = open(content);
    act(root.querySelector('button, canvas, textarea')!, kind);
    await settle();
    expect(request).toHaveBeenCalledExactlyOnceWith('screen');
    await vi.advanceTimersByTimeAsync(AWAKE_TIMEOUT_MS - 1000);
    expect(held()).toBe(1);
    await vi.advanceTimersByTimeAsync(1000);
    expect(held()).toBe(0);
    await vi.advanceTimersByTimeAsync(10 * MINUTE);
    expect(vi.getTimerCount()).toBe(0);
    act(root, 'pointerdown');
    await settle();
    expect(held()).toBe(1);
  });

  it('one long stroke of twelve minutes keeps it on with a single request', async () => {
    const { root } = open(DRAW);
    const surface = root.querySelector('canvas')!;
    act(surface, 'pointerdown', { buttons: 1 });
    for (let i = 0; i < 12; i++) {
      await vi.advanceTimersByTimeAsync(MINUTE);
      act(surface, 'pointermove', { buttons: 1 });
      expect(held()).toBe(1);
    }
    expect(request).toHaveBeenCalledOnce();
    // A mouse only passing over it is no use.
    for (let i = 0; i < 5; i++) {
      await vi.advanceTimersByTimeAsync(MINUTE);
      act(surface, 'pointermove', { buttons: 0 });
    }
    expect(held()).toBe(0);
  });

  it('the card is shown without being touched', async () => {
    open(CARD);
    await settle();
    expect(held()).toBe(1);
    await vi.advanceTimersByTimeAsync(AWAKE_TIMEOUT_MS);
    expect(held()).toBe(0);
    show('hidden');
    show('visible');
    await settle();
    expect(held()).toBe(1);
  });

  it('an announcement counts as use', async () => {
    open(BOARD);
    document.dispatchEvent(new Event(SOUND_START_EVENT));
    await settle();
    expect(held()).toBe(1);
  });

  it('elsewhere only the open large view keeps it on', async () => {
    const { root, dialog } = open('<p>Einstellungen</p>');
    act(root, 'click');
    await settle();
    expect(request).not.toHaveBeenCalled();
    dialog.setAttribute('open', '');
    await settle();
    expect(held()).toBe(1);
    dialog.removeAttribute('open');
    await settle();
    expect(held()).toBe(0);
  });

  it('goes with the app into the background and returns only if the time is not up', async () => {
    const { root } = open(DRAW);
    act(root, 'pointerdown');
    await settle();
    show('hidden');
    await settle();
    expect(held()).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
    await vi.advanceTimersByTimeAsync(MINUTE);
    show('visible');
    await settle();
    expect(held()).toBe(1);
    show('hidden');
    await vi.advanceTimersByTimeAsync(AWAKE_TIMEOUT_MS);
    show('visible');
    await settle();
    expect(held()).toBe(0);
  });

  it('a refusal is not repeated at every tap, only after coming back', async () => {
    request.mockRejectedValueOnce(new DOMException('low battery', 'NotAllowedError'));
    const { root } = open(BOARD);
    for (let i = 0; i < 5; i++) {
      act(root, 'click');
      await settle();
    }
    expect(request).toHaveBeenCalledOnce();
    show('hidden');
    show('visible');
    await settle();
    expect(request).toHaveBeenCalledTimes(2);
    expect(held()).toBe(1);
  });

  it('when the browser ends it, the next use asks again, nothing before', async () => {
    const { root } = open(BOARD);
    act(root, 'click');
    await settle();
    locks[0]!.end();
    await vi.advanceTimersByTimeAsync(MINUTE);
    expect(request).toHaveBeenCalledOnce();
    act(root, 'click');
    await settle();
    expect(held()).toBe(1);
  });

  it.each([
    ['the page is left', () => page.abort()],
    ['the large view is closed', () => document.querySelector('dialog')!.removeAttribute('open')],
    ['the app goes into the background', () => show('hidden')],
  ])('an answer arriving after %s is given back at once', async (_, leave) => {
    let answer!: (lock: Lock) => void;
    request.mockImplementationOnce(() => new Promise<Lock>((done) => (answer = done)));
    const { dialog } = open('');
    dialog.setAttribute('open', '');
    await settle();
    leave();
    await settle();
    const lock = new Lock();
    locks.push(lock);
    answer(lock);
    await settle();
    expect(lock.release).toHaveBeenCalledOnce();
    expect(held()).toBe(0);
  });

  it('asks once while an answer is outstanding, however often it is used', async () => {
    let answer!: (lock: Lock) => void;
    request.mockImplementationOnce(() => new Promise<Lock>((done) => (answer = done)));
    const { root } = open(BOARD);
    for (let i = 0; i < 5; i++) act(root, 'click');
    const lock = new Lock();
    locks.push(lock);
    answer(lock);
    await settle();
    expect(request).toHaveBeenCalledOnce();
    expect(held()).toBe(1);
  });

  it('changing pages quickly leaves neither locks nor listeners behind', async () => {
    let last: HTMLElement | null = null;
    for (let i = 0; i < 6; i++) {
      page.abort();
      page = new AbortController();
      last?.remove();
      const { root } = open(i % 2 ? DRAW : BOARD);
      act(root, 'click');
      if (last) act(last, 'click');
      last = root;
    }
    await settle();
    expect(held()).toBe(1);
    page.abort();
    await settle();
    expect(held()).toBe(0);
    document.dispatchEvent(new Event(SOUND_START_EVENT));
    show('visible');
    await settle();
    expect(request).toHaveBeenCalledTimes(6);
    expect(vi.getTimerCount()).toBe(0);
  });
});
