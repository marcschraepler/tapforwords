/** A second, unintended tap on the tile would otherwise hit “Stoppen” or “Zurück” of the large display. */
export const SPERRE_NACH_OEFFNEN_MS = 500;

/**
 * Swallows pointer clicks in the dialog shortly after it opens. Keyboard, switch control and screen readers trigger
 * clicks with `detail` 0 and stay free. Returns what has to be called on opening.
 */
export function sperreNachOeffnen(dialog: HTMLElement, signal: AbortSignal): () => void {
  let offenSeit = -Infinity;
  dialog.addEventListener(
    'click',
    (e) => {
      if (e.detail === 0 || performance.now() - offenSeit >= SPERRE_NACH_OEFFNEN_MS) return;
      e.preventDefault();
      e.stopPropagation();
    },
    { capture: true, signal },
  );
  return () => {
    offenSeit = performance.now();
  };
}
