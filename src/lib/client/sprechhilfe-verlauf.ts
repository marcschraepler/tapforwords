import { trackUmami } from '../umami-track';
import { EIGENE_MAX_ANZAHL } from '../sprechhilfe-grenzen';
import { fuegeHinzuMitBericht, ladeEigene } from '../sprechhilfe-saetze';
import { ladeVerlauf, merkeVerlauf } from '../sprechhilfe-schreiben';
import { lies, schreibe, STORAGE_KEYS } from './sprechhilfe-speicher';
import { fuelle, seitenTexte } from './sprechhilfe-texte';
import type { Sprache } from '../sprechhilfe-basen';

/** „Zuletzt gezeigt“: die letzten Aussagen, nur auf dem Gerät, einzeln wiederzeigen oder als eigenen Satz merken. */

export const merkeImVerlauf = (satz: string, sprache?: Sprache): void => {
  schreibe(STORAGE_KEYS.SPRECHHILFE_VERLAUF, JSON.stringify(merkeVerlauf(ladeVerlauf(lies(STORAGE_KEYS.SPRECHHILFE_VERLAUF)), satz, sprache)));
};

/** Gibt die Aktualisierung zurück, die nach jedem Zeigen aufzurufen ist. */
export function verlaufAnzeige(root: HTMLElement, signal: AbortSignal): () => void {
  const bereich = root.querySelector<HTMLElement>('[data-sh-verlauf]');
  const liste = bereich?.querySelector<HTMLElement>('[data-sh-verlauf-liste]');
  const meldung = bereich?.querySelector<HTMLElement>('[data-sh-verlauf-meldung]');
  const leer = bereich?.querySelector<HTMLElement>('[data-sh-verlauf-leer]');
  const inhalt = bereich?.querySelector<HTMLElement>('[data-sh-verlauf-inhalt]');
  if (!bereich || !liste || !meldung || !leer || !inhalt) return () => undefined;

  const { t } = seitenTexte();
  const aktuell = () => ladeVerlauf(lies(STORAGE_KEYS.SPRECHHILFE_VERLAUF));

  const zeichne = () => {
    const eintraege = aktuell();
    leer.hidden = eintraege.length > 0;
    inhalt.hidden = eintraege.length === 0;
    liste.replaceChildren(
      ...eintraege.map(({ satz, sprache }, i) => {
        const li = document.createElement('li');
        li.className = 'sh-verlauf-zeile';
        const knopf = document.createElement('button');
        knopf.type = 'button';
        knopf.className = 'sh-satz';
        knopf.dataset.satz = satz;
        knopf.textContent = satz;
        if (sprache) {
          knopf.dataset.shSatzSprache = sprache;
          knopf.lang = sprache;
        }
        const merken = document.createElement('button');
        merken.type = 'button';
        merken.className = 'sh-merken';
        merken.dataset.shMerken = String(i);
        merken.setAttribute('aria-label', fuelle(t.merkenLabel, { satz }));
        merken.textContent = t.merken;
        li.append(knopf, merken);
        return li;
      }),
    );
  };

  const sage = (text: string) => {
    meldung.textContent = text;
    meldung.hidden = !text;
  };

  bereich.addEventListener(
    'click',
    (e) => {
      const ziel = e.target as HTMLElement;
      if (ziel.closest('[data-sh-verlauf-leeren]')) {
        schreibe(STORAGE_KEYS.SPRECHHILFE_VERLAUF, '[]');
        sage('');
        zeichne();
        return;
      }
      const merken = ziel.closest<HTMLElement>('[data-sh-merken]');
      if (!merken) return;
      const satz = aktuell()[Number(merken.dataset.shMerken)]?.satz;
      if (!satz) return;
      const eigene = ladeEigene(lies(STORAGE_KEYS.SPRECHHILFE_SAETZE));
      const b = fuegeHinzuMitBericht(eigene, [satz]);
      if (b.uebernommen === 0) {
        sage(b.schonDa > 0 ? t.merkenSchonDa : fuelle(t.merkenVoll, { max: EIGENE_MAX_ANZAHL }));
        return;
      }
      const ok = schreibe(STORAGE_KEYS.SPRECHHILFE_SAETZE, JSON.stringify(b.liste));
      sage(ok ? t.gemerkt : t.speichernGesperrt);
      if (ok) trackUmami('sprechhilfe-merken');
    },
    { signal },
  );

  zeichne();
  return zeichne;
}
