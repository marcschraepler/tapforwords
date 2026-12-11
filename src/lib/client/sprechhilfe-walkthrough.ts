import { DESKTOP } from '../sprechhilfe-desktop';
import { haptik } from './haptik';
import { lies, schreibe, STORAGE_KEYS } from './sprechhilfe-speicher';

const NUTZUNG = [
  STORAGE_KEYS.SPRECHHILFE_ERSTINFO,
  STORAGE_KEYS.SPRECHHILFE_EINSTELLUNGEN,
  STORAGE_KEYS.SPRECHHILFE_SAETZE,
  STORAGE_KEYS.SPRECHHILFE_VERLAUF,
];

/**
 * Dezenter, nicht-blockierender 3-Schritte-Einstieg beim allerersten mobilen Besuch, auch in der installierten App:
 * 1. Schmale Hinweiskarte + ruhige Hervorhebung auf „Durst“ (App bleibt voll bedienbar).
 * 2. Einzeiler in der Großanzeige beim ersten Kachel-Tipp.
 * 3. Kurze Abschlussmeldung nach „Zurück“, danach dauerhaft beendet.
 */
export function walkthrough(
  root: HTMLElement,
  dialog: HTMLDialogElement | null,
  signal: AbortSignal,
): () => void {
  const karte = root.querySelector<HTMLElement>('[data-sh-walkthrough]');
  if (!karte || window.matchMedia?.(DESKTOP).matches === true) return () => undefined;
  if (NUTZUNG.some((k) => lies(k) !== null)) return () => undefined;

  const titel = karte.querySelector<HTMLElement>('[data-sh-wt-titel]');
  const text = karte.querySelector<HTMLElement>('[data-sh-wt-text]');
  const schliessen = karte.querySelector<HTMLButtonElement>('[data-sh-wt-zu]');
  const grossHinweis = root.querySelector<HTMLElement>('[data-sh-wt-gross]');
  const durstKachel = root.querySelector<HTMLElement>('[data-sh-start] li[data-sh-id="durst"] .sh-kachel');
  const schritt3 = karte.dataset.shWtEnde ?? '';

  let stufe: 1 | 2 | 3 | 0 = 1;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const beende = () => {
    clearTimeout(timer);
    stufe = 0;
    karte.hidden = true;
    if (grossHinweis) grossHinweis.hidden = true;
    durstKachel?.classList.remove('sh-kachel-einladung');
    schreibe(STORAGE_KEYS.SPRECHHILFE_ERSTINFO, 'gesehen');
  };

  karte.hidden = false;
  durstKachel?.classList.add('sh-kachel-einladung');

  schliessen?.addEventListener(
    'click',
    () => {
      haptik('leicht');
      beende();
    },
    { signal },
  );

  dialog?.addEventListener(
    'close',
    () => {
      if (stufe !== 2) return;
      stufe = 3;
      if (grossHinweis) grossHinweis.hidden = true;
      if (titel) titel.hidden = true;
      if (text && schritt3) text.textContent = schritt3;
      schreibe(STORAGE_KEYS.SPRECHHILFE_ERSTINFO, 'gesehen');
      timer = setTimeout(beende, 7000);
    },
    { signal },
  );

  root.addEventListener(
    'click',
    (e) => {
      if (stufe !== 3) return;
      if ((e.target as HTMLElement).closest('[data-sh-walkthrough]')) return;
      beende();
    },
    { capture: true, signal },
  );

  signal.addEventListener('abort', () => clearTimeout(timer));

  return () => {
    if (stufe === 1) {
      stufe = 2;
      schreibe(STORAGE_KEYS.SPRECHHILFE_ERSTINFO, 'gesehen');
      durstKachel?.classList.remove('sh-kachel-einladung');
      if (grossHinweis) grossHinweis.hidden = false;
    } else if (stufe === 3) {
      beende();
    }
  };
}
