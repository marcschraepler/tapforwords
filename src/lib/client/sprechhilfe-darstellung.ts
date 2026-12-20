import { pruefeDarstellung, type Darstellung } from '../sprechhilfe-darstellung';
import { entferne, lies, schreibe, STORAGE_KEYS } from './sprechhilfe-speicher';
import { markiere } from './sprechhilfe-wahl';

/** Aus `DARSTELLUNG_SKRIPT`; `wahl` überbrückt einen Browser, der das Speichern verweigert. */
declare global {
  interface Window {
    shDarstellung?: { wahl: Darstellung | null; lies: () => Darstellung; wende: () => void };
  }
}

export const leseDarstellung = (): Darstellung => window.shDarstellung?.lies() ?? pruefeDarstellung(lies(STORAGE_KEYS.SPRECHHILFE_DARSTELLUNG));

/** Wirkt sofort; `false`, wenn der Browser das Speichern verweigert. */
export function setzeDarstellung(wahl: Darstellung): boolean {
  if (wahl === 'hell') entferne(STORAGE_KEYS.SPRECHHILFE_DARSTELLUNG);
  else schreibe(STORAGE_KEYS.SPRECHHILFE_DARSTELLUNG, wahl);
  const gespeichert = pruefeDarstellung(lies(STORAGE_KEYS.SPRECHHILFE_DARSTELLUNG)) === wahl;
  if (window.shDarstellung) {
    window.shDarstellung.wahl = gespeichert ? null : wahl;
    window.shDarstellung.wende();
  }
  return gespeichert;
}

export function darstellungWahl(root: HTMLElement, signal: AbortSignal): void {
  const gruppe = root.querySelector<HTMLElement>('[data-sh-darstellung-wahl]');
  if (!gruppe) return;
  const knoepfe = [...gruppe.querySelectorAll<HTMLElement>('[data-sh-darstellung]')];
  const zeige = () => markiere(knoepfe, (k) => k.dataset.shDarstellung === leseDarstellung());
  zeige();
  document.addEventListener('sh-darstellung', zeige, { signal });
  gruppe.addEventListener(
    'click',
    (e) => {
      const knopf = (e.target as HTMLElement).closest<HTMLElement>('[data-sh-darstellung]');
      if (!knopf) return;
      setzeDarstellung(pruefeDarstellung(knopf.dataset.shDarstellung));
      zeige();
    },
    { signal },
  );
}
