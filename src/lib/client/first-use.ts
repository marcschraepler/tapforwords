import { read, write, STORAGE_KEYS } from './storage';

let done = false;

/**
 * Places the first-visit guidance just above the tiles and lets a tap on it close it. The animation is a demonstration,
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
  // In landscape the room above the tiles is the answer row; covering “Yes” and “No” would hide communication, so the
  // panel lies over the aphasia card instead, without the pointer.
  const landscape = matchMedia('(max-height: 480px)');
  const card = root.querySelector<HTMLElement>('.app-idcard-area');
  const place = () => {
    if (!root.hasAttribute('data-app-firstvisit')) return;
    const start = tiles.parentElement!.getBoundingClientRect().top;
    const overCard = landscape.matches && card !== null;
    panel.toggleAttribute('data-app-over-card', overCard);
    // At strongly enlarged text the panel is taller than the room above the tiles; its × must not end up under the title.
    const highest = (root.querySelector('.app-bar')?.getBoundingClientRect().bottom ?? 0) - start;
    const pointer = parseFloat(getComputedStyle(panel, '::after').borderTopWidth) || 12;
    panel.style.top = overCard
      ? `${card.getBoundingClientRect().top - start}px`
      : `${Math.max(tiles.getBoundingClientRect().top - start - panel.offsetHeight - pointer - 6, highest)}px`;
    panel.setAttribute('data-app-placed', '');
  };
  landscape.addEventListener('change', place, { signal });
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
  // The whole panel closes, not only the ×: it covers “Previous” and “Next”, and a tap there must not stay without effect.
  panel.addEventListener('click', () => close(true), { signal });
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
