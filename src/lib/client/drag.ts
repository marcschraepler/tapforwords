import { announce } from './announcement';
import { haptics } from './haptics';
import { fill } from './texts';

const HOLD_MS = 200;
/** This far a finger may tremble while holding; more counts as scrolling. */
const REST = 10;
const MOUSE_PATH = 6;
/** Released beside the tile still counts as the next one. */
const CATCH = 24;
const EDGE = 56;

/** What changes places: a row or a tile. */
const ITEM = '[data-swap-item]';
/** Where it is taken: the grip of a row, or the whole tile in “My Home”. The value is the ID. */
const GRIP = '[data-swap]';

interface Effect {
  signal: AbortSignal;
  container: HTMLElement;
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

/**
 * Dragging with finger, pen or mouse. Knows only elements, no tiles. A finger has to hold first, at the grip as well: swiping
 * over the grips must scroll, because many people with aphasia use only one hand and scroll right there.
 */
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
    for (const el of container.querySelectorAll<HTMLElement>(ITEM)) {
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
    shadow.inert = true;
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
      const el = (e.target as HTMLElement).closest(GRIP)?.closest<HTMLElement>(ITEM);
      if (!el || e.button !== 0) return;
      from = el;
      pointer = e.pointerId;
      mouse = e.pointerType === 'mouse';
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
  // The browser often reports no click after a drag; without this, the next press of a key would be swallowed in its place.
  container.addEventListener('keydown', (e) => (e.key === 'Enter' || e.key === ' ') && (swallowClick = false), { capture: true, signal });
  signal.addEventListener('abort', cleanUp);
  return { abbrechen: cancel };
}

/** The line that says what to tap next stays below the header, unless both together would take too much of the screen. */
export function keepInView(header: HTMLElement, notice: HTMLElement): void {
  notice.toggleAttribute('data-app-fixed', getComputedStyle(header).position === 'sticky' && header.offsetHeight + notice.offsetHeight <= window.innerHeight / 3);
  notice.style.setProperty('--app-arrange-top', `${header.offsetHeight}px`);
}

interface Swap extends Pick<Effect, 'signal' | 'container' | 'strip'> {
  /** Line that says what to tap: `data-hint` for the first one, `data-second` once one is chosen. */
  notice: HTMLElement;
  /** Changes the draft and draws it, with `mark` at the end. */
  swap: (a: string, b: string) => void;
  nameOf: (id: string) => string;
  /** {a} {b} */
  swapped: string;
}

interface Swapping {
  /** After every drawing: shows which one is chosen and what comes next. */
  mark: () => void;
  choose: (id: string | undefined) => void;
  /** Ends a drag that is under way; `false` if there was none. */
  cancel: () => boolean;
  /** Runs a change that puts these two into each other's place and shows it; also for “Undo”. */
  show: (a: string, b: string, change: () => void, from?: DOMRect) => void;
}

/**
 * The one way to arrange something in the app (docs/ios-hig-audit-and-design-system.md, section 41): tap two grips one after
 * the other or drag one onto the other, and these two change places. Everything else stays where it is.
 */
export function swapping(w: Swap): Swapping {
  const { container, notice, signal } = w;
  let chosen: string | undefined;
  const grips = () => [...container.querySelectorAll<HTMLElement>(GRIP)];
  const gripOf = (id: string) => container.querySelector<HTMLElement>(`[data-swap="${CSS.escape(id)}"]`);
  const placeOf = (id: string) => gripOf(id)?.closest(ITEM)?.getBoundingClientRect();
  const idOf = (item: HTMLElement) => (item.matches(GRIP) ? item : item.querySelector<HTMLElement>(GRIP)!).dataset.swap!;

  const mark = () => {
    if (chosen !== undefined && !gripOf(chosen)) chosen = undefined;
    const all = grips();
    for (const grip of all) {
      const on = grip.dataset.swap === chosen;
      grip.setAttribute('aria-pressed', String(on));
      grip.closest(ITEM)!.toggleAttribute('data-app-chosen', on);
    }
    notice.querySelector('span')!.textContent = (all.length < 2 ? '' : chosen !== undefined ? notice.dataset.second : notice.dataset.hint) ?? '';
  };
  const choose = (id: string | undefined) => {
    chosen = id;
    mark();
  };

  const calm = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const glide = (id: string, from?: DOMRect) => {
    const item = gripOf(id)?.closest<HTMLElement>(ITEM);
    if (!item || !from || calm()) return;
    const r = item.getBoundingClientRect();
    item.animate?.([{ transform: `translate(${from.left - r.left}px, ${from.top - r.top}px)`, zIndex: 1 }, { transform: 'none', zIndex: 1 }], { duration: 220, easing: 'ease-out' });
  };
  const show = (a: string, b: string, change: () => void, from = placeOf(a)) => {
    const other = placeOf(b);
    chosen = undefined;
    change();
    glide(a, from);
    glide(b, other);
    haptics('erfolg');
    announce(fill(w.swapped, { a: w.nameOf(a), b: w.nameOf(b) }));
  };
  /** `from`: where the released one is hovering. */
  const swap = (a: string, b: string, from?: DOMRect) => {
    show(a, b, () => w.swap(a, b), from);
    gripOf(a)?.focus({ preventScroll: true });
  };
  const tap = (id: string) => {
    if (chosen !== undefined && chosen !== id) return swap(chosen, id);
    choose(chosen === id ? undefined : id);
    haptics('leicht');
    announce(notice.textContent ?? '');
  };

  const { abbrechen: cancel } = drag({
    signal,
    container,
    strip: w.strip,
    atStore: (from, on, rect) => swap(idOf(from), idOf(on), rect),
    atTip: (item) => tap(idOf(item)),
  });
  container.addEventListener(
    'click',
    (e) => {
      const grip = (e.target as HTMLElement).closest<HTMLElement>(GRIP);
      if (grip) tap(grip.dataset.swap!);
    },
    { signal },
  );
  return { mark, choose, cancel, show };
}
