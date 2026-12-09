import { trackUmami } from '../umami-track';
import { EIGENE_MAX_ANZAHL, EIGENE_MAX_LAENGE } from '../sprechhilfe-grenzen';
import { ladeOrdnung, satzKennung, START } from '../sprechhilfe-ordnung';
import { bereinigeSatz, fuegeHinzuMitBericht, ladeEigene } from '../sprechhilfe-saetze';
import { lies, schreibe, STORAGE_KEYS } from './sprechhilfe-speicher';
import { fuelle, seitenTexte } from './sprechhilfe-texte';

/** Schreiben-Seite: die Nachricht als Kachel auf Start legen. Gibt zurück, was den Knopf an den Text anpasst. */
export function aufStartLegen(bereich: HTMLElement, feld: HTMLTextAreaElement, signal: AbortSignal): () => void {
  const knopf = bereich.querySelector<HTMLElement>('[data-sh-auf-start]');
  const meldung = bereich.querySelector<HTMLElement>('[data-sh-auf-start-meldung]');
  const text = meldung?.querySelector<HTMLElement>('[data-sh-auf-start-text]');
  if (!knopf || !meldung || !text) return () => undefined;
  const { t } = seitenTexte();
  let stand = '';

  const melde = (was: string) => {
    text.textContent = was;
    meldung.hidden = false;
  };

  knopf.addEventListener(
    'click',
    () => {
      stand = feld.value;
      if (feld.value.trim().length > EIGENE_MAX_LAENGE) return melde(fuelle(t.zuLang, { max: EIGENE_MAX_LAENGE }));
      const satz = bereinigeSatz(feld.value);
      const b = fuegeHinzuMitBericht(ladeEigene(lies(STORAGE_KEYS.SPRECHHILFE_SAETZE)), [satz]);
      if (b.schonDa) {
        // Ein früher ausgeblendeter gleicher Satz soll wieder zu sehen sein.
        const ordnung = ladeOrdnung(lies(STORAGE_KEYS.SPRECHHILFE_ORDNUNG));
        if (ordnung[START]?.aus.includes(satzKennung(satz))) {
          ordnung[START].aus = ordnung[START].aus.filter((k) => k !== satzKennung(satz));
          schreibe(STORAGE_KEYS.SPRECHHILFE_ORDNUNG, JSON.stringify(ordnung));
        }
        return melde(t.merkenSchonDa);
      }
      if (b.keinPlatz) return melde(fuelle(t.merkenVoll, { max: EIGENE_MAX_ANZAHL }));
      // Der Satz reist im Sitzungsspeicher, nicht in der Adresse.
      try {
        sessionStorage.setItem(STORAGE_KEYS.SPRECHHILFE_NEUER_SATZ, satz);
      } catch {
        return melde(t.speichernGesperrt);
      }
      trackUmami('sprechhilfe-merken');
      location.assign(`${knopf.dataset.ziel}#neu`);
    },
    { signal },
  );

  return () => {
    knopf.hidden = !feld.value.trim();
    if (feld.value !== stand) meldung.hidden = true;
  };
}
