/** Screenreader melden nur Änderungen in einem Bereich, der schon da war; im offenen Dialog zählt nur dessen eigener. */
export function sageAn(text: string): void {
  const platz = document.querySelector<HTMLElement>('dialog[open] [data-sh-ansage]') ?? document.querySelector<HTMLElement>('[data-sh-ansage]');
  if (!platz) return;
  platz.textContent = '';
  requestAnimationFrame(() => (platz.textContent = text));
}
