/** Screen readers only announce changes in a region that already existed; inside an open dialog only its own one counts. */
export function sageAn(text: string): void {
  const platz = document.querySelector<HTMLElement>('dialog[open] [data-sh-ansage]') ?? document.querySelector<HTMLElement>('[data-sh-ansage]');
  if (!platz) return;
  platz.textContent = '';
  requestAnimationFrame(() => (platz.textContent = text));
}
