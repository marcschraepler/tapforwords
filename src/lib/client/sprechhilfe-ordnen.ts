import { ladeOrdnung, schalteAus, verschiebe, type OrdnungEintrag } from '../sprechhilfe-ordnung';
import { lies, schreibe, STORAGE_KEYS } from './sprechhilfe-speicher';
import { fuelle, seitenTexte } from './sprechhilfe-texte';

/** Ordnen auf den Satzseiten. Gespeichert wird nach jedem Tipp, damit nichts verloren geht. */
export function ordnen(root: HTMLElement, signal: AbortSignal): void {
  const box = root.querySelector<HTMLElement>('[data-sh-ordnen-box]');
  const knopf = root.querySelector<HTMLButtonElement>('[data-sh-ordnen-knopf]');
  const raster = box?.querySelector<HTMLElement>('[data-sh-ordnung]');
  if (!box || !knopf || !raster) return;
  const seite = raster.dataset.shOrdnung!;
  const text = knopf.querySelector<HTMLElement>('[data-sh-ordnen-text]');
  const status = box.querySelector<HTMLElement>('[data-sh-ordnen-status]');
  const titel = root.querySelector<HTMLElement>('h1');
  const titelSonst = titel?.textContent ?? '';
  const { t } = seitenTexte();
  const eintraege = () => [...raster.querySelectorAll<HTMLElement>(':scope > li')];

  const speichere = (aendere: (e: OrdnungEintrag) => OrdnungEintrag) => {
    const stand: OrdnungEintrag = {
      r: eintraege().map((li) => li.dataset.shId!),
      aus: eintraege().filter((li) => li.hasAttribute('data-sh-ausgeblendet')).map((li) => li.dataset.shId!),
    };
    const eintrag = aendere(stand);
    const alles = { ...ladeOrdnung(lies(STORAGE_KEYS.SPRECHHILFE_ORDNUNG)), [seite]: eintrag };
    if (schreibe(STORAGE_KEYS.SPRECHHILFE_ORDNUNG, JSON.stringify(alles))) raster.dataset.shGemerkt = JSON.stringify(eintrag);
    return eintrag;
  };

  const zeichne = () => {
    const an = box.dataset.bearbeiten === 'true';
    const zurueckKnopf = box.querySelector<HTMLButtonElement>('[data-sh-ordnen-reset]');
    if (zurueckKnopf) zurueckKnopf.hidden = !an;
    knopf.setAttribute('aria-pressed', String(an));
    if (text) text.textContent = an ? t.fertig : t.ordnen;
    if (titel) titel.textContent = an ? t.ordnenTitel : titelSonst;
    const alle = eintraege();
    // Der letzte sichtbare Satz bleibt: Eine leere Seite hilft beim Sprechen nicht.
    const sichtbar = alle.filter((li) => !li.hasAttribute('data-sh-ausgeblendet')).length;
    alle.forEach((li, i) => {
      li.querySelector<HTMLElement>('[data-sh-ordnen-knoepfe]')!.hidden = !an;
      li.querySelector<HTMLElement>('.sh-kachel')!.inert = an;
      li.querySelector<HTMLButtonElement>('[data-sh-schritt="-1"]')!.disabled = i === 0;
      li.querySelector<HTMLButtonElement>('[data-sh-schritt="1"]')!.disabled = i === alle.length - 1;
      const auge = li.querySelector<HTMLButtonElement>('[data-sh-auge]')!;
      const weg = li.hasAttribute('data-sh-ausgeblendet');
      auge.setAttribute('aria-label', fuelle(weg ? t.einblendenLabel : t.ausblendenLabel, { wort: auge.dataset.wort ?? '' }));
      auge.querySelector<HTMLElement>('[data-sh-auge-text]')!.textContent = weg ? t.einblenden : t.ausblenden;
      auge.disabled = !weg && sichtbar === 1;
    });
  };

  if (location.hash === '#ordnen') box.dataset.bearbeiten = 'true';

  knopf.hidden = false;
  knopf.addEventListener(
    'click',
    () => {
      box.dataset.bearbeiten = box.dataset.bearbeiten === 'true' ? 'false' : 'true';
      if (status) status.textContent = '';
      zeichne();
    },
    { signal },
  );

  box.querySelector('[data-sh-ordnen-reset]')?.addEventListener(
    'click',
    () => {
      const alles = ladeOrdnung(lies(STORAGE_KEYS.SPRECHHILFE_ORDNUNG));
      delete alles[seite];
      if (schreibe(STORAGE_KEYS.SPRECHHILFE_ORDNUNG, JSON.stringify(alles))) raster.dataset.shGemerkt = 'null';
      raster.append(...eintraege().sort((a, b) => Number(a.dataset.shNr) - Number(b.dataset.shNr)));
      eintraege().forEach((li) => li.removeAttribute('data-sh-ausgeblendet'));
      zeichne();
      if (status) status.textContent = t.ordnungZurueck;
    },
    { signal },
  );

  raster.addEventListener(
    'click',
    (e) => {
      const ziel = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-sh-schritt], [data-sh-auge]');
      const li = ziel?.closest('li');
      if (!ziel || !li) return;
      const kennung = li.dataset.shId!;
      if (ziel.hasAttribute('data-sh-auge')) {
        const eintrag = speichere((stand) => schalteAus(stand, kennung));
        li.toggleAttribute('data-sh-ausgeblendet', eintrag.aus.includes(kennung));
        zeichne();
        return;
      }
      const schritt = Number(ziel.dataset.shSchritt) as -1 | 1;
      const eintrag = speichere((stand) => ({ ...stand, r: verschiebe(stand.r, kennung, schritt) }));
      // Der Nachbar wandert, nicht die gedrückte Zeile: So bleibt der Fokus auf dem Pfeil.
      const nachbar = schritt < 0 ? li.previousElementSibling : li.nextElementSibling;
      if (schritt < 0) li.after(...(nachbar ? [nachbar] : []));
      else li.before(...(nachbar ? [nachbar] : []));
      zeichne();
      if (ziel.disabled) li.querySelector<HTMLButtonElement>(`[data-sh-schritt="${-schritt}"]`)?.focus();
      li.scrollIntoView?.({ block: 'nearest' });
      if (status) status.textContent = fuelle(t.stelle, { n: eintrag.r.indexOf(kennung) + 1, max: eintrag.r.length });
    },
    { signal },
  );
  zeichne();
}
