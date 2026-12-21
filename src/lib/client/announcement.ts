/** Screen readers only announce changes in a region that already existed; inside an open dialog only its own one counts. */
export function announce(text: string): void {
  const slot = document.querySelector<HTMLElement>('dialog[open] [data-sh-ansage]') ?? document.querySelector<HTMLElement>('[data-sh-ansage]');
  if (!slot) return;
  slot.textContent = '';
  requestAnimationFrame(() => (slot.textContent = text));
}
