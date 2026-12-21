// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { drag } from '../client/drag';

describe('Drag gesture', () => {
  let container: HTMLElement;
  let from: AbortController;
  const atStore = vi.fn();
  const atTip = vi.fn();
  const click = vi.fn();
  const a = document.createElement('button');
  const b = document.createElement('button');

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
    drag({ signal: from.signal, container, selection: 'button', strip: () => ({ top: 0, bottom: 600 }), atStore, atTip });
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
