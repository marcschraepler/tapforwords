import { entferne, schreibe, STORAGE_KEYS } from './sprechhilfe-speicher';
import { markiere } from './sprechhilfe-wahl';

export function zeigeAnsicht(root: HTMLElement, liste: boolean): void {
  if (liste) document.documentElement.dataset.shAnsicht = 'liste';
  else delete document.documentElement.dataset.shAnsicht;
  markiere([...root.querySelectorAll<HTMLElement>('[data-sh-ansicht-wahl]')], (k) => (k.dataset.shAnsichtWahl === 'liste') === liste);
}

/** Einstellungen „Anzeige“: Kacheln sind der Standard und brauchen keinen Eintrag. */
export function ansichtWahl(root: HTMLElement, signal: AbortSignal): void {
  const knoepfe = [...root.querySelectorAll<HTMLButtonElement>('[data-sh-ansicht-wahl]')];
  if (knoepfe.length === 0) return;
  zeigeAnsicht(root, document.documentElement.dataset.shAnsicht === 'liste');
  knoepfe.forEach((k) =>
    k.addEventListener(
      'click',
      () => {
        const liste = k.dataset.shAnsichtWahl === 'liste';
        if (liste) schreibe(STORAGE_KEYS.SPRECHHILFE_ANSICHT, 'liste');
        else entferne(STORAGE_KEYS.SPRECHHILFE_ANSICHT);
        zeigeAnsicht(root, liste);
      },
      { signal },
    ),
  );
}
