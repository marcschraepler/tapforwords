/** Ein zweiter, ungewollter Tipp auf die Kachel träfe sonst „Stoppen“ oder „Zurück“ der Großanzeige. */
export const SPERRE_NACH_OEFFNEN_MS = 500;

/**
 * Schluckt Zeigerklicks im Dialog kurz nach dem Öffnen. Tastatur, Schaltersteuerung und Screenreader lösen
 * Klicks mit `detail` 0 aus und bleiben frei. Gibt zurück, was beim Öffnen aufzurufen ist.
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
