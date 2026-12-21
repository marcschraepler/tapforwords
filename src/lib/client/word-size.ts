/** Below this size (in rem), an overlong single word should rather wrap than become unreadably small. */
const MIN_REM = 1.5;

/** Shrinks the font until the longest word fits on one line: whoever is looking for a word must see it in one piece. */
export function passeWortgroesseAn(el: HTMLElement): void {
  el.style.removeProperty('font-size');
  el.removeAttribute('data-umbruch');
  const breite = el.clientWidth;
  if (!breite || el.scrollWidth <= breite) return;
  const min = MIN_REM * parseFloat(getComputedStyle(document.documentElement).fontSize);
  let groesse = parseFloat(getComputedStyle(el).fontSize);
  while (groesse > min && el.scrollWidth > breite) {
    groesse = Math.max(min, Math.min(groesse - 1, Math.floor((groesse * breite) / el.scrollWidth)));
    el.style.fontSize = `${groesse}px`;
  }
  el.toggleAttribute('data-umbruch', el.scrollWidth > breite);
}

export function halteWortgroesse(el: HTMLElement, signal: AbortSignal): void {
  void document.fonts?.ready.then(() => !signal.aborted && passeWortgroesseAn(el));
  if (typeof ResizeObserver === 'undefined') return;
  let breite = 0;
  const beobachter = new ResizeObserver(() => {
    if (el.clientWidth === breite) return;
    breite = el.clientWidth;
    passeWortgroesseAn(el);
  });
  beobachter.observe(el);
  signal.addEventListener('abort', () => beobachter.disconnect());
}
