import { trackUmami } from '../umami-track';
import { DESKTOP } from '../sprechhilfe-desktop';
import { haptik } from './haptik';
import { lies, schreibe, STORAGE_KEYS } from './sprechhilfe-speicher';

const NUTZUNG = [
  STORAGE_KEYS.SPRECHHILFE_ERSTINFO,
  STORAGE_KEYS.SPRECHHILFE_EINSTELLUNGEN,
  STORAGE_KEYS.SPRECHHILFE_SAETZE,
  STORAGE_KEYS.SPRECHHILFE_VERLAUF,
];

/** Die Höhe läuft mit auf null, damit der Inhalt darunter nachrückt statt zu springen. */
function blendeAus(karte: HTMLElement) {
  if (!karte.animate || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true) {
    karte.hidden = true;
    return;
  }
  const abstand = parseFloat(getComputedStyle(karte.parentElement!).rowGap) || 0;
  karte.style.overflow = 'hidden';
  karte.style.minHeight = '0';
  karte.animate(
    [
      { height: `${karte.offsetHeight}px`, opacity: 1 },
      { height: '0px', opacity: 0, paddingBlock: '0px', borderBlockWidth: '0px', marginTop: '0px', marginBottom: `${-abstand}px` },
    ],
    { duration: 200, easing: 'ease' },
  ).onfinish = () => {
    karte.hidden = true;
  };
}

/**
 * Nicht-blockierender Einstieg beim allerersten mobilen Besuch, auch in der installierten App:
 * Hinweiskarte plus Hervorhebung auf „Durst“; beim ersten Kachel-Tipp ein Einzeiler in der Großanzeige.
 */
export function walkthrough(root: HTMLElement, dialog: HTMLDialogElement | null, signal: AbortSignal): () => void {
  const karte = root.querySelector<HTMLElement>('[data-sh-walkthrough]');
  if (!karte || window.matchMedia?.(DESKTOP).matches === true) return () => undefined;
  if (NUTZUNG.some((k) => lies(k) !== null)) return () => undefined;

  const grossHinweis = root.querySelector<HTMLElement>('[data-sh-wt-gross]');
  const durstKachel = root.querySelector<HTMLElement>('[data-sh-start] li[data-sh-id="durst"] .sh-kachel');
  let offen = true;

  const beende = (weg: 'verstanden' | 'angetippt') => {
    trackUmami('sprechhilfe-onboarding-abgeschlossen', { weg });
    offen = false;
    blendeAus(karte);
    durstKachel?.classList.remove('sh-kachel-einladung');
    schreibe(STORAGE_KEYS.SPRECHHILFE_ERSTINFO, 'gesehen');
  };

  karte.hidden = false;
  trackUmami('sprechhilfe-onboarding-angezeigt');
  durstKachel?.classList.add('sh-kachel-einladung');

  karte.querySelector<HTMLButtonElement>('[data-sh-wt-zu]')?.addEventListener(
    'click',
    () => {
      haptik('leicht');
      beende('verstanden');
    },
    { signal },
  );

  dialog?.addEventListener(
    'close',
    () => {
      if (grossHinweis) grossHinweis.hidden = true;
    },
    { signal },
  );

  return () => {
    if (!offen) return;
    beende('angetippt');
    if (grossHinweis) grossHinweis.hidden = false;
  };
}
