import { STORAGE_KEYS } from '../constants';
import { beginStroke, mapImage, insSheet, isEmpty, canUndo, clear, newDrawing, undo, setStrokeContinue, setPhoto, photosOf, withoutPhotos, full, shownWidth, type Mapping, type Stroke, type Drawing } from '../drawing';
import { haptics } from './haptics';
import { announce } from './announcement';
import { pastedImage } from './paste-image';
import { fetchPhotos, forgetDraft, hasUnsavedDraft, heldPhoto, holdPhoto, readDraft, removeLeftovers, saveDraft } from './drawing-draft';
import { shrink } from './shrink-image';
import { read } from './storage';
import { pageTexts } from './texts';

/** Only a slow photo needs a word; for a fast one it would just flash up. */
const LOADING_AFTER_MS = 400;
/** Light edge around a stroke on a photo, in CSS pixels on each side. */
const EDGE = 2.5;

/**
 * Drawing surface: draw immediately with finger, pen or mouse. Own Pointer Events instead of a library
 * (comparison in docs/ios-hig-audit-and-design-system.md, section “Zeichnen”): fixed line width, round ends,
 * only slightly smoothed, so that dots, short strokes and shaky lines stay as they were drawn.
 *
 * One can also draw on a photo of one's own. It is the sheet, not a picture beside it, and strokes get a light edge there.
 *
 * The draft stays only on this device (drawing-draft.ts) until “Neu beginnen”, not in the data backup, not in analytics.
 */
export function drawingSurface(root: HTMLElement, signal: AbortSignal): void {
  const surface = root.querySelector<HTMLCanvasElement>('[data-app-canvas]');
  const frame = surface?.parentElement;
  const backButton = root.querySelector<HTMLButtonElement>('[data-app-draw-back]');
  const clearButton = root.querySelector<HTMLButtonElement>('[data-app-draw-clear]');
  const photoButton = root.querySelector<HTMLButtonElement>('[data-app-draw-photo]');
  const photoLabel = root.querySelector<HTMLElement>('[data-app-draw-photo-label]');
  const photoField = root.querySelector<HTMLInputElement>('[data-app-draw-photo-field]');
  const message = root.querySelector<HTMLElement>('[data-app-draw-message]');
  const ctx = surface?.getContext('2d');
  if (!surface || !frame || !backButton || !clearButton || !photoButton || !photoLabel || !photoField || !message || !ctx) return;
  const texts = photoButton.dataset;

  let z: Drawing | null = readDraft();
  /** The decoded photo that belongs on the sheet. */
  let image: { id: string; picture: ImageBitmap } | null = null;
  /** Number of the latest choice; an earlier one that finishes later is discarded. */
  let choice = 0;
  let choosing = false;
  let reported = false;
  let width = 0;
  let height = 0;
  let mapping: Mapping = { scale: 1, x: 0, y: 0 };
  let active: number | null = null;
  let activeKind = '';
  /** What was pasted last: a paste key held down must not push the drawing out of the history. */
  let pasted: { foto: string; size: number; type: string } | null = null;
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
    // Strokes without their photo would mean something else.
    if (!z || (z.foto && image?.id !== z.foto)) return;
    ctx.setTransform(dpr * mapping.scale, 0, 0, dpr * mapping.scale, dpr * mapping.x, dpr * mapping.y);
    const lineWidth = shownWidth(z, mapping.scale);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const paths = z.striche.map(path);
    if (z.foto && image) {
      ctx.drawImage(image.picture, 0, 0, z.b, z.h);
      // All edges first, so that crossing strokes stay connected.
      ctx.strokeStyle = colour('--app-mark-edge', '#ffffff');
      ctx.lineWidth = lineWidth + (2 * EDGE) / mapping.scale;
      for (const p of paths) ctx.stroke(p);
    }
    ctx.strokeStyle = z.foto ? colour('--app-mark', '#c8102e') : colour('--app-ink', '#14283d');
    ctx.lineWidth = lineWidth;
    for (const p of paths) ctx.stroke(p);
  };

  const say = (text: string) => {
    message.textContent = text;
    message.hidden = !text;
  };

  const buttons = () => {
    backButton.setAttribute('aria-disabled', String(!z || !canUndo(z)));
    clearButton.setAttribute('aria-disabled', String(!z || isEmpty(z)));
    photoLabel.textContent = (z?.foto ? texts.appChange : texts.appChoose) ?? '';
    surface.setAttribute('aria-label', (z?.foto ? texts.appWithPhoto : texts.appSurface) ?? '');
  };

  const remember = () => {
    if (!changed) return;
    changed = false;
    void saveDraft(!z || (isEmpty(z) && !canUndo(z)) ? null : z).then((saved) => {
      if (saved || reported || signal.aborted || !z?.foto) return;
      reported = true;
      say(texts.appNotKept ?? '');
    });
  };

  /** Ends the current stroke, also when its end never arrives: switching apps, a call, a lost finger. */
  const finishStroke = () => {
    if (active === null) return;
    active = null;
    buttons();
    remember();
  };

  const refit = () => {
    if (z) mapping = mapImage(z, width, height);
    male();
  };

  const releaseImage = () => {
    image?.picture.close();
    image = null;
  };

  /** Shows the photo of the current sheet, also after “Rückgängig”. */
  const showPhoto = async () => {
    const id = z?.foto;
    if (id !== undefined && image?.id === id) return;
    releaseImage();
    const file = id === undefined ? undefined : heldPhoto(id);
    if (!id || !file) return;
    const picture = await createImageBitmap(file).catch(() => null);
    if (signal.aborted || z?.foto !== id || image) return picture?.close();
    if (!picture) return dropPhotos(new Set([id]), true);
    image = { id, picture };
    male();
  };

  /** A photo is gone or unreadable: what was drawn on it has lost its meaning, everything before it returns. */
  const dropPhotos = (missing: ReadonlySet<string>, forGood: boolean) => {
    const visible = z?.foto !== undefined && missing.has(z.foto);
    active = null;
    z = z && withoutPhotos(z, missing);
    changed = forGood;
    refit();
    buttons();
    remember();
    void showPhoto();
    if (visible) say(pageTexts().t.photoBroken);
  };

  const loadPhotos = async () => {
    const ids = z ? photosOf(z) : [];
    if (ids.length === 0) return;
    try {
      const missing = await fetchPhotos(ids);
      if (signal.aborted) return;
      if (missing.size > 0) dropPhotos(missing, true);
      else await showPhoto();
    } catch {
      // Unreadable now is not gone for good: the stored draft stays until something new is drawn.
      if (!signal.aborted) dropPhotos(new Set(ids.filter((id) => !heldPhoto(id))), false);
    }
  };

  const takePhoto = async (file: File) => {
    const mine = ++choice;
    choosing = true;
    say('');
    const slow = setTimeout(() => say(texts.appLoading ?? ''), LOADING_AFTER_MS);
    try {
      const small = await shrink(file);
      const picture = await createImageBitmap(small);
      if (mine !== choice || signal.aborted) return picture.close();
      // Before the photo is held: saving the stroke clears away photos the drawing does not know yet.
      finishStroke();
      const id = crypto.randomUUID();
      holdPhoto(id, small);
      z ??= newDrawing(width, height);
      setPhoto(z, id, picture.width, picture.height, width, height);
      releaseImage();
      image = { id, picture };
      say('');
      reported = false;
      changed = true;
      refit();
      buttons();
      remember();
      announce(texts.appWithPhoto ?? '');
      return id;
    } catch {
      if (mine === choice && !signal.aborted) say(pageTexts().t.photoBroken);
    } finally {
      clearTimeout(slow);
      if (mine === choice) choosing = false;
    }
  };

  /** Another tab has deleted the user's own data: a photo must not come back from the memory of this one. */
  const check = () => {
    if (!z || photosOf(z).length === 0 || hasUnsavedDraft() || read(STORAGE_KEYS.DRAWING) !== null) return;
    forgetDraft();
    active = null;
    z = null;
    releaseImage();
    male();
    buttons();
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
    refit();
  };

  const point = (e: PointerEvent) => {
    const r = surface.getBoundingClientRect();
    return insSheet(mapping, e.clientX - r.left, e.clientY - r.top);
  };

  surface.addEventListener(
    'pointerdown',
    (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (active !== null) {
        if (e.pointerType === 'pen' && activeKind === 'touch') {
          // The hand usually touches down before the pen it holds: its mark was not meant.
          active = null;
          if (z) undo(z);
          male();
          buttons();
        } else if (e.isPrimary && e.pointerType === activeKind) finishStroke();
        // A second finger does not draw and does not zoom: the surface belongs to the first.
        else return;
      }
      e.preventDefault();
      // The photo replaces the sheet in a moment; a finger resting there from the photo picker must not draw on the old one.
      if (choosing) return;
      say('');
      if (!z || (isEmpty(z) && !canUndo(z))) {
        z = newDrawing(width, height);
        mapping = mapImage(z, width, height);
      }
      if (full(z)) return;
      active = e.pointerId;
      activeKind = e.pointerType;
      try {
        surface.setPointerCapture?.(e.pointerId);
      } catch {
        /* already lifted again: a dot needs no capture */
      }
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
      const between = e.getCoalescedEvents?.() ?? [];
      // Some browsers know the function but leave its list empty.
      for (const k of between.length > 0 ? between : [e]) updated = setStrokeContinue(z, point(k)) || updated;
      if (updated) male();
    },
    { signal },
  );
  const end = (e: PointerEvent) => {
    if (e.pointerId === active) finishStroke();
  };
  surface.addEventListener('pointerup', end, { signal });
  surface.addEventListener('pointercancel', end, { signal });
  surface.addEventListener('lostpointercapture', end, { signal });
  // Otherwise iOS Safari scrolls at the edges despite `touch-action`, and a double tap zooms.
  surface.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false, signal });

  backButton.addEventListener(
    'click',
    () => {
      if (choosing) return;
      // Otherwise a finger still on the surface would continue the stroke before.
      finishStroke();
      if (!z || !canUndo(z)) return;
      say('');
      const was = undo(z);
      haptics('leicht');
      changed = true;
      if (was === 'strich') male();
      else {
        void showPhoto();
        refit();
      }
      buttons();
      remember();
      if (was === 'strich') return;
      announce((z.foto ? texts.appWithPhoto : isEmpty(z) ? texts.appSurface : backButton.dataset.appAgain) ?? '');
    },
    { signal },
  );
  clearButton.addEventListener(
    'click',
    () => {
      if (choosing) return;
      finishStroke();
      if (!z || !clear(z, width, height)) return;
      say('');
      haptics('leicht');
      changed = true;
      void showPhoto();
      refit();
      buttons();
      remember();
      announce(clearButton.dataset.appEmptied ?? '');
    },
    { signal },
  );

  let focused = false;
  photoButton.addEventListener(
    'click',
    () => {
      focused = document.activeElement === photoButton;
      // Otherwise choosing the same photo again would not count as a change.
      photoField.value = '';
      photoField.click();
    },
    { signal },
  );
  const refocus = () => focused && photoButton.focus();
  photoField.addEventListener('cancel', refocus, { signal });
  photoField.addEventListener(
    'change',
    () => {
      refocus();
      const file = photoField.files?.[0];
      if (file) void takePhoto(file);
    },
    { signal },
  );

  // Like choosing a photo: what was there before stays one step back under “Rückgängig”.
  document.addEventListener(
    'paste',
    (e) => {
      const file = pastedImage(e);
      if (!file || choosing || (pasted && pasted.foto === z?.foto && pasted.size === file.size && pasted.type === file.type)) return;
      e.preventDefault();
      void takePhoto(file).then((foto) => {
        if (foto) pasted = { foto, size: file.size, type: file.type };
      });
    },
    { signal },
  );

  const size = new ResizeObserver(adjust);
  size.observe(surface);
  // Light/dark changes the ink; without repainting the old colour would remain.
  const colourChange = new MutationObserver(male);
  colourChange.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && finishStroke(), { signal });
  document.addEventListener('visibilitychange', remember, { signal });
  document.addEventListener('visibilitychange', check, { signal });
  window.addEventListener('storage', check, { signal });
  window.addEventListener('pageshow', check, { signal });
  window.addEventListener('pagehide', remember, { signal });
  signal.addEventListener('abort', () => {
    colourChange.disconnect();
    size.disconnect();
    remember();
    releaseImage();
  });

  adjust();
  buttons();
  removeLeftovers(z);
  void loadPhotos();
}
