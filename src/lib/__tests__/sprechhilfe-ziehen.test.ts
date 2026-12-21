// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ziehen } from '../client/sprechhilfe-ziehen';

describe('Drag gesture', () => {
  let behaelter: HTMLElement;
  let ab: AbortController;
  const beiAblage = vi.fn();
  const beiTipp = vi.fn();
  const klick = vi.fn();
  const a = document.createElement('button');
  const b = document.createElement('button');

  const zeiger = (art: string, ziel: EventTarget, x: number, y: number, pointerType = 'touch', pointerId = 1) => {
    const e = new MouseEvent(art, { bubbles: true, cancelable: true, clientX: x, clientY: y });
    Object.assign(e, { pointerType, pointerId });
    ziel.dispatchEvent(e);
  };
  const touchmove = () => {
    const e = new Event('touchmove', { bubbles: true, cancelable: true });
    a.dispatchEvent(e);
    return e.defaultPrevented;
  };

  beforeEach(() => {
    vi.useFakeTimers();
    ab = new AbortController();
    behaelter = document.createElement('div');
    behaelter.append(a, b);
    document.body.append(behaelter);
    a.getBoundingClientRect = () => new DOMRect(0, 100, 100, 60);
    b.getBoundingClientRect = () => new DOMRect(0, 200, 100, 60);
    behaelter.addEventListener('click', klick);
    ziehen({ signal: ab.signal, behaelter, auswahl: 'button', streifen: () => ({ oben: 0, unten: 600 }), beiAblage, beiTipp });
  });
  afterEach(() => {
    ab.abort();
    document.body.innerHTML = '';
    vi.clearAllMocks();
    vi.useRealTimers();
  });
  const schatten = () => document.querySelector('.sh-anordnen-schatten');

  it('lifts after holding, pauses scrolling and drops onto the second tile', () => {
    zeiger('pointerdown', a, 50, 130);
    expect(touchmove()).toBe(false);
    vi.advanceTimersByTime(200);
    expect(schatten()).not.toBeNull();
    expect(touchmove()).toBe(true);
    zeiger('pointermove', a, 50, 230);
    expect(b.hasAttribute('data-sh-ziel')).toBe(true);
    zeiger('pointerup', a, 50, 230);
    expect(beiAblage).toHaveBeenCalledWith(a, b, expect.anything());
    expect(schatten()).toBeNull();
    expect(b.hasAttribute('data-sh-ziel')).toBe(false);
    a.click();
    expect(klick).not.toHaveBeenCalled();
  });

  it('lets someone scroll who moves before the hold time has passed', () => {
    zeiger('pointerdown', a, 50, 130);
    vi.advanceTimersByTime(100);
    zeiger('pointermove', a, 50, 150);
    vi.advanceTimersByTime(500);
    expect(schatten()).toBeNull();
    expect(touchmove()).toBe(false);
  });

  it('forgives trembling while holding and treats a long hold without movement as a tap', () => {
    zeiger('pointerdown', a, 50, 130);
    zeiger('pointermove', a, 56, 134);
    vi.advanceTimersByTime(900);
    zeiger('pointerup', a, 53, 132);
    expect(beiAblage).not.toHaveBeenCalled();
    expect(beiTipp).toHaveBeenCalledTimes(1);
  });

  it('reports slow tapping exactly once', () => {
    zeiger('pointerdown', a, 50, 130);
    vi.advanceTimersByTime(900);
    zeiger('pointerup', a, 50, 130);
    a.click();
    expect(beiTipp).toHaveBeenCalledTimes(1);
    expect(klick).not.toHaveBeenCalled();
  });

  it('drags with the mouse without holding', () => {
    zeiger('pointerdown', a, 50, 130, 'mouse');
    zeiger('pointermove', a, 50, 140, 'mouse');
    expect(schatten()).not.toBeNull();
    zeiger('pointermove', a, 50, 190, 'mouse');
    zeiger('pointerup', a, 50, 190, 'mouse');
    expect(beiAblage).toHaveBeenCalledWith(a, b, expect.anything());
  });

  it.each([
    ['außerhalb losgelassen', () => (zeiger('pointermove', a, 50, 400), zeiger('pointerup', a, 50, 400))],
    ['vom System abgebrochen', () => zeiger('pointercancel', a, 50, 230)],
    ['zweiter Finger', () => zeiger('pointerdown', b, 50, 230, 'touch', 2)],
  ])('ändert nichts: %s', (_, ende) => {
    zeiger('pointerdown', a, 50, 130);
    vi.advanceTimersByTime(200);
    zeiger('pointermove', a, 50, 230);
    ende();
    zeiger('pointerup', a, 50, 230);
    expect(beiAblage).not.toHaveBeenCalled();
    expect(schatten()).toBeNull();
  });
});
