let latest = 0;

/** Screen readers only announce changes in a region that already existed; inside an open dialog only its own one counts. */
export function announce(text: string): void {
  const slot = document.querySelector<HTMLElement>('dialog[open] [data-app-announcement]') ?? document.querySelector<HTMLElement>('[data-app-announcement]');
  if (!slot) return;
  slot.textContent = '';
  const mine = ++latest;
  requestAnimationFrame(() => {
    if (mine === latest) slot.textContent = text;
  });
}

/** Removes what no longer applies, including an announcement still waiting for its frame. */
export function clearAnnouncement(): void {
  latest++;
  document.querySelectorAll('[data-app-announcement]').forEach((slot) => (slot.textContent = ''));
}
