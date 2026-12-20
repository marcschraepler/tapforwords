import { sageAn } from './sprechhilfe-ansage';
import { fuelle } from './sprechhilfe-texte';

export const ANORDNEN = '#kacheln-anordnen';

interface Dienste {
  raster: HTMLElement;
  /** Ohne geladene Fotos wären Reihenfolge und Lücke falsch. */
  bereit: () => Promise<void>;
  sichtbare: () => { kennung: string; wort: string }[];
  tausche: (a: string, b: string) => boolean;
  zeigeSeite: (kennung: string) => void;
  hebeHervor: (kennung: string) => void;
  schliesseLeiste: () => void;
}

export function anordnen(root: HTMLElement, signal: AbortSignal, d: Dienste): { starte: (kennung: string) => void; zeichne: () => void } {
  const feld = root.querySelector<HTMLElement>('[data-sh-anordnen]');
  const fertig = root.querySelector<HTMLElement>('[data-sh-anordnen-fertig]');
  const titel = root.querySelector<HTMLElement>('.sh-titel');
  if (!feld || !fertig || !titel) return { starte: () => undefined, zeichne: () => undefined };
  const text = feld.querySelector<HTMLElement>('[data-sh-anordnen-text]')!;
  const knoepfe = feld.querySelector<HTMLElement>('[data-sh-anordnen-knoepfe]')!;
  const ja = feld.querySelector<HTMLElement>('[data-sh-anordnen-tauschen]')!;
  const haken = feld.querySelector<HTMLTemplateElement>('[data-sh-anordnen-haken]')!.content.firstElementChild!;
  const hauptTitel = titel.textContent ?? '';
  const pfad = location.pathname;
  let aktiv = false;
  let startet = false;
  let vorgabe: string | undefined;
  let ausBlatt = false;
  let erste: string | undefined;
  let zweite: string | undefined;
  let danach: string | undefined;

  const knopfVon = (k: string) => d.raster.querySelector<HTMLElement>(`:scope > li[data-sh-id="${CSS.escape(k)}"] .sh-kachel`);

  const zeichne = () => {
    if (aktiv) {
      const da = new Set(d.sichtbare().map((k) => k.kennung));
      if (erste && !da.has(erste)) erste = zweite = undefined;
      if (zweite && !da.has(zweite)) zweite = undefined;
    }
    for (const li of [...d.raster.children] as HTMLElement[]) {
      const an = aktiv && (li.dataset.shId === erste || li.dataset.shId === zweite);
      li.toggleAttribute('data-sh-gewaehlt', an);
      const alt = li.querySelector('.sh-anordnen-haken');
      if (an && !alt) li.append(haken.cloneNode(true));
      if (!an) alt?.remove();
      const knopf = li.querySelector('.sh-kachel');
      if (aktiv) knopf?.setAttribute('aria-pressed', String(an));
      else knopf?.removeAttribute('aria-pressed');
    }
    if (!aktiv) return;
    const wort = (k?: string) => d.sichtbare().find((x) => x.kennung === k)?.wort ?? '';
    const vorlage = (zweite ? feld.dataset.frage : erste ? feld.dataset.zweite : feld.dataset.erste) ?? '';
    const neu = fuelle(vorlage, { wort: wort(erste), a: wort(erste), b: wort(zweite) });
    knoepfe.hidden = !zweite;
    if (text.textContent !== neu) {
      text.textContent = neu;
      sageAn(neu);
    }
  };

  const ohneAnker = () => history.replaceState(history.state, '', `${location.pathname}${location.search}`);

  const beginne = async () => {
    startet = true;
    await d.bereit();
    startet = false;
    if (signal.aborted || aktiv || location.pathname !== pfad || location.hash !== ANORDNEN) return;
    if (d.sichtbare().length < 2) return ohneAnker();
    aktiv = true;
    erste = vorgabe;
    ausBlatt = vorgabe !== undefined;
    vorgabe = undefined;
    zweite = danach = undefined;
    root.dataset.shModus = 'anordnen';
    feld.hidden = false;
    fertig.hidden = false;
    titel.textContent = feld.dataset.titel ?? '';
    titel.tabIndex = -1;
    d.schliesseLeiste();
    if (erste) d.zeigeSeite(erste);
    titel.focus({ preventScroll: true });
    zeichne();
    root.dispatchEvent(new Event('sh-modus'));
  };

  const beende = () => {
    const ziel = danach ?? (ausBlatt ? erste : undefined);
    aktiv = false;
    erste = zweite = danach = undefined;
    delete root.dataset.shModus;
    feld.hidden = true;
    fertig.hidden = true;
    text.textContent = '';
    titel.textContent = hauptTitel;
    zeichne();
    if (ziel) d.hebeHervor(ziel);
    else titel.focus({ preventScroll: true });
    root.dispatchEvent(new Event('sh-modus'));
  };

  const folge = () => {
    if (location.pathname !== pfad) return;
    const soll = location.hash === ANORDNEN;
    if (soll && !aktiv && !startet) void beginne();
    else if (!soll && aktiv) beende();
  };

  const verlasse = () => {
    if (ausBlatt) history.back();
    else {
      ohneAnker();
      beende();
    }
  };

  d.raster.addEventListener(
    'click',
    (e) => {
      // Der Wischschutz am selben Element hat schon entschieden; stopPropagation hält gleichrangige Listener nicht auf.
      if (!aktiv || e.defaultPrevented) return;
      const kennung = (e.target as HTMLElement).closest<HTMLElement>('li')?.dataset.shId;
      e.preventDefault();
      e.stopPropagation();
      if (!kennung) return;
      if (kennung === erste) erste = zweite = undefined;
      else if (!erste) erste = kennung;
      else zweite = kennung === zweite ? undefined : kennung;
      zeichne();
      if (zweite) ja.focus();
    },
    { capture: true, signal },
  );
  feld.addEventListener(
    'click',
    (e) => {
      const ziel = e.target as HTMLElement;
      if (ziel.closest('[data-sh-anordnen-andere]') && zweite) {
        const k = zweite;
        zweite = undefined;
        d.zeigeSeite(k);
        zeichne();
        knopfVon(k)?.focus();
      } else if (ziel.closest('[data-sh-anordnen-tauschen]') && erste && zweite) {
        const [a, b] = [erste, zweite];
        if (!d.tausche(a, b)) return zeichne();
        erste = zweite = undefined;
        if (ausBlatt) {
          danach = a;
          return verlasse();
        }
        zeichne();
        d.zeigeSeite(a);
        knopfVon(a)?.focus();
      }
    },
    { signal },
  );
  fertig.addEventListener('click', verlasse, { signal });
  root.addEventListener('keydown', (e) => e.key === 'Escape' && aktiv && !root.querySelector('dialog[open]') && verlasse(), { signal });
  window.addEventListener('hashchange', folge, { signal });
  window.addEventListener('popstate', folge, { signal });
  setTimeout(() => !signal.aborted && folge(), 0);

  return {
    zeichne,
    starte: (kennung) => {
      vorgabe = kennung;
      // Nur über einen echten Link kennt Astros Router den Anker; sonst lädt Zurück die Tafel neu.
      const link = Object.assign(document.createElement('a'), { href: `${location.pathname}${location.search}${ANORDNEN}` });
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(folge, 0);
    },
  };
}
