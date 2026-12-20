import { haptik } from './haptik';
import { sageAn } from './sprechhilfe-ansage';
import { fuelle } from './sprechhilfe-texte';
import { ziehen } from './sprechhilfe-ziehen';

export const ANORDNEN = '#kacheln-anordnen';
const KACHEL = '.sh-anordnen-kachel';

interface Sichtbare {
  kennung: string;
  wort: string;
  li: HTMLElement;
}

interface Dienste {
  raster: HTMLElement;
  /** Ohne geladene Fotos wären Reihenfolge und Lücke falsch. */
  bereit: () => Promise<void>;
  /** Sichtbare Kacheln, aufgeteilt wie auf der Tafel. */
  seiten: () => Sichtbare[][];
  /** Übernimmt alle Tausche in einem Schritt; `false`, wenn der Browser das Speichern verweigert. */
  speichere: (paare: [string, string][]) => boolean;
  getauscht: string;
  hebeHervor: (kennung: string) => void;
  schliesseLeiste: () => void;
}

/** Alle Kacheln auf einen Blick: ziehen oder zwei antippen tauscht. Gespeichert wird erst mit „Fertig“, jeder andere Weg hinaus verwirft. */
export function anordnen(root: HTMLElement, signal: AbortSignal, d: Dienste): { starte: (kennung?: string) => void; zeichne: (neu?: boolean) => void } {
  const feld = root.querySelector<HTMLElement>('[data-sh-anordnen]');
  const uebersicht = root.querySelector<HTMLElement>('[data-sh-uebersicht]');
  const knopf = root.querySelector<HTMLElement>('[data-sh-anordnen-start]');
  const titel = root.querySelector<HTMLElement>('.sh-titel');
  if (!feld || !uebersicht || !knopf || !titel) return { starte: () => undefined, zeichne: () => undefined };
  const text = root.querySelector<HTMLElement>('[data-sh-anordnen-text]')!;
  const hinweis = text.parentElement!;
  const abbrechen = root.querySelector<HTMLElement>('[data-sh-anordnen-abbrechen]')!;
  const zurueck = feld.querySelector<HTMLElement>('[data-sh-anordnen-zurueck]')!;
  const haken = feld.querySelector<HTMLTemplateElement>('[data-sh-anordnen-haken]')!.content.firstElementChild!;
  const griff = feld.querySelector<HTMLTemplateElement>('[data-sh-anordnen-griff]')!.content.firstElementChild!;
  const hauptTitel = titel.textContent ?? '';
  const pfad = location.pathname;
  let aktiv = false;
  let startet = false;
  let vorgabe: string | undefined;
  /** Nur ein Einstieg aus der App hat einen eigenen Schritt im Verlauf, den das Verlassen zurückgehen darf. */
  let eigenerSchritt = false;
  let ausBlatt: string | undefined;
  let gewaehlt: string | undefined;
  let getauscht: [string, string][] = [];
  let gezeichnet = '';

  const kachelVon = (k: string) => uebersicht.querySelector<HTMLElement>(`${KACHEL}[data-kennung="${CSS.escape(k)}"]`);

  const baueKachel = ({ kennung, wort, li }: Sichtbare) => {
    const el = Object.assign(document.createElement('button'), { type: 'button', className: KACHEL.slice(1) });
    el.dataset.kennung = kennung;
    const bild = [...li.querySelectorAll<HTMLElement | SVGElement>('.sh-bild, .sh-skala-feld, img')].find((b) => b.style.display !== 'none');
    if (bild) el.append(bild.cloneNode(true));
    el.append(Object.assign(document.createElement('span'), { className: 'sh-anordnen-wort', textContent: wort }), griff.cloneNode(true));
    const punkt = document.createElement('li');
    punkt.append(el);
    return punkt;
  };

  const entwurf = (): Sichtbare[][] => {
    const seiten = d.seiten().map((s) => [...s]);
    for (const paar of getauscht) {
      const [a, b] = paar.map((k) => {
        const seite = seiten.find((s) => s.some((x) => x.kennung === k));
        return seite && { seite, i: seite.findIndex((x) => x.kennung === k) };
      });
      if (a && b) [a.seite[a.i], b.seite[b.i]] = [b.seite[b.i], a.seite[a.i]];
    }
    return seiten;
  };

  const zeichne = (neu = false) => {
    const seiten = entwurf();
    knopf.hidden = seiten.flat().length < 2;
    if (!aktiv) return;
    const stand = JSON.stringify(seiten.map((s) => s.map((k) => [k.kennung, k.wort])));
    if (neu || stand !== gezeichnet) {
      gezeichnet = stand;
      geste.abbrechen();
      const fokus = (document.activeElement as HTMLElement | null)?.closest<HTMLElement>(KACHEL)?.dataset.kennung;
      uebersicht.replaceChildren(
        ...seiten.map((s, i) => {
          const kopf = Object.assign(document.createElement('h2'), { textContent: i === 0 ? uebersicht.dataset.startseite : fuelle(uebersicht.dataset.seite ?? '', { n: String(i + 1) }) });
          const liste = document.createElement('ul');
          liste.setAttribute('role', 'list');
          liste.append(...s.map(baueKachel));
          const gruppe = document.createElement('section');
          gruppe.append(kopf, liste);
          return gruppe;
        }),
      );
      if (fokus) kachelVon(fokus)?.focus({ preventScroll: true });
    }
    if (gewaehlt && !kachelVon(gewaehlt)) gewaehlt = undefined;
    for (const el of uebersicht.querySelectorAll<HTMLElement>(KACHEL)) {
      const an = el.dataset.kennung === gewaehlt;
      el.setAttribute('aria-pressed', String(an));
      const alt = el.querySelector('.sh-anordnen-haken');
      if (an && !alt) el.append(haken.cloneNode(true));
      if (!an) alt?.remove();
    }
    text.textContent = (gewaehlt ? hinweis.dataset.zweite : hinweis.dataset.hinweis) ?? '';
    zurueck.setAttribute('aria-disabled', String(getauscht.length === 0));
  };

  const richteSpalten = () => {
    if (aktiv) uebersicht.style.setProperty('--sh-spalten', String(getComputedStyle(d.raster).gridTemplateColumns.split(' ').length));
  };

  const ruhig = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const gleite = (k: string, von?: DOMRect) => {
    const el = kachelVon(k);
    if (!el || !von || ruhig()) return;
    const r = el.getBoundingClientRect();
    el.animate?.([{ transform: `translate(${von.left - r.left}px, ${von.top - r.top}px)`, zIndex: 1 }, { transform: 'none', zIndex: 1 }], { duration: 220, easing: 'ease-out' });
  };

  /** `von`: Wo die losgelassene Kachel gerade schwebt. */
  const setzeTausche = (neu: [string, string][], [a, b]: [string, string], von = kachelVon(a)?.getBoundingClientRect()) => {
    const andere = kachelVon(b)?.getBoundingClientRect();
    gewaehlt = undefined;
    getauscht = neu;
    zeichne();
    gleite(a, von);
    gleite(b, andere);
    haptik('erfolg');
    const wort = (k: string) => kachelVon(k)?.querySelector('.sh-anordnen-wort')?.textContent ?? '';
    sageAn(fuelle(d.getauscht, { a: wort(a), b: wort(b) }));
  };
  const tauscheNeu = (a: string, b: string, von?: DOMRect) => {
    setzeTausche([...getauscht, [a, b]], [a, b], von);
    kachelVon(a)?.focus({ preventScroll: true });
  };

  const tippe = (el: HTMLElement) => {
    const k = el.dataset.kennung!;
    if (gewaehlt && gewaehlt !== k) return tauscheNeu(gewaehlt, k);
    gewaehlt = gewaehlt === k ? undefined : k;
    haptik('leicht');
    zeichne();
    sageAn(text.textContent ?? '');
  };

  const geste = ziehen({
    signal,
    behaelter: uebersicht,
    auswahl: KACHEL,
    streifen: () => {
      const kopf = titel.closest('header')?.getBoundingClientRect();
      const rahmen = root.getBoundingClientRect();
      return { oben: Math.max(0, rahmen.top, kopf?.bottom ?? 0), unten: Math.min(window.innerHeight, rahmen.bottom, feld.getBoundingClientRect().top) };
    },
    beiAblage: (von, auf, rect) => tauscheNeu(von.dataset.kennung!, auf.dataset.kennung!, rect),
    beiTipp: tippe,
  });

  const ohneAnker = () => history.replaceState(history.state, '', `${location.pathname}${location.search}`);

  const beginne = async () => {
    startet = true;
    await d.bereit();
    startet = false;
    if (signal.aborted || aktiv || location.pathname !== pfad || location.hash !== ANORDNEN) return;
    if (d.seiten().flat().length < 2) {
      eigenerSchritt = false;
      return ohneAnker();
    }
    aktiv = true;
    gewaehlt = ausBlatt = vorgabe;
    vorgabe = undefined;
    getauscht = [];
    gezeichnet = '';
    root.dataset.shModus = 'anordnen';
    feld.hidden = hinweis.hidden = abbrechen.hidden = uebersicht.hidden = false;
    titel.textContent = feld.dataset.titel ?? '';
    titel.tabIndex = -1;
    d.schliesseLeiste();
    richteSpalten();
    zeichne();
    root.scrollTop = 0;
    window.scrollTo(0, 0);
    titel.focus({ preventScroll: true });
    if (gewaehlt) kachelVon(gewaehlt)?.scrollIntoView?.({ block: 'center' });
    sageAn(text.textContent ?? '');
    root.dispatchEvent(new Event('sh-modus'));
  };

  const beende = () => {
    geste.abbrechen();
    const ziel = ausBlatt;
    aktiv = eigenerSchritt = false;
    gewaehlt = ausBlatt = undefined;
    getauscht = [];
    delete root.dataset.shModus;
    feld.hidden = hinweis.hidden = abbrechen.hidden = uebersicht.hidden = true;
    uebersicht.replaceChildren();
    titel.textContent = hauptTitel;
    root.scrollTop = 0;
    window.scrollTo(0, 0);
    if (ziel) d.hebeHervor(ziel);
    else knopf.focus({ preventScroll: true });
    root.dispatchEvent(new Event('sh-modus'));
  };

  const folge = () => {
    if (location.pathname !== pfad) return;
    const soll = location.hash === ANORDNEN;
    if (soll && !aktiv && !startet) void beginne();
    else if (!soll && aktiv) beende();
  };

  const verlasse = () => {
    if (eigenerSchritt) history.back();
    else {
      ohneAnker();
      beende();
    }
  };

  uebersicht.addEventListener(
    'click',
    (e) => {
      const el = (e.target as HTMLElement).closest<HTMLElement>(KACHEL);
      if (el) tippe(el);
    },
    { signal },
  );
  zurueck.addEventListener(
    'click',
    () => {
      const paar = getauscht.at(-1);
      if (!paar) return;
      setzeTausche(getauscht.slice(0, -1), paar);
      kachelVon(paar[0])?.scrollIntoView?.({ block: 'nearest' });
    },
    { signal },
  );
  feld.querySelector('[data-sh-anordnen-fertig]')!.addEventListener(
    'click',
    () => {
      if (!d.speichere(getauscht)) {
        root.querySelector('[data-sh-speicherfehler]:not([hidden])')?.scrollIntoView?.({ block: 'center' });
        return;
      }
      getauscht = [];
      zeichne();
      verlasse();
    },
    { signal },
  );
  abbrechen.addEventListener('click', verlasse, { signal });
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.key !== 'Escape' || !aktiv || root.querySelector('dialog[open]') || geste.abbrechen()) return;
      verlasse();
    },
    { signal },
  );
  window.addEventListener('hashchange', folge, { signal });
  window.addEventListener('popstate', folge, { signal });
  window.addEventListener('resize', richteSpalten, { signal });
  root.addEventListener('sh-seite-gezeigt', () => zeichne(), { signal });
  setTimeout(() => !signal.aborted && folge(), 0);

  return {
    zeichne,
    starte: (kennung) => {
      vorgabe = kennung;
      eigenerSchritt = true;
      // Nur über einen echten Link kennt Astros Router den Anker; sonst lädt Zurück die Tafel neu.
      const link = Object.assign(document.createElement('a'), { href: `${location.pathname}${location.search}${ANORDNEN}` });
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(folge, 0);
    },
  };
}
