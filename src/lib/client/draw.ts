import { STORAGE_KEYS } from '../constants';
import { beginStroke, mapImage, insSheet, isEmpty, canUndo, loadDrawing, clear, newDrawing, undo, setStrokeContinue, serialized, full, shownWidth, type Mapping, type Stroke, type Drawing } from '../drawing';
import { haptics } from './haptics';
import { announce } from './announcement';
import { remove, read, write } from './storage';

/**
 * Drawing surface: draw immediately with finger, pen or mouse. Own Pointer Events instead of a library
 * (comparison in docs/ios-hig-audit-and-design-system.md, section “Zeichnen”): fixed line width, round ends,
 * only slightly smoothed, so that dots, short strokes and shaky lines stay as they were drawn.
 *
 * The draft stays only on this device (localStorage) until “Leeren”, not in the data backup, not in analytics.
 */
export function drawingSurface(root: HTMLElement, signal: AbortSignal): void {
  const surface = root.querySelector<HTMLCanvasElement>('[data-app-canvas]');
  const frame = surface?.parentElement;
  const backButton = root.querySelector<HTMLButtonElement>('[data-app-draw-back]');
  const clearButton = root.querySelector<HTMLButtonElement>('[data-app-draw-clear]');
  const ctx = surface?.getContext('2d');
  if (!surface || !frame || !backButton || !clearButton || !ctx) return;

  let z: Drawing | null = loadDrawing(read(STORAGE_KEYS.DRAWING));
  let width = 0;
  let height = 0;
  let mapping: Mapping = { scale: 1, x: 0, y: 0 };
  let active: number | null = null;
  let changed = false;

  const colour = (name: string, replacement: string) => getComputedStyle(frame).getPropertyValue(name).trim() || replacement;

  const path = (s: Stroke) => {
    const p = new Path2D();
    const [x0, y0] = s[0];
    p.moveTo(x0, y0);
    // A single point needs a tiny stretch, otherwise the browser paints nothing with round ends.
    if (s.length === 1) p.lineTo(x0 + 0.01, y0);
    for (let i = 1; i < s.length - 1; i++) {
      const [x, y] = s[i];
      const [nx, ny] = s[i + 1];
      p.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2);
    }
    if (s.length > 1) p.lineTo(...s.at(-1)!);
    return p;
  };

  const male = () => {
    const dpr = Math.max(1, window.devicePixelRatio || 1);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, surface.width, surface.height);
    if (!z) return;
    ctx.setTransform(dpr * mapping.scale, 0, 0, dpr * mapping.scale, dpr * mapping.x, dpr * mapping.y);
    ctx.strokeStyle = colour('--app-ink', '#14283d');
    ctx.lineWidth = shownWidth(z, mapping.scale);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const s of z.striche) ctx.stroke(path(s));
  };

  const buttons = () => {
    backButton.setAttribute('aria-disabled', String(!z || !canUndo(z)));
    clearButton.setAttribute('aria-disabled', String(!z || isEmpty(z)));
  };

  const remember = () => {
    if (!changed) return;
    changed = false;
    if (!z || (isEmpty(z) && !canUndo(z))) remove(STORAGE_KEYS.DRAWING);
    else write(STORAGE_KEYS.DRAWING, serialized(z));
  };

  const adjust = () => {
    const r = surface.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return;
    const dpr = Math.max(1, window.devicePixelRatio || 1);
    width = r.width;
    height = r.height;
    surface.width = Math.round(width * dpr);
    surface.height = Math.round(height * dpr);
    // Refit only on a new size: while drawing, the picture must not move under the finger.
    if (z) mapping = mapImage(z, width, height);
    male();
  };

  const point = (e: PointerEvent) => {
    const r = surface.getBoundingClientRect();
    return insSheet(mapping, e.clientX - r.left, e.clientY - r.top);
  };

  surface.addEventListener(
    'pointerdown',
    (e) => {
      // A second finger does not draw and does not zoom: the surface belongs to the first.
      if (active !== null || (e.pointerType === 'mouse' && e.button !== 0)) return;
      e.preventDefault();
      if (!z || (isEmpty(z) && !canUndo(z))) {
        z = newDrawing(width, height);
        mapping = mapImage(z, width, height);
      }
      if (full(z)) return;
      active = e.pointerId;
      surface.setPointerCapture?.(e.pointerId);
      beginStroke(z, point(e));
      changed = true;
      male();
    },
    { signal },
  );
  surface.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerId !== active || !z) return;
      let updated = false;
      for (const k of e.getCoalescedEvents?.() ?? [e]) updated = setStrokeContinue(z, point(k)) || updated;
      if (updated) male();
    },
    { signal },
  );
  const end = (e: PointerEvent) => {
    if (e.pointerId !== active) return;
    active = null;
    buttons();
    remember();
  };
  surface.addEventListener('pointerup', end, { signal });
  surface.addEventListener('pointercancel', end, { signal });
  // Otherwise iOS Safari scrolls at the edges despite `touch-action`, and a double tap zooms.
  surface.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false, signal });

  backButton.addEventListener(
    'click',
    () => {
      if (!z || !canUndo(z)) return;
      const was = undo(z);
      haptics('leicht');
      changed = true;
      male();
      buttons();
      remember();
      if (was === 'leeren') announce(backButton.dataset.appAgain ?? '');
    },
    { signal },
  );
  clearButton.addEventListener(
    'click',
    () => {
      if (!z || !clear(z)) return;
      haptics('leicht');
      changed = true;
      male();
      buttons();
      remember();
      announce(clearButton.dataset.appEmptied ?? '');
    },
    { signal },
  );

  const size = new ResizeObserver(adjust);
  size.observe(surface);
  // Light/dark changes the ink; without repainting the old colour would remain.
  const colourChange = new MutationObserver(male);
  colourChange.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('visibilitychange', remember, { signal });
  window.addEventListener('pagehide', remember, { signal });
  signal.addEventListener('abort', () => {
    colourChange.disconnect();
    size.disconnect();
    remember();
  });

  adjust();
  buttons();
}
