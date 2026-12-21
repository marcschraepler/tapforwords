/** Screen readers only announce changes in a region that already existed; inside an open dialog only its own one counts. */
export function announce(text: string): void {
  const slot = document.querySelector<HTMLElement>('dialog[open] [data-app-announcement]') ?? document.querySelector<HTMLElement>('[data-app-announcement]');
  if (!slot) return;
  slot.textContent = '';
  requestAnimationFrame(() => (slot.textContent = text));
}
