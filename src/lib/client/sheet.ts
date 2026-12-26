import { DESKTOP } from '../desktop';

/**
 * Makes `<dialog>` bottom sheets closable by tapping the backdrop or swiping down (> 110 px).
 * The high threshold and starting only at `scrollTop <= 0` prevent accidental closing with tremor;
 * the passed `schliesse` function (e.g. with discard protection) is always called.
 */
export function makeSheetClosable(dialog: HTMLDialogElement | null, close: () => void, signal: AbortSignal): void {
  if (!dialog) return;

  const beside = (e: MouseEvent): boolean => {
    if (e.target !== dialog) return false;
    const r = dialog.getBoundingClientRect();
    return e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right;
  };
  // Selecting text and letting go beside the sheet also counts as a click there, but was not meant to close it.
  let pressedBeside = true;
  dialog.addEventListener('pointerdown', (e) => (pressedBeside = beside(e)), { signal });
  dialog.addEventListener('click', (e) => pressedBeside && beside(e) && close(), { signal });

  let startY: number | null = null;
  dialog.addEventListener(
    'touchstart',
    (e) => {
      startY = dialog.scrollTop <= 0 && e.touches.length === 1 ? e.touches[0].clientY : null;
    },
    { passive: true, signal },
  );
  dialog.addEventListener(
    'touchmove',
    (e) => {
      if (startY === null) return;
      const delta = Math.max(0, e.touches[0].clientY - startY);
      if (delta > 0) dialog.style.transform = `translateY(${delta * 0.65}px)`;
    },
    { passive: true, signal },
  );
  dialog.addEventListener(
    'touchend',
    (e) => {
      if (startY === null) return;
      const delta = e.changedTouches[0].clientY - startY;
      startY = null;
      dialog.style.transform = '';
      if (delta > 110) close();
    },
    { passive: true, signal },
  );
  dialog.addEventListener(
    'touchcancel',
    () => {
      startY = null;
      dialog.style.transform = '';
    },
    { passive: true, signal },
  );
}

/** On desktop the sheet fills the phone frame like the screen on a phone; dialogs in the top layer need fixed dimensions for this. */
export function alignSheet(dialog: HTMLDialogElement, root: HTMLElement): void {
  const asApp = window.matchMedia?.('(display-mode: standalone)').matches === true;
  if (window.matchMedia?.(DESKTOP).matches !== true || asApp || root.closest('.app-workplace')) {
    dialog.style.left = '';
    dialog.style.bottom = '';
    dialog.style.width = '';
    dialog.style.height = '';
    dialog.style.maxHeight = '';
    return;
  }
  const r = root.getBoundingClientRect();
  const edge = parseFloat(getComputedStyle(root).borderLeftWidth) || 0;
  dialog.style.left = `${r.left + edge}px`;
  dialog.style.bottom = `${Math.max(0, window.innerHeight - (r.bottom - edge))}px`;
  dialog.style.width = `${Math.max(0, r.width - 2 * edge)}px`;
  // Only the visible part: on a scrolled page the button to close would otherwise lie outside the window.
  const height = `${Math.max(0, Math.min(r.bottom - edge, window.innerHeight) - Math.max(r.top + edge, 0))}px`;
  dialog.style.height = height;
  dialog.style.maxHeight = height;
}
