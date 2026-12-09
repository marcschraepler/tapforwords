import { trackUmami } from '../umami-track';
import { EIGENE_MAX_ANZAHL } from '../sprechhilfe-grenzen';
import { fuegeHinzuMitBericht, kodiereSaetze, leseImport } from '../sprechhilfe-saetze';
import { fuelle, seitenTexte } from './sprechhilfe-texte';

export const zeige = (el: HTMLElement | null | undefined, text: string) => {
  if (!el) return;
  el.textContent = text;
  el.hidden = !text;
};

interface Saetze {
  aktuell: () => string[];
  uebernimm: (liste: string[]) => void;
  oeffne: () => void;
}

/** Eigene Sätze per Link: vorher zeigen, was im Link steht; ein geschickter Link gilt erst nach Bestätigung. */
export function teilen(root: HTMLElement, signal: AbortSignal, saetze: Saetze): void {
  const { t, basis } = seitenTexte();
  const panel = root.querySelector<HTMLElement>('[data-sh-teilen-panel]');
  const panelListe = root.querySelector<HTMLElement>('[data-sh-teilen-liste]');
  const panelMeldung = root.querySelector<HTMLElement>('[data-sh-geteilt]');

  root.querySelector('[data-sh-teilen]')?.addEventListener(
    'click',
    () => {
      if (!panel || !panelListe || saetze.aktuell().length === 0) return;
      panelListe.replaceChildren(
        ...saetze.aktuell().map((satz) => {
          const li = document.createElement('li');
          const label = document.createElement('label');
          label.className = 'sh-wahl';
          const box = Object.assign(document.createElement('input'), { type: 'checkbox', checked: true, value: satz });
          label.append(box, Object.assign(document.createElement('span'), { textContent: satz }));
          li.append(label);
          return li;
        }),
      );
      zeige(panelMeldung, '');
      panel.hidden = false;
      panel.querySelector<HTMLElement>('input')?.focus();
    },
    { signal },
  );

  const schliesse = () => {
    if (panel) panel.hidden = true;
  };
  root.querySelector('[data-sh-teilen-nein]')?.addEventListener('click', schliesse, { signal });

  root.querySelector('[data-sh-teilen-los]')?.addEventListener(
    'click',
    async () => {
      const gewaehlt = [...(panelListe?.querySelectorAll<HTMLInputElement>('input:checked') ?? [])].map((b) => b.value);
      if (gewaehlt.length === 0) {
        zeige(panelMeldung, t.nichtsGewaehlt);
        return;
      }
      const url = `${location.origin}${basis}#s=${kodiereSaetze(gewaehlt)}`;
      trackUmami('sprechhilfe-teilen', { anzahl: gewaehlt.length });
      if (navigator.share) {
        try {
          await navigator.share({ title: t.teilTitel, url });
          schliesse();
          return;
        } catch {
          /* abgebrochen oder nicht erlaubt: kopieren */
        }
      }
      try {
        await navigator.clipboard.writeText(url);
        zeige(panelMeldung, t.kopiert);
      } catch {
        window.prompt(t.kopieren, url);
      }
    },
    { signal },
  );

  const kasten = root.querySelector<HTMLElement>('[data-sh-import]');
  const treffer = location.hash.match(/^#s=([A-Za-z0-9_-]+)$/);
  if (!kasten || !treffer) return;
  const bericht = root.querySelector<HTMLElement>('[data-sh-bericht]');
  const ergebnis = leseImport(treffer[1]);
  history.replaceState(null, '', location.pathname + location.search);
  saetze.oeffne();
  if (ergebnis.saetze.length === 0) {
    zeige(bericht, t.linkLeer);
    return;
  }
  kasten.querySelector<HTMLElement>('[data-sh-import-liste]')?.replaceChildren(
    ...ergebnis.saetze.map((s) => Object.assign(document.createElement('li'), { textContent: s })),
  );
  const hinweise: string[] = [];
  if (ergebnis.gesamt > ergebnis.saetze.length) hinweise.push(fuelle(t.ueberzaehlig, { n: ergebnis.gesamt - ergebnis.saetze.length, max: EIGENE_MAX_ANZAHL }));
  if (ergebnis.gekuerzt > 0) hinweise.push(fuelle(t.gekuerzt, { n: ergebnis.gekuerzt }));
  zeige(kasten.querySelector<HTMLElement>('[data-sh-import-hinweis]'), hinweise.join(' '));
  kasten.hidden = false;
  kasten.querySelector('[data-sh-import-ja]')?.addEventListener(
    'click',
    () => {
      const b = fuegeHinzuMitBericht(saetze.aktuell(), ergebnis.saetze);
      saetze.uebernimm(b.liste);
      kasten.hidden = true;
      const teile = [fuelle(t.uebernommen, { n: b.uebernommen })];
      if (b.schonDa > 0) teile.push(fuelle(t.warenDa, { n: b.schonDa }));
      if (b.keinPlatz > 0) teile.push(fuelle(t.ohnePlatz, { n: b.keinPlatz }));
      zeige(bericht, `${teile.join(', ')}.`);
      trackUmami('sprechhilfe-uebernommen', { anzahl: b.uebernommen });
    },
    { signal },
  );
  kasten.querySelector('[data-sh-import-nein]')?.addEventListener('click', () => (kasten.hidden = true), { signal });
}
