/** Below this size, an overlong single word should rather wrap than become unreadably small. */
const MIN_REM = 1.5;
/** With enlarged text the limit in rem would break words that still fit at a very large size. */
const MIN_PX = 32;

/** Shrinks the font until the longest word fits on one line: whoever is looking for a word must see it in one piece. */
export function adjustWordSize(el: HTMLElement): void {
  el.style.removeProperty('font-size');
  el.removeAttribute('data-wrap');
  const width = el.clientWidth;
  if (!width || el.scrollWidth <= width) return;
  const min = Math.min(MIN_PX, MIN_REM * parseFloat(getComputedStyle(document.documentElement).fontSize));
  let size = parseFloat(getComputedStyle(el).fontSize);
  while (size > min && el.scrollWidth > width) {
    size = Math.max(min, Math.min(size - 1, Math.floor((size * width) / el.scrollWidth)));
    el.style.fontSize = `${size}px`;
  }
  el.toggleAttribute('data-wrap', el.scrollWidth > width);
}

export function keepWordSize(el: HTMLElement, signal: AbortSignal): void {
  void document.fonts?.ready.then(() => !signal.aborted && adjustWordSize(el));
  // The letters of a script load only when they are first shown.
  document.fonts?.addEventListener('loadingdone', () => adjustWordSize(el), { signal });
  if (typeof ResizeObserver === 'undefined') return;
  let last = '';
  const observer = new ResizeObserver(() => {
    const now = `${el.clientWidth} ${getComputedStyle(document.documentElement).fontSize}`;
    if (now === last && el.scrollWidth <= el.clientWidth) return;
    last = now;
    adjustWordSize(el);
  });
  observer.observe(el);
  signal.addEventListener('abort', () => observer.disconnect());
}
