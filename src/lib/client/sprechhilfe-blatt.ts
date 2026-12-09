/**
 * Macht `<dialog>`-Bottom-Sheets per Tipp auf den Backdrop oder Wischen nach unten (> 110 px) schließbar.
 * Die hohe Schwelle und der Start erst bei `scrollTop <= 0` verhindern versehentliches Schließen bei Tremor;
 * es wird stets die übergebene `schliesse`-Funktion (z. B. mit Verwerfen-Schutz) aufgerufen.
 */
export function macheBlattSchliessbar(dialog: HTMLDialogElement | null, schliesse: () => void, signal: AbortSignal): void {
  if (!dialog) return;

  dialog.addEventListener(
    'click',
    (e) => {
      if (e.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      const ausserhalb = e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right;
      if (ausserhalb) schliesse();
    },
    { signal },
  );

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
      if (delta > 110) schliesse();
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
