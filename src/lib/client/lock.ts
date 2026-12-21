/** A second, unintended tap on the tile would otherwise hit “Stoppen” or “Zurück” of the large display. */
export const LOCK_AFTER_OPEN_MS = 500;

/**
 * Swallows pointer clicks in the dialog shortly after it opens. Keyboard, switch control and screen readers trigger
 * clicks with `detail` 0 and stay free. Returns what has to be called on opening.
 */
export function lockAfterOpen(dialog: HTMLElement, signal: AbortSignal): () => void {
  let openSince = -Infinity;
  dialog.addEventListener(
    'click',
    (e) => {
      if (e.detail === 0 || performance.now() - openSince >= LOCK_AFTER_OPEN_MS) return;
      e.preventDefault();
      e.stopPropagation();
    },
    { capture: true, signal },
  );
  return () => {
    openSince = performance.now();
  };
}
