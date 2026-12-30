import { haptics } from './haptics';

const HOLD_MS = 200;
/** This far a finger may tremble while holding; more counts as scrolling. */
const REST = 10;
const MOUSE_PATH = 6;
/** Released beside the tile still counts as the next one. */
const CATCH = 24;
const EDGE = 56;

interface Effect {
  signal: AbortSignal;
  container: HTMLElement;
  selection: string;
  /** Visible strip between the fixed bars; at its edges the view scrolls along. */
  strip: () => { top: number; bottom: number };
  atStore: (from: HTMLElement, on: HTMLElement, rect: DOMRect) => void;
  /** Long hold without movement: Android then reports no click, slow tapping should still count. */
  atTip: (el: HTMLElement) => void;
}

function scroller(el: HTMLElement): Element {
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement)
    if (/auto|scroll/.test(getComputedStyle(p).overflowY) && p.scrollHeight > p.clientHeight) return p;
  return document.scrollingElement ?? document.documentElement;
}

/** Dragging with finger, pen or mouse. Knows only elements, no tiles. */
export function drag(w: Effect): { abbrechen: () => boolean } {
  const { signal, container } = w;
  let from: HTMLElement | null = null;
  let pointer = -1;
  let mouse = false;
  let start = { x: 0, y: 0 };
  let now = { x: 0, y: 0 };
  let clock: ReturnType<typeof setTimeout> | undefined;
  let shadow: HTMLElement | null = null;
  let handle = { x: 0, y: 0 };
  let moved = false;
  let target: HTMLElement | null = null;
  let image = 0;
  let swallowClick = false;

  const findTarget = (): HTMLElement | null => {
    const { top, bottom } = w.strip();
    if (now.y < top || now.y > bottom) return null;
    let near: HTMLElement | null = null;
    let width = CATCH;
    for (const el of container.querySelectorAll<HTMLElement>(w.selection)) {
      const r = el.getBoundingClientRect();
      const d = Math.hypot(Math.max(r.left - now.x, 0, now.x - r.right), Math.max(r.top - now.y, 0, now.y - r.bottom));
      if (d === 0) return el === from ? null : el;
      if (d < width && el !== from) [near, width] = [el, d];
    }
    return near;
  };
  const setTarget = (updated: HTMLElement | null) => {
    if (updated === target) return;
    target?.removeAttribute('data-app-target');
    updated?.setAttribute('data-app-target', '');
    if (updated) haptics('leicht');
    target = updated;
  };
  const follow = () => {
    if (!shadow) return;
    shadow.style.left = `${now.x - handle.x}px`;
    shadow.style.top = `${now.y - handle.y}px`;
    if (moved) setTarget(findTarget());
  };
  const scroll = () => {
    if (!shadow) return;
    const { top, bottom } = w.strip();
    const depth = now.y < top + EDGE ? now.y - top - EDGE : now.y > bottom - EDGE ? now.y - bottom + EDGE : 0;
    if (depth && moved) {
      const s = scroller(container);
      const before = s.scrollTop;
      s.scrollTop += Math.max(-10, Math.min(10, depth / 5));
      if (s.scrollTop !== before) follow();
    }
    image = requestAnimationFrame(scroll);
  };

  const raise = () => {
    if (!from) return;
    const r = from.getBoundingClientRect();
    handle = { x: start.x - r.left, y: start.y - r.top };
    shadow = from.cloneNode(true) as HTMLElement;
    shadow.classList.add('app-arrange-shadow');
    shadow.setAttribute('aria-hidden', 'true');
    shadow.tabIndex = -1;
    shadow.style.width = `${r.width}px`;
    shadow.style.height = `${r.height}px`;
    from.setAttribute('data-app-dragged', '');
    (container.closest('[data-app-root]') ?? document.body).append(shadow);
    haptics('mittel');
    follow();
    image = requestAnimationFrame(scroll);
  };
  const cleanUp = () => {
    clearTimeout(clock);
    cancelAnimationFrame(image);
    setTarget(null);
    from?.removeAttribute('data-app-dragged');
    shadow?.remove();
    shadow = from = null;
    pointer = -1;
    moved = false;
  };
  const cancel = () => {
    const ran = shadow !== null;
    if (ran) swallowClick = true;
    cleanUp();
    return ran;
  };

  container.addEventListener(
    'pointerdown',
    (e) => {
      if (pointer !== -1) return void cancel();
      swallowClick = false;
      const el = (e.target as HTMLElement).closest<HTMLElement>(w.selection);
      if (!el || e.button !== 0) return;
      from = el;
      pointer = e.pointerId;
      // At a handle nobody wants to scroll: like the mouse, the finger drags without holding first.
      mouse = e.pointerType === 'mouse' || (e.target as Element).closest('[data-grip]') !== null;
      start = now = { x: e.clientX, y: e.clientY };
      if (!mouse) clock = setTimeout(raise, HOLD_MS);
    },
    { signal },
  );
  window.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerId !== pointer) return;
      now = { x: e.clientX, y: e.clientY };
      const route = Math.hypot(now.x - start.x, now.y - start.y);
      if (!shadow) {
        if (mouse && route > MOUSE_PATH) raise();
        else if (!mouse && route > REST) return cleanUp();
      }
      if (route > (mouse ? MOUSE_PATH : REST)) moved = true;
      follow();
    },
    { signal },
  );
  window.addEventListener(
    'pointerup',
    (e) => {
      if (e.pointerId !== pointer) return;
      if (!shadow || !from) return cleanUp();
      const [source, store, rect, dragged] = [from, target, shadow.getBoundingClientRect(), moved];
      swallowClick = true;
      cleanUp();
      if (!dragged) w.atTip(source);
      else if (store) w.atStore(source, store, rect);
    },
    { signal },
  );
  window.addEventListener('pointercancel', (e) => e.pointerId === pointer && cancel(), { signal });
  window.addEventListener('blur', () => cancel(), { signal });
  // Not passive and in place before the touch: only this way can scrolling still be stopped after holding.
  container.addEventListener('touchmove', (e) => shadow && e.cancelable && e.preventDefault(), { passive: false, signal });
  container.addEventListener('contextmenu', (e) => e.preventDefault(), { signal });
  container.addEventListener('dragstart', (e) => e.preventDefault(), { signal });
  container.addEventListener(
    'click',
    (e) => {
      if (!swallowClick) return;
      swallowClick = false;
      e.preventDefault();
      e.stopPropagation();
    },
    { capture: true, signal },
  );
  signal.addEventListener('abort', cleanUp);
  return { abbrechen: cancel };
}
