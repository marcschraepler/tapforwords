import { pruefeGroesse, type Kachelgroesse } from '../sprechhilfe-kachelgroesse';
import { haptik } from './haptik';
import { entferne, lies, schreibe, STORAGE_KEYS } from './sprechhilfe-speicher';
import { seitenTexte } from './sprechhilfe-texte';

export const leseGroesse = (): Kachelgroesse => pruefeGroesse(lies(STORAGE_KEYS.SPRECHHILFE_KACHELGROESSE));

/** Die Auswahl gilt sofort; scheitert das Speichern, bleibt die alte Stufe markiert. */
export function kachelgroesseWahl(root: HTMLElement, signal: AbortSignal): void {
  const knoepfe = [...root.querySelectorAll<HTMLElement>('[data-sh-groesse-wahl]')];
  if (knoepfe.length === 0) return;
  const fehler = root.querySelector<HTMLElement>('[data-sh-groesse-fehler]');
  const markiere = () => {
    const aktiv = leseGroesse();
    for (const k of knoepfe) k.setAttribute('aria-checked', String(k.dataset.shGroesseWahl === aktiv));
  };
  markiere();
  for (const knopf of knoepfe) {
    knopf.addEventListener(
      'click',
      () => {
        const wahl = pruefeGroesse(knopf.dataset.shGroesseWahl);
        if (wahl === 'standard') entferne(STORAGE_KEYS.SPRECHHILFE_KACHELGROESSE);
        else schreibe(STORAGE_KEYS.SPRECHHILFE_KACHELGROESSE, wahl);
        const gespeichert = leseGroesse() === wahl;
        markiere();
        if (fehler) fehler.textContent = gespeichert ? '' : seitenTexte().t.speichernGesperrt;
        haptik(gespeichert ? 'leicht' : 'warnung');
      },
      { signal },
    );
  }
}
