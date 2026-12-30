// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { drag, swapping } from '../client/drag';

describe('Drag gesture', () => {
  let container: HTMLElement;
  let from: AbortController;
  const atStore = vi.fn();
  const atTip = vi.fn();
  const click = vi.fn();
  const a = document.createElement('button');
  const b = document.createElement('button');
  for (const [button, id] of [[a, 'a'], [b, 'b']] as const) [button.dataset.swap, button.dataset.swapItem] = [id, ''];

  const pointer = (kind: string, target: EventTarget, x: number, y: number, pointerType = 'touch', pointerId = 1) => {
    const e = new MouseEvent(kind, { bubbles: true, cancelable: true, clientX: x, clientY: y });
    Object.assign(e, { pointerType, pointerId });
    target.dispatchEvent(e);
  };
  const touchmove = () => {
    const e = new Event('touchmove', { bubbles: true, cancelable: true });
    a.dispatchEvent(e);
    return e.defaultPrevented;
  };

  beforeEach(() => {
    vi.useFakeTimers();
    from = new AbortController();
    container = document.createElement('div');
    container.append(a, b);
    document.body.append(container);
    a.getBoundingClientRect = () => new DOMRect(0, 100, 100, 60);
    b.getBoundingClientRect = () => new DOMRect(0, 200, 100, 60);
    container.addEventListener('click', click);
    drag({ signal: from.signal, container, strip: () => ({ top: 0, bottom: 600 }), atStore, atTip });
  });
  afterEach(() => {
    from.abort();
    document.body.innerHTML = '';
    vi.clearAllMocks();
    vi.useRealTimers();
  });
  const shadow = () => document.querySelector('.app-arrange-shadow');

  it('lifts after holding, pauses scrolling and drops onto the second tile', () => {
    pointer('pointerdown', a, 50, 130);
    expect(touchmove()).toBe(false);
    vi.advanceTimersByTime(200);
    expect(shadow()).not.toBeNull();
    expect(touchmove()).toBe(true);
    pointer('pointermove', a, 50, 230);
    expect(b.hasAttribute('data-app-target')).toBe(true);
    pointer('pointerup', a, 50, 230);
    expect(atStore).toHaveBeenCalledWith(a, b, expect.anything());
    expect(shadow()).toBeNull();
    expect(b.hasAttribute('data-app-target')).toBe(false);
    a.click();
    expect(click).not.toHaveBeenCalled();
  });

  it('lets someone scroll who moves before the hold time has passed', () => {
    pointer('pointerdown', a, 50, 130);
    vi.advanceTimersByTime(100);
    pointer('pointermove', a, 50, 150);
    vi.advanceTimersByTime(500);
    expect(shadow()).toBeNull();
    expect(touchmove()).toBe(false);
  });

  it('forgives trembling while holding and treats a long hold without movement as a tap', () => {
    pointer('pointerdown', a, 50, 130);
    pointer('pointermove', a, 56, 134);
    vi.advanceTimersByTime(900);
    pointer('pointerup', a, 53, 132);
    expect(atStore).not.toHaveBeenCalled();
    expect(atTip).toHaveBeenCalledTimes(1);
  });

  it('reports slow tapping exactly once', () => {
    pointer('pointerdown', a, 50, 130);
    vi.advanceTimersByTime(900);
    pointer('pointerup', a, 50, 130);
    a.click();
    expect(atTip).toHaveBeenCalledTimes(1);
    expect(click).not.toHaveBeenCalled();
  });

  it('drags with the mouse without holding', () => {
    pointer('pointerdown', a, 50, 130, 'mouse');
    pointer('pointermove', a, 50, 140, 'mouse');
    expect(shadow()).not.toBeNull();
    pointer('pointermove', a, 50, 190, 'mouse');
    pointer('pointerup', a, 50, 190, 'mouse');
    expect(atStore).toHaveBeenCalledWith(a, b, expect.anything());
  });

  it.each(['Enter', ' '])('the first press of a key after a drag without a click counts: "%s"', (key) => {
    pointer('pointerdown', a, 50, 130, 'mouse');
    pointer('pointermove', a, 50, 230, 'mouse');
    pointer('pointerup', a, 50, 230, 'mouse');
    a.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    a.click();
    expect(click).toHaveBeenCalledTimes(1);
  });

  it('Escape during a drag still swallows the click of the release', () => {
    const { abbrechen } = drag({ signal: from.signal, container, strip: () => ({ top: 0, bottom: 600 }), atStore, atTip });
    pointer('pointerdown', a, 50, 130, 'mouse');
    pointer('pointermove', a, 50, 230, 'mouse');
    a.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    abbrechen();
    pointer('pointerup', a, 50, 230, 'mouse');
    a.click();
    expect(click).not.toHaveBeenCalled();
  });

  it.each([
    ['außerhalb losgelassen', () => (pointer('pointermove', a, 50, 400), pointer('pointerup', a, 50, 400))],
    ['vom System abgebrochen', () => pointer('pointercancel', a, 50, 230)],
    ['zweiter Finger', () => pointer('pointerdown', b, 50, 230, 'touch', 2)],
  ])('ändert nichts: %s', (_, end) => {
    pointer('pointerdown', a, 50, 130);
    vi.advanceTimersByTime(200);
    pointer('pointermove', a, 50, 230);
    end();
    pointer('pointerup', a, 50, 230);
    expect(atStore).not.toHaveBeenCalled();
    expect(shadow()).toBeNull();
  });
});

describe('Swapping: rows with a grip', () => {
  let from: AbortController;
  let ids: string[];
  let list: HTMLElement;
  let notice: HTMLElement;
  let order: ReturnType<typeof swapping>;
  const swap = vi.fn((a: string, b: string) => {
    ids = ids.map((k) => (k === a ? b : k === b ? a : k));
    draw();
  });
  const draw = () => {
    list.innerHTML = ids.map((id) => `<li><div data-swap-item><button data-swap="${id}"></button><button data-open="${id}">${id}</button><button role="switch"></button></div></li>`).join('');
    order?.mark();
  };
  const grip = (id: string) => list.querySelector<HTMLElement>(`[data-swap="${id}"]`)!;
  const pressed = () => [...list.querySelectorAll<HTMLElement>('[aria-pressed="true"]')].map((g) => g.dataset.swap);

  beforeEach(() => {
    from = new AbortController();
    ids = ['a', 't:b', 'c', 'd'];
    document.body.innerHTML = '<p data-hint="first" data-second="second"><span></span></p><ul></ul>';
    [notice, list] = [document.querySelector('p')!, document.querySelector('ul')!];
    order = swapping({ signal: from.signal, container: list, notice, strip: () => ({ top: 0, bottom: 600 }), swap, nameOf: (id) => id, swapped: '{a} {b}' });
    draw();
  });
  afterEach(() => {
    from.abort();
    document.body.innerHTML = '';
    vi.clearAllMocks();
  });

  it('two grips swap exactly two; the focus follows the first, the hint names the next step', () => {
    expect(notice.textContent).toBe('first');
    grip('a').click();
    expect([pressed(), notice.textContent, grip('a').parentElement!.hasAttribute('data-app-chosen')]).toEqual([['a'], 'second', true]);
    grip('c').click();
    expect([ids, pressed(), notice.textContent]).toEqual([['c', 't:b', 'a', 'd'], [], 'first']);
    expect(document.activeElement).toBe(grip('a'));
  });

  it('the same grip again clears the choice; name and switch never swap', () => {
    grip('t:b').click();
    grip('t:b').click();
    expect(pressed()).toEqual([]);
    grip('t:b').click();
    for (const other of list.querySelectorAll<HTMLElement>('[data-open], [role="switch"]')) other.click();
    expect(swap).not.toHaveBeenCalled();
    expect(pressed()).toEqual(['t:b']);
  });

  it('only the grip can be dragged, and the whole row takes the drop', () => {
    const rows = [...list.querySelectorAll<HTMLElement>('[data-swap-item]')];
    rows.forEach((row, i) => (row.getBoundingClientRect = () => new DOMRect(0, i * 60, 300, 60)));
    const pointer = (kind: string, target: EventTarget, y: number) => target.dispatchEvent(Object.assign(new MouseEvent(kind, { bubbles: true, clientX: 200, clientY: y }), { pointerType: 'mouse', pointerId: 1 }));
    const drop = (target: HTMLElement) => (pointer('pointerdown', target, 30), pointer('pointermove', target, 150), pointer('pointermove', target, 210), pointer('pointerup', target, 210));
    drop(rows[0]!.querySelector('[data-open]')!);
    drop(rows[0]!.querySelector('[role="switch"]')!);
    expect(swap).not.toHaveBeenCalled();
    drop(grip('a'));
    expect(ids).toEqual(['d', 't:b', 'c', 'a']);
  });

  it('a single row has nothing to swap with and asks for nothing', () => {
    ids = ['a'];
    draw();
    expect(notice.textContent).toBe('');
  });
});
