import type Sortable from 'sortablejs';
import { trackUmami } from '../umami-track';
import { kachelbild } from '../sprechhilfe-bilder';
import { FOTO_MAX_ANZAHL, bereinigeFotoText } from '../sprechhilfe-fotos';
import { EIGENE_MAX_ANZAHL } from '../sprechhilfe-grenzen';
import { fotoKennung, ladeOrdnung, mischeOrdnung, satzKennung, START, type OrdnungEintrag } from '../sprechhilfe-ordnung';
import { bereinigeSatz, bereinigeWort, bildVon, ersetzeSatz, ladeEigene, ladeSatzbilder, setzeWiederEin, type Satzbild } from '../sprechhilfe-saetze';
import { verkleinere } from './bild-verkleinern';
import { haptik } from './haptik';
import { ordneKacheln, setzeEigeneKacheln } from './sprechhilfe-eigene-kacheln';
import { macheBlattSchliessbar } from './sprechhilfe-blatt';
import { alleFotos, loescheFoto, neuesFoto, speichereFoto, type Foto } from './sprechhilfe-fotos';
import { KACHELN_JE_SEITE } from './sprechhilfe-kacheln';
import { bleibtGespeichert, lies, schreibe, STORAGE_KEYS } from './sprechhilfe-speicher';
import { teilen, zeige } from './sprechhilfe-teilen';
import { fuelle, seitenTexte } from './sprechhilfe-texte';

const BEARBEITEN = '#bearbeiten';
const SVG = 'http://www.w3.org/2000/svg';
const DESKTOP = '(min-width: 64rem) and (min-height: 40rem) and (pointer: fine)';

type Offen =
  | { art: 'neu' }
  | { art: 'fest'; kennung: string; hatSatz: boolean }
  | { art: 'satz'; kennung: string; satz: string }
  | { art: 'foto'; kennung: string; foto: Foto };
type StandardAenderung = { w?: string; s?: string; b?: string };
type Zurueck =
  | { art: 'satz'; satz: string; index: number; bild?: Satzbild; aus: boolean }
  | { art: 'foto'; foto: Foto; aus: boolean }
  | { art: 'start'; eintrag: OrdnungEintrag; kacheln?: Record<string, StandardAenderung> };

/** Wechselt auf Start zwischen den Kacheln und „Meine Startseite“; die Zurücktaste führt wieder zu den Kacheln. */
function verwaltung(root: HTMLElement, signal: AbortSignal): () => void {
  const box = root.querySelector<HTMLElement>('[data-sh-meine]');
  const start = root.querySelector<HTMLElement>('[data-sh-start]');
  const fertig = root.querySelector<HTMLElement>('[data-sh-bearbeiten-knopf]');
  const zeigeAn = (an: boolean) => {
    if (!box || !start || !fertig) return;
    box.hidden = !an;
    fertig.hidden = !an;
    start.hidden = an;
    root.classList.toggle('sh-verwaltet', an);
  };
  const oeffne = () => {
    if (location.hash !== BEARBEITEN) history.pushState({ shBearbeiten: true }, '', BEARBEITEN);
    zeigeAn(true);
    window.scrollTo?.(0, 0);
    box?.querySelector<HTMLElement>('[data-sh-meine-titel]')?.focus();
  };
  fertig?.addEventListener(
    'click',
    () => {
      const hilfePfad = fertig.dataset.shHilfePfad ?? '';
      const ausEinstellungen = (() => {
        if (!document.referrer || history.length < 2 || !hilfePfad) return false;
        try {
          const von = new URL(document.referrer);
          return von.origin === location.origin && von.pathname === hilfePfad;
        } catch {
          return false;
        }
      })();
      if ((history.state as { shBearbeiten?: boolean } | null)?.shBearbeiten) {
        zeigeAn(false);
        history.back();
      } else if (ausEinstellungen) {
        history.back();
      } else {
        zeigeAn(false);
        history.replaceState(null, '', location.pathname + location.search);
        root.querySelector<HTMLElement>('[data-sh-start] li:not([data-sh-aus], [data-sh-ausgeblendet]) .sh-kachel')?.focus();
      }
    },
    { signal },
  );
  window.addEventListener('popstate', () => zeigeAn(location.hash === BEARBEITEN), { signal });
  window.addEventListener('hashchange', () => zeigeAn(location.hash === BEARBEITEN), { signal });
  zeigeAn(location.hash === BEARBEITEN);
  return oeffne;
}

function bildElement(href: string): SVGSVGElement {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('class', 'sh-bild');
  svg.setAttribute('viewBox', '0 0 320 320');
  svg.setAttribute('aria-hidden', 'true');
  const image = document.createElementNS(SVG, 'image');
  image.setAttribute('href', href);
  image.setAttribute('width', '320');
  image.setAttribute('height', '320');
  svg.append(image);
  return svg;
}

function holeNeuenSatz(): string | null {
  try {
    const satz = sessionStorage.getItem(STORAGE_KEYS.SPRECHHILFE_NEUER_SATZ);
    sessionStorage.removeItem(STORAGE_KEYS.SPRECHHILFE_NEUER_SATZ);
    return satz;
  } catch {
    return null;
  }
}

const spanne = (klasse: string, text: string) => Object.assign(document.createElement('span'), { className: klasse, textContent: text });

/** Mit Bild oder Wort sieht ein eigener Satz aus wie eine feste Kachel; gezeigt und gesprochen wird der ganze Satz. */
function satzKachel(satz: string, extra?: Satzbild): HTMLButtonElement {
  const knopf = document.createElement('button');
  knopf.type = 'button';
  knopf.dataset.satz = satz;
  if (!extra) {
    knopf.className = 'sh-kachel sh-kachel-satz';
    knopf.append(spanne('sh-satztext', satz));
    return knopf;
  }
  knopf.className = 'sh-kachel';
  if (extra.b) knopf.append(bildElement(kachelbild(extra.b)));
  knopf.append(spanne(extra.w ? 'sh-wort' : 'sh-wort sh-wort-lang', extra.w ?? satz), spanne('sh-voll', satz));
  return knopf;
}

/**
 * „Meine Startseite“: eine Liste aller Kacheln zum Ordnen und Ausblenden, ein Blatt zum Anlegen und Ändern
 * (Marc, 08.12.2026). Die Liste entsteht aus dem Raster auf Start, damit beide nie auseinanderlaufen.
 */
export function startseite(root: HTMLElement, signal: AbortSignal, zeigeGross: (satz: string, von: HTMLElement, bild?: string) => void): void {
  const box = root.querySelector<HTMLElement>('[data-sh-meine]');
  const raster = root.querySelector<HTMLElement>('[data-sh-start] [data-sh-kacheln]');
  const blatt = root.querySelector<HTMLDialogElement>('dialog[data-sh-blatt]');
  if (!box || !raster || !blatt) return;
  const { t } = seitenTexte();
  const el = <T extends HTMLElement = HTMLElement>(s: string) => box.querySelector<T>(s)!;
  const liste = el('[data-sh-kachelliste]');
  const formular = el<HTMLFormElement>('[data-sh-neu]');
  const satzFeld = el<HTMLInputElement>('#sh-neuer-satz');
  const wortFeld = el<HTMLInputElement>('#sh-wort');
  const wahl = el<HTMLInputElement>('[data-sh-foto-wahl]');
  const fehler = el('[data-sh-fehler]');
  const leiste = el('[data-sh-rueckgaengig]');
  const status = el('[data-sh-ordnen-status]');

  const bildNameVonHref = (href: string) => href.match(/\/([^/]+)\.\w+(?:\?|$)/)?.[1] ?? '';
  const standard = new Map<string, { wort: string; satz?: string; bild: string }>();
  for (const li of [...raster.children] as HTMLElement[]) {
    const kennung = li.dataset.shId;
    if (!kennung || li.dataset.shEigen) continue;
    const knopf = li.querySelector<HTMLElement>('.sh-kachel');
    standard.set(kennung, {
      wort: li.querySelector('.sh-wort')?.textContent?.trim() ?? '',
      satz: knopf?.dataset.satz,
      bild: bildNameVonHref(li.querySelector('.sh-bild image')?.getAttribute('href') ?? ''),
    });
  }
  const ladeStandard = (): Record<string, StandardAenderung> => {
    try {
      const roh = JSON.parse(lies(STORAGE_KEYS.SPRECHHILFE_KACHELN) ?? '{}') as unknown;
      return roh && typeof roh === 'object' && !Array.isArray(roh) ? (roh as Record<string, StandardAenderung>) : {};
    } catch {
      return {};
    }
  };
  let kachelAenderungen = ladeStandard();
  const wendeStandardAn = () => {
    for (const [kennung, orig] of standard) {
      const li = [...raster.children].find((el) => (el as HTMLElement).dataset.shId === kennung) as HTMLElement | undefined;
      if (!li) continue;
      const ov = kachelAenderungen[kennung];
      const wortEl = li.querySelector('.sh-wort');
      if (wortEl) wortEl.textContent = ov?.w || orig.wort;
      if (orig.satz !== undefined) {
        const satz = ov?.s || orig.satz;
        const knopf = li.querySelector<HTMLElement>('.sh-kachel');
        if (knopf) knopf.dataset.satz = satz;
        const voll = li.querySelector('.sh-voll');
        if (voll) voll.textContent = satz;
      }
      const bild = ov?.b !== undefined ? ov.b : orig.bild;
      const svg = li.querySelector<SVGSVGElement>('.sh-bild');
      if (svg) {
        svg.style.display = bild ? '' : 'none';
        if (bild) svg.querySelector('image')?.setAttribute('href', kachelbild(bild));
      }
    }
  };
  wendeStandardAn();

  /** Quelle der Wahrheit während der Sitzung: bleibt gültig, auch wenn der Browser das Speichern verweigert. */
  let saetze = ladeEigene(lies(STORAGE_KEYS.SPRECHHILFE_SAETZE));
  let bilder = ladeSatzbilder(lies(STORAGE_KEYS.SPRECHHILFE_SATZBILDER));
  let fotos: Foto[] = [];
  let urls: string[] = [];
  let offen: Offen = { art: 'neu' };
  let neuesBild: Blob | null = null;
  let vorschauUrl = '';
  let zurueck: Zurueck | null = null;
  let fotosGehen = true;
  let zuletztGespeichert = '';
  let ziehen: Sortable[] = [];
  /** Verhindert, dass das Loslassen nach einem Drag versehentlich das Bearbeitungsblatt öffnet. */
  let zogGerade = false;

  const merke = (schluessel: string, wert: unknown) => {
    const ok = schreibe(schluessel, JSON.stringify(wert));
    el('[data-sh-speicherfehler]').hidden = ok;
    return ok;
  };
  const speichereSaetze = (neu: string[]) => {
    saetze = neu;
    bilder = Object.fromEntries(Object.entries(bilder).filter(([satz]) => neu.includes(satz)));
    const ok = merke(STORAGE_KEYS.SPRECHHILFE_SAETZE, saetze);
    merke(STORAGE_KEYS.SPRECHHILFE_SATZBILDER, bilder);
    if (ok && neu.length > 0) bleibtGespeichert();
  };

  const eintrag = (): OrdnungEintrag => ladeOrdnung(lies(STORAGE_KEYS.SPRECHHILFE_ORDNUNG))[START] ?? { r: [], aus: [] };
  const speichereEintrag = (neu: OrdnungEintrag) => {
    const alles = ladeOrdnung(lies(STORAGE_KEYS.SPRECHHILFE_ORDNUNG));
    if (neu.r.length || neu.aus.length) alles[START] = neu;
    else delete alles[START];
    if (merke(STORAGE_KEYS.SPRECHHILFE_ORDNUNG, alles)) raster.dataset.shGemerkt = JSON.stringify(alles[START] ?? null);
  };
  const kennungenImRaster = () => ([...raster.children] as HTMLElement[]).map((li) => li.dataset.shId!);
  const ersetzeKennung = (alt: string, neu: string) => {
    const e = eintrag();
    const um = (k: string) => (k === alt ? neu : k);
    speichereEintrag({ r: e.r.map(um), aus: e.aus.map(um) });
  };
  const stelleAus = (kennung: string, aus: boolean) => {
    const e = eintrag();
    const ohne = e.aus.filter((k) => k !== kennung);
    speichereEintrag({ r: mischeOrdnung(kennungenImRaster(), e.r), aus: aus ? [...ohne, kennung] : ohne });
  };

  const kacheln = () =>
    ([...raster.children] as HTMLElement[]).map((li) => ({
      li,
      kennung: li.dataset.shId!,
      wort: li.querySelector('.sh-wort, .sh-satztext, .sh-fototext')?.textContent?.trim() || t.foto,
      bild: li.querySelector('.sh-bild image')?.getAttribute('href') ?? li.querySelector('img')?.getAttribute('src') ?? '',
      aus: li.hasAttribute('data-sh-ausgeblendet'),
    }));

  const zeile = ({ kennung, wort, bild, aus }: ReturnType<typeof kacheln>[number]): HTMLLIElement => {
    const li = document.createElement('li');
    li.className = aus ? 'sh-zeile sh-zeile-aus' : 'sh-zeile';
    li.dataset.id = kennung;
    const knopf = (klasse: string, haken: string) => {
      const k = Object.assign(document.createElement('button'), { type: 'button', className: klasse });
      k.setAttribute(haken, '');
      return k;
    };
    const griff = knopf('sh-griff', 'data-sh-griff');
    griff.setAttribute('aria-label', fuelle(t.verschiebenLabel, { wort }));
    griff.append(spanne('sh-griff-striche', '≡'));
    griff.firstElementChild!.setAttribute('aria-hidden', 'true');
    const auf = Object.assign(document.createElement('div'), { className: 'sh-zeile-auf' });
    const rahmen = spanne('sh-zeile-bild', bild ? '' : '„“');
    rahmen.setAttribute('aria-hidden', 'true');
    if (bild) rahmen.append(Object.assign(document.createElement('img'), { src: bild, alt: '', loading: 'lazy', draggable: false }));
    const text = spanne('sh-zeile-text', '');
    text.append(spanne('sh-zeile-wort', wort));
    if (aus) text.append(spanne('sh-zeile-zustand', t.zeileAus));
    auf.append(rahmen, text);
    const bearbeiten = knopf('sh-zeile-bearbeiten', 'data-sh-zeile');
    bearbeiten.setAttribute('aria-label', `${t.kachelNeu}: ${wort}`);
    bearbeiten.innerHTML = '<svg width="20" height="20" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M227.31 73.37 182.63 28.68a16 16 0 0 0-22.63 0L36.69 152A15.86 15.86 0 0 0 32 163.31V208a16 16 0 0 0 16 16h44.69A15.86 15.86 0 0 0 104 219.31L227.31 96a16 16 0 0 0 0-22.63ZM92.69 208H48v-44.69l88-88L180.69 120ZM192 108.68 147.31 64l24-24L216 84.68Z"/></svg>';
    const schalter = knopf('sh-schalter', 'data-sh-schalter');
    schalter.setAttribute('role', 'switch');
    schalter.setAttribute('aria-checked', String(!aus));
    schalter.setAttribute('aria-label', fuelle(t.aufStartLabel, { wort }));
    li.append(griff, auf, bearbeiten, schalter);
    return li;
  };

  const aktiviereZiehen = () => {
    ziehen.forEach((z) => z.destroy());
    ziehen = [];
    if (box.hidden) return;
    void import('./ziehen').then(({ ziehbar }) => {
      if (signal.aborted || box.hidden) return;
      ziehen.forEach((z) => z.destroy());
      ziehen = [...liste.querySelectorAll<HTMLElement>('ul')].map((ul) =>
        ziehbar(ul, {
          group: 'sh-start',
          draggable: 'li',
          handle: '.sh-griff',
          filter: '.sh-schalter',
          preventOnFilter: false,
          delay: 80,
          delayOnTouchOnly: false,
          touchStartThreshold: 6,
          chosenClass: 'sh-gewaehlt',
          ghostClass: 'sh-platz',
          fallbackClass: 'sh-schwebt',
          fallbackOnBody: false,
          onStart: () => {
            zogGerade = true;
            haptik('mittel');
          },
          onEnd: (e) => {
            const folge = [...liste.querySelectorAll<HTMLElement>('li:not(.sh-schwebt)')].map((li) => li.dataset.id!);
            const kennung = (e.item as HTMLElement).dataset.id!;
            setTimeout(() => (zogGerade = false), 80);
            // Neu zeichnen erst, wenn die Bibliothek mit der Liste fertig ist.
            queueMicrotask(() => ordneUm(folge, kennung));
          },
        }),
      );
    });
  };

  /** Alle Kacheln in einer durchgehenden, geordneten Liste; die Seitenaufteilung übernimmt die Tafel automatisch. */
  const zeichneListe = () => {
    ziehen.forEach((z) => z.destroy());
    ziehen = [];
    const ul = document.createElement('ul');
    ul.className = 'sh-gruppe';
    ul.setAttribute('role', 'list');
    ul.append(...kacheln().map(zeile));
    liste.replaceChildren(ul);
    const ausgeblendet = kacheln().filter((k) => k.aus).length;
    const zahl = el('[data-sh-aus-zahl]');
    zahl.hidden = ausgeblendet === 0;
    zahl.textContent = fuelle(t.ausgeblendetZahl, { n: ausgeblendet });
    aktiviereZiehen();
  };

  const alles = () => {
    ordneKacheln(root);
    zeichneListe();
  };

  const ordneUm = (folge: string[], kennung: string) => {
    if (folge.join() === kennungenImRaster().join()) return;
    const e = eintrag();
    speichereEintrag({ r: mischeOrdnung(folge, e.r), aus: e.aus });
    schliesseLeiste();
    alles();
    const wort = kacheln().find((k) => k.kennung === kennung)?.wort ?? '';
    status.textContent = `${wort}: ${fuelle(t.stelle, { n: folge.indexOf(kennung) + 1, max: folge.length })}`;
    trackUmami('sprechhilfe-startseite', { aktion: 'verschoben' });
  };
  const ruecke = (kennung: string, ziel: -1 | 1 | 'anfang') => {
    const folge = kennungenImRaster();
    const von = folge.indexOf(kennung);
    const nach = ziel === 'anfang' ? 0 : von + ziel;
    if (von < 0 || nach < 0 || nach >= folge.length) return;
    folge.splice(nach, 0, ...folge.splice(von, 1));
    ordneUm(folge, kennung);
  };
  const zeileVon = (kennung: string) => liste.querySelector<HTMLElement>(`li[data-id="${CSS.escape(kennung)}"]`);

  const zeigeLeiste = (text: string, was: Zurueck | null) => {
    zurueck = was;
    el('[data-sh-rueck-text]').textContent = text;
    el('[data-sh-rueck-knopf]').hidden = !was;
    leiste.hidden = false;
  };
  function schliesseLeiste() {
    zurueck = null;
    leiste.hidden = true;
  }

  const zeichneSaetze = () => {
    setzeEigeneKacheln(root, 'satz', saetze.map((satz) => ({ kennung: satzKennung(satz), kachel: satzKachel(satz, bildVon(bilder, satz)) })));
    el('[data-sh-eigene]').replaceChildren(...saetze.map((satz) => Object.assign(document.createElement('li'), { textContent: satz })));
    box.querySelectorAll<HTMLElement>('[data-sh-mit-saetzen]').forEach((e) => (e.hidden = saetze.length === 0));
    zeichneListe();
  };

  const zeichneFotos = () => {
    urls.forEach((u) => URL.revokeObjectURL(u));
    urls = fotos.map((f) => URL.createObjectURL(f.bild));
    setzeEigeneKacheln(
      root,
      'foto',
      fotos.map((f, i) => {
        const knopf = Object.assign(document.createElement('button'), { type: 'button', className: 'sh-kachel sh-kachel-foto' });
        knopf.dataset.shFoto = String(i);
        knopf.setAttribute('data-sh-ohne-verlauf', '');
        const name = f.text || f.wort;
        knopf.setAttribute('aria-label', name ? fuelle(t.fotoZeigenLabel, { text: name }) : t.fotoZeigen);
        knopf.append(Object.assign(document.createElement('img'), { src: urls[i], alt: '' }));
        if (f.wort || f.text) knopf.append(spanne('sh-fototext', f.wort || f.text));
        return { kennung: fotoKennung(f.id), kachel: knopf };
      }),
    );
    zeichneListe();
  };

  const ladeFotos = async () => {
    try {
      fotos = await alleFotos();
      zeichneFotos();
    } catch {
      fotosGehen = false;
    }
  };

  const gewaehlt = () => formular.querySelector<HTMLInputElement>('input[name="sh-bild"]:checked')?.value ?? '';

  const bildLeiste = el('[data-sh-bildwahl-leiste]');
  const bildLabels = [...bildLeiste.querySelectorAll<HTMLLabelElement>('label')];
  const sortiereBilder = (mitGewaehltem = false) => {
    const woerter = `${wortFeld.value} ${satzFeld.value}`
      .toLowerCase()
      .split(/[\s.,!?;:„“"()]+/)
      .filter((w) => w.length >= 2);
    const aktiv = mitGewaehltem ? gewaehlt() : '';
    const [ohne, ...rest] = bildLabels;
    const trefferWert = (label: HTMLLabelElement) => {
      const wert = label.querySelector('input')?.value ?? '';
      if (aktiv && wert === aktiv) return 3;
      if (!woerter.length) return 0;
      const alt = (label.querySelector('img')?.alt ?? '').toLowerCase();
      if (!alt) return 0;
      if (woerter.some((w) => alt === w)) return 2;
      if (woerter.some((w) => alt.includes(w) || w.includes(alt))) return 1;
      return 0;
    };
    const geordnet = [...rest].sort((a, b) => trefferWert(b) - trefferWert(a));
    bildLeiste.replaceChildren(ohne, ...geordnet);
    bildLeiste.scrollLeft = 0;
  };

  const zeigeVorschau = () => {
    const ziel = el('[data-sh-blatt-vorschau]');
    const wort = bereinigeWort(wortFeld.value) || bereinigeSatz(satzFeld.value);
    const bild = gewaehlt();
    const foto = neuesBild ?? (offen.art === 'foto' ? offen.foto.bild : null);
    if (vorschauUrl) URL.revokeObjectURL(vorschauUrl);
    vorschauUrl = foto ? URL.createObjectURL(foto) : '';
    ziel.replaceChildren(
      ...(foto ? [Object.assign(document.createElement('img'), { src: vorschauUrl, alt: '' })] : bild ? [bildElement(kachelbild(bild))] : []),
      spanne('sh-wort sh-wort-lang', wort),
    );
  };

  const zeigeBildteil = (an: boolean) => {
    el('[data-sh-bildteil]').hidden = !an;
    el('[data-sh-bild-dazu]').setAttribute('aria-expanded', String(an));
    el('[data-sh-blatt-vorschau]').hidden = !an && offen.art === 'neu';
  };
  const folgeSichtfeld = () => {
    const v = window.visualViewport;
    if (!v) return;
    blatt.style.setProperty('--sh-hoehe', `${v.height}px`);
    blatt.style.setProperty('--sh-oben', `${v.offsetTop}px`);
  };
  window.visualViewport?.addEventListener('resize', folgeSichtfeld, { signal });
  window.visualViewport?.addEventListener('scroll', folgeSichtfeld, { signal });

  const richteBlattAus = () => {
    const alsApp = window.matchMedia?.('(display-mode: standalone)').matches === true;
    if (window.matchMedia?.(DESKTOP).matches !== true || alsApp || root.closest('.sh-arbeitsplatz')) {
      blatt.style.left = '';
      blatt.style.bottom = '';
      blatt.style.width = '';
      blatt.style.maxHeight = '';
      return;
    }
    const r = root.getBoundingClientRect();
    const rand = parseFloat(getComputedStyle(root).borderLeftWidth) || 0;
    blatt.style.left = `${r.left + rand}px`;
    blatt.style.bottom = `${Math.max(0, window.innerHeight - (r.bottom - rand))}px`;
    blatt.style.width = `${Math.max(0, r.width - 2 * rand)}px`;
    blatt.style.maxHeight = `${Math.max(0, (r.height - 2 * rand) * 0.92)}px`;
  };
  window.addEventListener('resize', () => blatt.open && richteBlattAus(), { signal });
  window.addEventListener('scroll', () => blatt.open && richteBlattAus(), { passive: true, signal });

  const oeffneBlatt = (was: Offen, vorgabe = '') => {
    offen = was;
    neuesBild = null;
    wahl.value = '';
    zeige(fehler, '');
    schliesseLeiste();
    const kachel = was.art === 'neu' ? undefined : kacheln().find((k) => k.kennung === was.kennung);
    el('[data-sh-blatt-titel]').textContent = kachel?.wort ?? t.kachelNeu;
    blatt.toggleAttribute('data-neu', was.art === 'neu');
    el('[data-sh-verwerfen-frage]').hidden = true;
    folgeSichtfeld();
    formular.hidden = false;
    const satzLabel = formular.querySelector<HTMLElement>('label[for="sh-neuer-satz"]');
    if (was.art === 'fest') {
      const orig = standard.get(was.kennung)!;
      const ov = kachelAenderungen[was.kennung];
      satzFeld.hidden = !was.hatSatz;
      if (satzLabel) satzLabel.hidden = !was.hatSatz;
      satzFeld.value = was.hatSatz ? (ov?.s ?? orig.satz ?? '') : '';
      wortFeld.value = ov?.w ?? orig.wort;
      const aktuellesBild = ov?.b !== undefined ? ov.b : orig.bild;
      formular.querySelectorAll<HTMLInputElement>('input[name="sh-bild"]').forEach((r) => (r.checked = r.value === aktuellesBild));
      el('[data-sh-bildwahl]').hidden = false;
      el('[data-sh-foto-neu]').hidden = true;
      el('[data-sh-neu-senden-text]').textContent = t.speichern;
      el('[data-sh-kachel-loeschen]').hidden = true;
      zeigeBildteil(true);
    } else {
      satzFeld.hidden = false;
      if (satzLabel) satzLabel.hidden = false;
      const extra = was.art === 'satz' ? bildVon(bilder, was.satz) : undefined;
      satzFeld.value = was.art === 'satz' ? was.satz : was.art === 'foto' ? was.foto.text : vorgabe;
      wortFeld.value = was.art === 'foto' ? (was.foto.wort ?? '') : (extra?.w ?? '');
      formular.querySelectorAll<HTMLInputElement>('input[name="sh-bild"]').forEach((r) => (r.checked = r.value === (extra?.b ?? '')));
      el('[data-sh-bildwahl]').hidden = was.art === 'foto';
      el('[data-sh-foto-neu]').hidden = !fotosGehen;
      el('[data-sh-foto-neu-text]').textContent = was.art === 'foto' ? t.fotoAnderes : t.fotoEigenes;
      el('[data-sh-neu-senden-text]').textContent = was.art === 'neu' ? t.aufStart : t.speichern;
      el('[data-sh-kachel-loeschen]').hidden = was.art === 'neu';
      zeigeBildteil(was.art === 'foto' || !!extra);
    }
    zeigeVorschau();
    sortiereBilder(true);
    richteBlattAus();
    if (blatt.showModal) blatt.showModal();
    else blatt.setAttribute('open', '');
    if (was.art === 'neu') satzFeld.focus();
  };
  const schliesseBlatt = () => {
    if (blatt.close) blatt.close();
    else blatt.removeAttribute('open');
  };

  /** Ein getippter neuer Satz geht nicht durch einen Fehltipp verloren. */
  let ausSchreiben: string | null = null;
  const verwirfBlatt = () => {
    schliesseBlatt();
    if (ausSchreiben !== null) history.back();
  };
  const verlasseBlatt = () => {
    const getippt = satzFeld.value.trim();
    // Der Satz aus „Schreiben“ liegt dort noch; gefragt wird erst nach einer Änderung.
    if (offen.art !== 'neu') return schliesseBlatt();
    if (!getippt || getippt === ausSchreiben) return verwirfBlatt();
    el('[data-sh-verwerfen-frage]').hidden = false;
    el('[data-sh-weiter]').focus();
  };
  blatt.addEventListener(
    'cancel',
    (e) => {
      e.preventDefault();
      verlasseBlatt();
    },
    { signal },
  );
  macheBlattSchliessbar(blatt, verlasseBlatt, signal);

  const zeigeNeue = (kennung: string) => {
    const sichtbar = kacheln().filter((k) => !k.aus);
    const seite = Math.floor(sichtbar.findIndex((k) => k.kennung === kennung) / KACHELN_JE_SEITE) + 1;
    zeigeLeiste(document.documentElement.dataset.shAnsicht === 'liste' ? t.kachelDaListe : fuelle(t.kachelDa, { n: seite }), null);
    const li = zeileVon(kennung);
    li?.classList.add('sh-neu-da');
    li?.querySelector<HTMLElement>('[data-sh-zeile]')?.focus();
    li?.scrollIntoView?.({ block: 'center' });
  };

  const speichereStandard = (satz: string, wort: string, bild: string): string => {
    if (offen.art !== 'fest') return '';
    if (offen.hatSatz && !satz) return t.leerFeld;
    const orig = standard.get(offen.kennung)!;
    const neuWort = wort || (offen.hatSatz ? satz : orig.wort);
    const eintragNeu: StandardAenderung = {
      ...(neuWort !== orig.wort && { w: neuWort }),
      ...(offen.hatSatz && satz !== orig.satz && { s: satz }),
      ...(bild !== orig.bild && { b: bild }),
    };
    const naechste = { ...kachelAenderungen };
    if (Object.keys(eintragNeu).length > 0) naechste[offen.kennung] = eintragNeu;
    else delete naechste[offen.kennung];
    kachelAenderungen = naechste;
    merke(STORAGE_KEYS.SPRECHHILFE_KACHELN, kachelAenderungen);
    wendeStandardAn();
    zuletztGespeichert = offen.kennung;
    return '';
  };

  const speichereSatz = (satz: string, wort: string, bild: string): string => {
    if (!satz) return t.leerFeld;
    const index = offen.art === 'satz' ? saetze.indexOf(offen.satz) : -1;
    if (index < 0) {
      if (saetze.includes(satz)) return t.schonDa;
      if (saetze.length >= EIGENE_MAX_ANZAHL) return fuelle(t.voll, { max: EIGENE_MAX_ANZAHL });
    }
    const neu = index < 0 ? [...saetze, satz] : ersetzeSatz(saetze, index, satz);
    if (!neu) return t.schonDa;
    if (offen.art === 'satz') {
      delete bilder[offen.satz];
      ersetzeKennung(offen.kennung, satzKennung(satz));
    } else {
      stelleAus(satzKennung(satz), false);
      trackUmami('sprechhilfe-satz-neu');
    }
    if (wort || bild) bilder = { ...bilder, [satz]: { ...(wort && { w: wort }), ...(bild && { b: bild }) } };
    speichereSaetze(neu);
    zeichneSaetze();
    zuletztGespeichert = satzKennung(satz);
    return '';
  };

  const speichereAlsFoto = async (text: string, wort: string): Promise<string> => {
    const alt = offen.art === 'foto' ? offen.foto : null;
    const bild = neuesBild ?? alt?.bild;
    if (!bild) return '';
    if (!alt && fotos.length >= FOTO_MAX_ANZAHL) return fuelle(t.fotosVoll, { max: FOTO_MAX_ANZAHL });
    const foto: Foto = { id: alt?.id ?? crypto.randomUUID(), bild, text: bereinigeFotoText(text), erstellt: alt?.erstellt ?? Date.now(), ...(wort && { wort }) };
    try {
      if (alt) await speichereFoto(foto);
      else await neuesFoto(foto, fotos);
      fotos = await alleFotos();
    } catch {
      return t.fotoNichtGespeichert;
    }
    bleibtGespeichert();
    if (offen.art === 'satz') {
      const satz = offen.satz;
      ersetzeKennung(offen.kennung, fotoKennung(foto.id));
      speichereSaetze(saetze.filter((s) => s !== satz));
      zeichneSaetze();
    }
    zeichneFotos();
    zuletztGespeichert = fotoKennung(foto.id);
    return '';
  };

  const loesche = async () => {
    if (offen.art === 'satz') {
      const { satz, kennung } = offen;
      const was: Zurueck = { art: 'satz', satz, index: saetze.indexOf(satz), bild: bildVon(bilder, satz), aus: eintrag().aus.includes(kennung) };
      stelleAus(kennung, false);
      speichereSaetze(saetze.filter((s) => s !== satz));
      schliesseBlatt();
      zeichneSaetze();
      zeigeLeiste(fuelle(t.geloescht, { satz }), was);
    } else if (offen.art === 'foto') {
      const { foto, kennung } = offen;
      const was: Zurueck = { art: 'foto', foto, aus: eintrag().aus.includes(kennung) };
      stelleAus(kennung, false);
      try {
        await loescheFoto(foto.id);
      } catch {
        zeige(fehler, t.fotoNichtGeloescht);
        return;
      }
      fotos = fotos.filter((f) => f.id !== foto.id);
      schliesseBlatt();
      zeichneFotos();
      const name = foto.wort || foto.text;
      zeigeLeiste(name ? fuelle(t.geloescht, { satz: name }) : t.fotoGeloescht, was);
    }
  };

  const nimmZurueck = async () => {
    const was = zurueck;
    schliesseLeiste();
    if (!was) return;
    if (was.art === 'start') {
      speichereEintrag(was.eintrag);
      if (was.kacheln) {
        kachelAenderungen = was.kacheln;
        merke(STORAGE_KEYS.SPRECHHILFE_KACHELN, kachelAenderungen);
        wendeStandardAn();
      }
      alles();
    } else if (was.art === 'satz') {
      if (was.bild) bilder = { ...bilder, [was.satz]: was.bild };
      if (was.aus) stelleAus(satzKennung(was.satz), true);
      speichereSaetze(setzeWiederEin(saetze, was.satz, was.index));
      zeichneSaetze();
    } else {
      try {
        await speichereFoto(was.foto);
        fotos = await alleFotos();
        if (was.aus) stelleAus(fotoKennung(was.foto.id), true);
        zeichneFotos();
      } catch {
        zeigeLeiste(t.fotoNichtZurueck, null);
      }
    }
  };

  box.addEventListener(
    'click',
    (e) => {
      const ziel = e.target as HTMLElement;
      const treffer = (s: string) => ziel.closest<HTMLElement>(s);
      const kennung = treffer('li[data-id]')?.dataset.id;
      if (kennung && treffer('[data-sh-schalter]')) {
        const k = kacheln();
        const war = k.find((x) => x.kennung === kennung)!.aus;
        // Eine leere Startseite hilft beim Sprechen nicht.
        if (!war && k.filter((x) => !x.aus).length === 1) {
          haptik('warnung');
          return zeigeLeiste(t.kachelBleibt, null);
        }
        haptik('leicht');
        schliesseLeiste();
        stelleAus(kennung, !war);
        alles();
        zeileVon(kennung)?.querySelector<HTMLElement>('[data-sh-schalter]')?.focus();
        trackUmami('sprechhilfe-startseite', { aktion: war ? 'ein' : 'aus' });
        return;
      }
      if (kennung && treffer('[data-sh-zeile]')) {
        if (zogGerade) return;
        const li = kacheln().find((x) => x.kennung === kennung)!.li;
        const satz = li.dataset.shEigen === 'satz' ? saetze.find((s) => satzKennung(s) === kennung) : undefined;
        const foto = li.dataset.shEigen === 'foto' ? fotos.find((f) => fotoKennung(f.id) === kennung) : undefined;
        return oeffneBlatt(
          satz
            ? { art: 'satz', kennung, satz }
            : foto
              ? { art: 'foto', kennung, foto }
              : { art: 'fest', kennung, hatSatz: standard.get(kennung)?.satz !== undefined },
        );
      }
      if (treffer('[data-sh-kachel-neu]')) {
        ausSchreiben = null;
        return oeffneBlatt({ art: 'neu' });
      }
      if (treffer('[data-sh-blatt-zu]')) return verlasseBlatt();
      if (treffer('[data-sh-verwerfen]')) return verwirfBlatt();
      if (treffer('[data-sh-weiter]')) {
        el('[data-sh-verwerfen-frage]').hidden = true;
        return satzFeld.focus();
      }
      if (treffer('[data-sh-bild-dazu]')) {
        zeigeBildteil(true);
        return wortFeld.focus();
      }
      if (treffer('[data-sh-foto-neu]')) return wahl.click();
      if (treffer('[data-sh-kachel-loeschen]')) return void loesche();
      if (treffer('[data-sh-rueck-knopf]')) return void nimmZurueck();
      if (treffer('[data-sh-anfangszustand]')) {
        el('[data-sh-anfang-frage]').hidden = false;
        return el('[data-sh-anfang-nein]').focus();
      }
      if (treffer('[data-sh-anfang-nein]')) {
        el('[data-sh-anfang-frage]').hidden = true;
        return el('[data-sh-anfangszustand]').focus();
      }
      if (treffer('[data-sh-anfang-ja]')) {
        el('[data-sh-anfang-frage]').hidden = true;
        const vorher = eintrag();
        const vorherKacheln = { ...kachelAenderungen };
        speichereEintrag({ r: [], aus: [] });
        kachelAenderungen = {};
        merke(STORAGE_KEYS.SPRECHHILFE_KACHELN, kachelAenderungen);
        wendeStandardAn();
        alles();
        zeigeLeiste(t.anfangWieder, { art: 'start', eintrag: vorher, kacheln: vorherKacheln });
        trackUmami('sprechhilfe-startseite', { aktion: 'zurueck' });
      }
    },
    { signal },
  );

  liste.addEventListener(
    'keydown',
    (e) => {
      if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
      const kennung = (e.target as HTMLElement).closest('[data-sh-griff]')?.closest('li')?.dataset.id;
      if (!kennung) return;
      e.preventDefault();
      ruecke(kennung, e.key === 'ArrowUp' ? -1 : 1);
      zeileVon(kennung)?.querySelector<HTMLElement>('[data-sh-griff]')?.focus();
    },
    { signal },
  );

  formular.addEventListener(
    'input',
    (e) => {
      zeige(fehler, '');
      const feldName = (e.target as HTMLInputElement).name;
      if (feldName === 'sh-bild') neuesBild = null;
      else sortiereBilder(false);
      zeigeVorschau();
    },
    { signal },
  );

  wahl.addEventListener(
    'change',
    async () => {
      const datei = wahl.files?.[0];
      if (!datei) return;
      try {
        neuesBild = await verkleinere(datei);
        formular.querySelectorAll<HTMLInputElement>('input[name="sh-bild"]').forEach((r) => (r.checked = false));
        zeige(fehler, '');
        zeigeVorschau();
      } catch {
        zeige(fehler, t.fotoKaputt);
      }
    },
    { signal },
  );

  let speichert = false;
  formular.addEventListener(
    'submit',
    async (e) => {
      e.preventDefault();
      // Ein Foto zu speichern dauert; ein zweiter Tipp legte es doppelt an.
      if (speichert) return;
      speichert = true;
      const satz = bereinigeSatz(satzFeld.value);
      const wort = bereinigeWort(wortFeld.value);
      const meldung =
        offen.art === 'fest'
          ? speichereStandard(satz, wort, gewaehlt())
          : neuesBild || offen.art === 'foto'
            ? await speichereAlsFoto(satz, wort)
            : speichereSatz(satz, wort, gewaehlt());
      speichert = false;
      zeige(fehler, meldung);
      if (meldung) {
        haptik('warnung');
        return;
      }
      haptik('erfolg');
      const neu = offen.art === 'neu';
      ausSchreiben = null;
      schliesseBlatt();
      if (neu) zeigeNeue(zuletztGespeichert);
    },
    { signal },
  );

  root.querySelector('[data-sh-start]')?.addEventListener(
    'click',
    (e) => {
      const knopf = (e.target as HTMLElement).closest<HTMLElement>('[data-sh-foto]');
      if (!knopf) return;
      const i = Number(knopf.dataset.shFoto);
      zeigeGross(fotos[i].text, knopf, urls[i]);
    },
    { signal },
  );

  const ladeNeu = () => {
    saetze = ladeEigene(lies(STORAGE_KEYS.SPRECHHILFE_SAETZE));
    bilder = ladeSatzbilder(lies(STORAGE_KEYS.SPRECHHILFE_SATZBILDER));
    zeichneSaetze();
    void ladeFotos();
  };
  root.addEventListener('sh-meine-neu', ladeNeu, { signal });

  signal.addEventListener('abort', () => {
    ziehen.forEach((z) => z.destroy());
    urls.forEach((u) => URL.revokeObjectURL(u));
    if (vorschauUrl) URL.revokeObjectURL(vorschauUrl);
  });

  const ausNeu = location.hash === '#neu';
  if (ausNeu) history.replaceState(null, '', location.pathname + location.search + BEARBEITEN);
  const oeffne = verwaltung(root, signal);
  if (!box.hidden) zeichneListe();
  window.addEventListener('popstate', () => !box.hidden && zeichneListe(), { signal });
  window.addEventListener('hashchange', () => !box.hidden && zeichneListe(), { signal });
  zeichneSaetze();
  if (ausNeu) {
    ausSchreiben = holeNeuenSatz();
    oeffneBlatt({ art: 'neu' }, ausSchreiben ?? '');
  }
  void ladeFotos();
  teilen(root, signal, {
    aktuell: () => saetze,
    uebernimm: (neu) => {
      speichereSaetze(neu);
      zeichneSaetze();
    },
    oeffne,
  });
}
