/** Below this size (in rem), an overlong single word should rather wrap than become unreadably small. */
const MIN_REM = 1.5;

/** Shrinks the font until the longest word fits on one line: whoever is looking for a word must see it in one piece. */
export function adjustWordSize(el: HTMLElement): void {
  el.style.removeProperty('font-size');
  el.removeAttribute('data-umbruch');
  const width = el.clientWidth;
  if (!width || el.scrollWidth <= width) return;
  const min = MIN_REM * parseFloat(getComputedStyle(document.documentElement).fontSize);
  let size = parseFloat(getComputedStyle(el).fontSize);
  while (size > min && el.scrollWidth > width) {
    size = Math.max(min, Math.min(size - 1, Math.floor((size * width) / el.scrollWidth)));
    el.style.fontSize = `${size}px`;
  }
  el.toggleAttribute('data-umbruch', el.scrollWidth > width);
}

export function keepWordSize(el: HTMLElement, signal: AbortSignal): void {
  void document.fonts?.ready.then(() => !signal.aborted && adjustWordSize(el));
  if (typeof ResizeObserver === 'undefined') return;
  let width = 0;
  const observer = new ResizeObserver(() => {
    if (el.clientWidth === width) return;
    width = el.clientWidth;
    adjustWordSize(el);
  });
  observer.observe(el);
  signal.addEventListener('abort', () => observer.disconnect());
}
