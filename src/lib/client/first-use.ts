import { read, write, STORAGE_KEYS } from './storage';

let done = false;

/**
 * Places the first-visit guidance just below the tiles and lets a tap on it close it. The animation is a demonstration,
 * not a task: the first touch or key press anywhere stops it.
 */
export function showFirstUse(root: HTMLElement, signal: AbortSignal): void {
  if (!root.hasAttribute('data-app-firstvisit')) return;
  const panel = root.querySelector<HTMLElement>('[data-app-firstuse]');
  const tiles = root.querySelector<HTMLElement>('[data-app-start] [data-app-tiles]');
  if (!panel || !tiles) return;
  const calm = () => root.setAttribute('data-app-calm', '');
  root.addEventListener('pointerdown', calm, { once: true, signal });
  root.addEventListener('keydown', calm, { once: true, signal });
  // Absolute children of a flex column have no usable static position, so the panel is placed by measuring.
  // It lies over the page buttons, which nobody needs first; tiles, answers, card and settings stay free. Where the text
  // is too tall for that gap (large text, low screens) it goes over the header instead.
  const answers = root.querySelector<HTMLElement>('.app-yn');
  const place = () => {
    if (!root.hasAttribute('data-app-firstvisit')) return;
    const start = tiles.parentElement!.getBoundingClientRect().top;
    const box = tiles.getBoundingClientRect();
    const distance = 9;
    const answersBox = answers?.getBoundingClientRect();
    const beside = !answersBox || answersBox.top < box.bottom;
    const limit = beside ? window.innerHeight : answersBox.top;
    const below = box.bottom + distance + panel.offsetHeight <= limit;
    // At strongly enlarged text the panel is taller than the header; its × must not leave the screen.
    const highest = (root.querySelector('.app-bar')?.getBoundingClientRect().top ?? 0) - start;
    panel.style.top = `${below ? box.bottom - start + distance : Math.max(box.top - start - panel.offsetHeight - distance, highest)}px`;
    panel.toggleAttribute('data-app-above', !below);
    panel.setAttribute('data-app-placed', '');
  };
  place();
  const watch = new ResizeObserver(place);
  watch.observe(tiles);
  watch.observe(panel);
  signal.addEventListener('abort', () => watch.disconnect());
  const close = (focusTiles: boolean) => {
    endFirstUse(root);
    watch.disconnect();
    // The button disappears with the panel; focus goes where the guidance pointed.
    if (focusTiles) tiles.querySelector<HTMLElement>('li:not([hidden]) .app-tile')?.focus();
  };
  // The whole panel closes, not only the ×: it covers the page buttons, and a tap there must not stay without effect.
  panel.addEventListener('click', () => close(true), { signal });
  // With the keyboard nobody taps the panel away, and the focus must never sit on something it hides.
  root.addEventListener(
    'focusin',
    (e) => {
      const control = e.target as HTMLElement;
      if (!root.hasAttribute('data-app-firstvisit') || panel.contains(control)) return;
      const [a, b] = [control.getBoundingClientRect(), panel.getBoundingClientRect()];
      if (control.matches('[data-app-page]') && a.top < b.bottom && a.bottom > b.top) close(false);
    },
    { signal },
  );
  document.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape' && root.hasAttribute('data-app-firstvisit') && !document.querySelector('dialog[open]')) close(panel.contains(document.activeElement));
    },
    { signal },
  );
}

/** The first large view or a tap on the panel ends the guidance for good. */
export function endFirstUse(root: HTMLElement): void {
  root.removeAttribute('data-app-firstvisit');
  // Without storage the guidance comes back on the next visit; one try per page load avoids repeated storage error reports.
  if (done) return;
  done = true;
  if (read(STORAGE_KEYS.FIRST_USE) === null) write(STORAGE_KEYS.FIRST_USE, 'gesehen');
}
