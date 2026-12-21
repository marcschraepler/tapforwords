import { jeSeite, pruefeGroesse, type Kachelgroesse } from '../sprechhilfe-kachelgroesse';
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

type Schritt = { paar: [string, string] } | { groesse: Kachelgroesse };

interface Dienste {
  raster: HTMLElement;
  /** Ohne geladene Fotos wären Reihenfolge und Lücke falsch. */
  bereit: () => Promise<void>;
  /** Größe, die die Tafel gerade zeigt. */
  groesse: () => Kachelgroesse;
  /** Sichtbare Kacheln, aufgeteilt wie auf der Tafel in dieser Größe. */
  seiten: (groesse: Kachelgroesse) => Sichtbare[][];
  /** Übernimmt alles oder nichts; `false`, wenn der Browser das Speichern verweigert. Ohne `groesse` bleibt sie unberührt. */
  speichere: (paare: [string, string][], groesse?: Kachelgroesse) => boolean;
  getauscht: string;
  /** Zahl der zurückholbaren Kacheln. */
  ausgeblendet: () => number;
  hebeHervor: (kennung: string) => void;
  schliesseLeiste: () => void;
}

/** „Anpassen“: Größe wählen und alle Kacheln auf einen Blick; ziehen oder zwei antippen tauscht. Gespeichert wird erst mit „Fertig“, jeder andere Weg hinaus verwirft. */
export function anordnen(root: HTMLElement, signal: AbortSignal, d: Dienste): { starte: (kennung?: string) => void; zeichne: (neu?: boolean) => void } {
  const feld = root.querySelector<HTMLElement>('[data-sh-anordnen]');
  const uebersicht = root.querySelector<HTMLElement>('[data-sh-uebersicht]');
  const knopf = root.querySelector<HTMLElement>('[data-sh-anordnen-start]');
  const titel = root.querySelector<HTMLElement>('.sh-titel');
  if (!feld || !uebersicht || !knopf || !titel) return { starte: () => undefined, zeichne: () => undefined };
  const text = root.querySelector<HTMLElement>('[data-sh-anordnen-text]')!;
  const hinweis = text.parentElement!;
  const ausgeblendete = root.querySelector<HTMLElement>('[data-sh-anordnen-ausgeblendete]')!;
  const abbrechen = root.querySelector<HTMLElement>('[data-sh-anordnen-abbrechen]')!;
  const neu = root.querySelector<HTMLElement>('.sh-anordnen-neu[data-sh-kachel-neu]');
  const wahl = root.querySelector<HTMLElement>('[data-sh-anpassen-groesse]')!;
  const stufen = [...wahl.querySelectorAll<HTMLElement>('[data-sh-groesse-wahl]')];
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
  let schritte: Schritt[] = [];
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

  const paare = () => schritte.flatMap((s) => ('paar' in s ? [s.paar] : []));
  const neueGroesse = () => schritte.flatMap((s) => ('groesse' in s ? [s.groesse] : [])).at(-1);
  const groesse = () => neueGroesse() ?? d.groesse();

  const entwurf = (): Sichtbare[][] => {
    const seiten = d.seiten(groesse()).map((s) => [...s]);
    for (const paar of paare()) {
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
    const anzahl = seiten.flat().length;
    const versteckt = d.ausgeblendet();
    // Auch ohne Kacheln bleibt der Regler: Nur über ihn entsteht eine neue Kachel.
    knopf.hidden = false;
    if (!aktiv) return;
    ausgeblendete.hidden = versteckt === 0;
    ausgeblendete.querySelector('[data-sh-zahl]')!.textContent = `(${versteckt})`;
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
    for (const el of stufen) el.setAttribute('aria-checked', String(el.dataset.shGroesseWahl === groesse()));
    text.textContent = (anzahl < 2 ? '' : gewaehlt ? hinweis.dataset.zweite : hinweis.dataset.hinweis) ?? '';
    zurueck.setAttribute('aria-disabled', String(schritte.length === 0));
  };

  const richteSpalten = () => {
    if (!aktiv) return;
    // Gemessen wird immer die Standardgröße: Sonst änderte sich mit der Stufe auch die Breite der Kacheln hier.
    const gezeigt = d.raster.dataset.shGroesse;
    delete d.raster.dataset.shGroesse;
    const spalten = getComputedStyle(d.raster).gridTemplateColumns.split(' ').length;
    if (gezeigt) d.raster.dataset.shGroesse = gezeigt;
    uebersicht.style.setProperty('--sh-spalten', String(groesse() === 'standard' ? spalten : Math.min(2, spalten)));
  };

  const ruhig = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const gleite = (k: string, von?: DOMRect) => {
    const el = kachelVon(k);
    if (!el || !von || ruhig()) return;
    const r = el.getBoundingClientRect();
    el.animate?.([{ transform: `translate(${von.left - r.left}px, ${von.top - r.top}px)`, zIndex: 1 }, { transform: 'none', zIndex: 1 }], { duration: 220, easing: 'ease-out' });
  };

  /** `von`: Wo die losgelassene Kachel gerade schwebt. */
  const setzeTausch = (neu: Schritt[], [a, b]: [string, string], von = kachelVon(a)?.getBoundingClientRect()) => {
    const andere = kachelVon(b)?.getBoundingClientRect();
    gewaehlt = undefined;
    schritte = neu;
    zeichne();
    gleite(a, von);
    gleite(b, andere);
    haptik('erfolg');
    const wort = (k: string) => kachelVon(k)?.querySelector('.sh-anordnen-wort')?.textContent ?? '';
    sageAn(fuelle(d.getauscht, { a: wort(a), b: wort(b) }));
  };
  const tauscheNeu = (a: string, b: string, von?: DOMRect) => {
    setzeTausch([...schritte, { paar: [a, b] }], [a, b], von);
    kachelVon(a)?.focus({ preventScroll: true });
  };
  const setzeGroesse = (neu: Schritt[]) => {
    schritte = neu;
    richteSpalten();
    zeichne();
    haptik('leicht');
  };
  const nachOben = () => {
    root.scrollTop = 0;
    window.scrollTo(0, 0);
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
    aktiv = true;
    gewaehlt = ausBlatt = vorgabe;
    vorgabe = undefined;
    schritte = [];
    gezeichnet = '';
    root.dataset.shModus = 'anordnen';
    feld.hidden = hinweis.hidden = abbrechen.hidden = wahl.hidden = uebersicht.hidden = false;
    if (neu) neu.hidden = false;
    titel.textContent = feld.dataset.titel ?? '';
    titel.tabIndex = -1;
    d.schliesseLeiste();
    richteSpalten();
    zeichne();
    nachOben();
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
    schritte = [];
    delete root.dataset.shModus;
    feld.hidden = hinweis.hidden = abbrechen.hidden = wahl.hidden = uebersicht.hidden = ausgeblendete.hidden = true;
    if (neu) neu.hidden = true;
    uebersicht.replaceChildren();
    titel.textContent = hauptTitel;
    nachOben();
    if (ziel) d.hebeHervor(ziel);
    // Ab Seite 2 ist der Regler-Button unsichtbar und nimmt keinen Fokus an.
    else (knopf.closest('[data-spaeter]')?.querySelector<HTMLElement>('[data-sh-seite="-1"]') ?? knopf).focus({ preventScroll: true });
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
      const letzter = schritte.at(-1);
      if (!letzter) return;
      const rest = schritte.slice(0, -1);
      if ('paar' in letzter) {
        setzeTausch(rest, letzter.paar);
        kachelVon(letzter.paar[0])?.scrollIntoView?.({ block: 'nearest' });
        return;
      }
      setzeGroesse(rest);
      nachOben();
      sageAn(`${wahl.dataset.titel}: ${jeSeite(groesse())}`);
    },
    { signal },
  );
  feld.querySelector('[data-sh-anordnen-fertig]')!.addEventListener(
    'click',
    () => {
      if (!d.speichere(paare(), neueGroesse())) {
        root.querySelector('[data-sh-speicherfehler]:not([hidden])')?.scrollIntoView?.({ block: 'center' });
        return;
      }
      schritte = [];
      zeichne();
      verlasse();
    },
    { signal },
  );
  abbrechen.addEventListener('click', verlasse, { signal });
  for (const el of stufen)
    el.addEventListener(
      'click',
      () => {
        const neu = pruefeGroesse(el.dataset.shGroesseWahl);
        if (neu !== groesse()) setzeGroesse([...schritte, { groesse: neu }]);
      },
      { signal },
    );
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
