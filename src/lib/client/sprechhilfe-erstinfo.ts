import { macheBlattSchliessbar } from './sprechhilfe-blatt';
import { schreibe, STORAGE_KEYS } from './sprechhilfe-speicher';

/**
 * Schließen („×“, „starten“, Escape, Tipp daneben) und „Mehr erfahren“ merken sich das.
 * Der Sprachwechsel nicht: Die andere Sprache erklärt sich noch einmal.
 */
export function erstinfo(root: HTMLElement, signal: AbortSignal): void {
  const info = root.querySelector<HTMLDialogElement>('[data-sh-erstinfo]');
  if (!info) return;
  const gesehen = () => schreibe(STORAGE_KEYS.SPRECHHILFE_ERSTINFO, 'gesehen');
  macheBlattSchliessbar(info, () => info.close(), signal);
  info.addEventListener(
    'click',
    (e) => {
      const ziel = e.target as HTMLElement;
      if (ziel.closest('[data-sh-erstinfo-mehr]')) gesehen();
      if (ziel.closest('[data-sh-erstinfo-zu]')) info.close();
    },
    { signal },
  );
  info.addEventListener('close', gesehen, { signal });
}
