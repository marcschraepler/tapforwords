import { initialeAussagen, PHRASES } from '../sprechhilfe-ordnung';
import { DESKTOP } from '../sprechhilfe-desktop';
import { trackUmami } from '../umami-track';
import { kachelbild } from '../sprechhilfe-bilder';
import { FOTO_MAX_ANZAHL, bereinigeFotoText } from '../sprechhilfe-fotos';
import { EIGENE_MAX_ANZAHL } from '../sprechhilfe-grenzen';
import { fotoKennung, ladeOrdnung, migriereStartOrdnung, mischeOrdnung, satzKennung, START, type OrdnungEintrag } from '../sprechhilfe-ordnung';
import { bereinigeSatz, bereinigeWort, bildVon, ersetzeSatz, ladeEigene, ladeSatzbilder, setzeWiederEin, type Satzbild } from '../sprechhilfe-saetze';
import { verkleinere } from './bild-verkleinern';
import { haptik } from './haptik';
import { erstelleBildSvg, erstelleSkalaSpan, ladeStandardAenderungen, type StandardAenderung } from './sprechhilfe-bestand';
import { ordneKacheln, setzeEigeneKacheln } from './sprechhilfe-eigene-kacheln';
import { ziehbar } from './ziehen';
import { alleFotos, loescheFoto, neuesFoto, speichereFoto, type Foto } from './sprechhilfe-fotos';
import { bleibtGespeichert, lies, schreibe, STORAGE_KEYS } from './sprechhilfe-speicher';
import { sprich, stoppe } from './sprechhilfe-sprechen';
import { fuelle, seitenTexte } from './sprechhilfe-texte';

const zeige = (el: HTMLElement | null | undefined, text: string) => {
  if (!el) return;
  el.textContent = text;
  el.hidden = !text;
};

const BEARBEITEN = '#bearbeiten';
const AUSWAHL = '#aussagen-hinzufuegen';
const verwaltet = () => [BEARBEITEN, AUSWAHL].includes(location.hash);
const STIFT_SVG =
  '<svg class="sh-zeile-stift" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 5 4 4M4 20l5-1 11-11a2.8 2.8 0 0 0-4-4L5 15z"/></svg>';
const CHECK_SVG =
  '<svg class="sh-zeile-chevron" width="20" height="20" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="m229.66 77.66-128 128a8 8 0 0 1-11.32 0l-56-56a8 8 0 0 1 11.32-11.32L96 188.69 218.34 66.34a8 8 0 0 1 11.32 11.32Z"/></svg>';

type KachelArt = 'aussage' | 'thema' | 'werkzeug';
interface BibliothekDaten {
  kategorien: { id: string; titel: string }[];
  aussagen: Record<string, string[]>;
}
type Offen =
  | { art: 'neu' }
  | { art: 'fest'; kennung: string; hatSatz: boolean }
  | { art: 'satz'; kennung: string; satz: string }
  | { art: 'foto'; kennung: string; foto: Foto };
type Zurueck =
  | { art: 'satz'; satz: string; index: number; bild?: Satzbild; aus: boolean }
  | { art: 'foto'; foto: Foto; aus: boolean }
  | { art: 'start'; eintrag: OrdnungEintrag; kacheln?: Record<string, StandardAenderung> };

/** Wechselt auf Start zwischen den Kacheln und „Meine Startseite“; der Zurück-Link führt zu den Einstellungen. */
function verwaltung(root: HTMLElement, signal: AbortSignal): void {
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
  window.addEventListener('popstate', () => zeigeAn(verwaltet()), { signal });
  window.addEventListener('hashchange', () => zeigeAn(verwaltet()), { signal });
  zeigeAn(verwaltet());
}

function bildElement(href: string): SVGSVGElement {
  return erstelleBildSvg(href);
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
 * Die Home-Verwaltung und die Auswahl verwenden die Aussagen aus dem Start-Raster,
 * einschließlich der ausgeblendeten Einträge.
 */
export function startseite(root: HTMLElement, signal: AbortSignal, zeigeGross: (satz: string, von: HTMLElement, bild?: string) => void): void {
  const box = root.querySelector<HTMLElement>('[data-sh-meine]');
  const raster = root.querySelector<HTMLElement>('[data-sh-start] [data-sh-kacheln]');
  const blatt = root.querySelector<HTMLDialogElement>('dialog[data-sh-blatt]');
  if (!box || !raster || !blatt) return;
  const { t } = seitenTexte();
  const m = JSON.parse(box.dataset.shMeineTexte ?? '{}') as Record<string, string>;
  const bibRoh = root.querySelector('#sh-bibliothek')?.textContent;
  const bibDaten: BibliothekDaten = bibRoh ? (JSON.parse(bibRoh) as BibliothekDaten) : { kategorien: [], aussagen: {} };
  const el = <T extends HTMLElement = HTMLElement>(s: string) => box.querySelector<T>(s)!;
  const liste = el('[data-sh-kachelliste]');
  const weitere = el('[data-sh-weitere-seite]');
  const modus = el<HTMLButtonElement>('[data-sh-edit]');
  let bearbeitet = false;
  const formular = el<HTMLFormElement>('[data-sh-neu]');
  const satzFeld = el<HTMLTextAreaElement>('#sh-neuer-satz');
  const wortFeld = el<HTMLInputElement>('#sh-wort');
  const wahl = el<HTMLInputElement>('[data-sh-foto-wahl]');
  const fehler = el('[data-sh-fehler]');
  const leiste = el('[data-sh-rueckgaengig]');
  const status = el('[data-sh-ordnen-status]');

  const bildNameVonHref = (href: string) => href.match(/\/([^/]+)\.\w+(?:\?|$)/)?.[1] ?? '';
  const standard = new Map<
    string,
    { wort: string; satz?: string; bild: string; stufe?: number; art: KachelArt; href?: string; untertitel?: string; bereich?: string; standardAus: boolean }
  >();
  for (const li of [...raster.children] as HTMLElement[]) {
    const kennung = li.dataset.shId;
    if (!kennung || li.dataset.shEigen) continue;
    const knopf = li.querySelector<HTMLElement>('.sh-kachel');
    standard.set(kennung, {
      wort: li.querySelector('.sh-wort')?.textContent?.trim() ?? '',
      satz: knopf?.dataset.satz,
      bild: bildNameVonHref(li.querySelector('.sh-bild image')?.getAttribute('href') ?? ''),
      stufe: li.dataset.shStufe !== undefined ? Number(li.dataset.shStufe) : undefined,
      art: (li.dataset.shArt as KachelArt | undefined) ?? 'aussage',
      href: knopf?.getAttribute('href') ?? undefined,
      untertitel: li.dataset.shUntertitel,
      bereich: li.dataset.shBereich,
      standardAus: li.hasAttribute('data-sh-standard-aus'),
    });
  }
  let kachelAenderungen = ladeStandardAenderungen();
  const rohOrdnung = ladeOrdnung(lies(STORAGE_KEYS.SPRECHHILFE_ORDNUNG));
  const erstMigration = migriereStartOrdnung(rohOrdnung, kachelAenderungen);
  if (erstMigration.geaendert) schreibe(STORAGE_KEYS.SPRECHHILFE_ORDNUNG, JSON.stringify(erstMigration.ordnung));
  if (erstMigration.kachelnGeaendert) schreibe(STORAGE_KEYS.SPRECHHILFE_KACHELN, JSON.stringify(kachelAenderungen));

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
    if (neu.r.length || neu.aus.length || (neu.ein?.length ?? 0) > 0) alles[START] = neu;
    else delete alles[START];
    if (merke(STORAGE_KEYS.SPRECHHILFE_ORDNUNG, alles)) raster.dataset.shGemerkt = JSON.stringify(alles[START] ?? null);
  };
  const aussagenAuswahl = (gespeichert?: string[]) => {
    const alle = kacheln();
    return initialeAussagen(gespeichert, lies(STORAGE_KEYS.SPRECHHILFE_ANSICHT) === 'liste',
      alle.filter((k) => !k.aus).map((k) => k.kennung),
      alle.filter((k) => k.li.dataset.shEigen || Object.hasOwn(kachelAenderungen, k.kennung)).map((k) => k.kennung));
  };
  const aendereAussagen = (aendere: (ids: string[]) => string[]) => {
    const ordnung = ladeOrdnung(lies(STORAGE_KEYS.SPRECHHILFE_ORDNUNG));
    const ids = aussagenAuswahl(ordnung[PHRASES]?.r);
    return merke(STORAGE_KEYS.SPRECHHILFE_ORDNUNG, {
      ...ordnung, [PHRASES]: { r: [...new Set(aendere(ids))], aus: [] },
    });
  };
  const kennungenImRaster = () => ([...raster.children] as HTMLElement[]).map((li) => li.dataset.shId!);
  const ersetzeKennung = (alt: string, neu: string) => {
    const e = eintrag();
    const um = (k: string) => (k === alt ? neu : k);
    aendereAussagen((ids) => ids.map(um));
    speichereEintrag({ r: e.r.map(um), aus: e.aus.map(um), ...(e.ein && { ein: e.ein.map(um) }) });
  };
  const stelleAus = (kennung: string, aus: boolean) => {
    const e = eintrag();
    const ohne = e.aus.filter((k) => k !== kennung);
    speichereEintrag({
      r: mischeOrdnung(kennungenImRaster(), e.r),
      aus: aus ? [...ohne, kennung] : ohne,
      ...(e.ein && { ein: e.ein }),
    });
  };

  const kacheln = () =>
    ([...raster.children] as HTMLElement[]).map((li) => {
      const kennung = li.dataset.shId!;
      const knopf = li.querySelector<HTMLElement>('.sh-kachel');
      const std = standard.get(kennung);
      return {
        li,
        kennung,
        art: (li.dataset.shArt as KachelArt | undefined) ?? 'aussage',
        wort: li.querySelector('.sh-wort, .sh-satztext, .sh-fototext')?.textContent?.trim() || t.foto,
        satz: fotos.find((foto) => fotoKennung(foto.id) === kennung)?.text ?? knopf?.dataset.satz ?? '',
        bild: li.querySelector('.sh-bild image')?.getAttribute('href') ?? li.querySelector('img')?.getAttribute('src') ?? '',
        stufe: std?.stufe,
        aus: li.hasAttribute('data-sh-ausgeblendet'),
        standardAus: li.hasAttribute('data-sh-standard-aus'),
        untertitel: std?.untertitel ?? '',
        href: std?.href,
      };
    });

  const zeile = (k: ReturnType<typeof kacheln>[number]): HTMLLIElement => {
    const { kennung, wort, satz, bild, stufe } = k;
    const li = document.createElement('li');
    li.className = 'sh-zeile';
    li.dataset.id = kennung;
    const rahmen = spanne('sh-zeile-bild', bild || stufe !== undefined ? '' : '„“');
    rahmen.setAttribute('aria-hidden', 'true');
    if (bild) rahmen.append(Object.assign(document.createElement('img'), { src: bild, alt: '', loading: 'lazy', draggable: false }));
    else if (stufe !== undefined) rahmen.append(erstelleSkalaSpan(stufe));
    const text = satz || wort;
    const knopf = Object.assign(document.createElement('button'), { type: 'button', className: 'sh-zeile-auf' });
    knopf.dataset.shZeile = '';
    knopf.setAttribute('aria-label', fuelle(t.bearbeitenLabel, { wort: text }));
    knopf.append(rahmen, spanne('sh-zeile-text', text));
    knopf.insertAdjacentHTML('beforeend', STIFT_SVG);
    li.append(knopf);
    return li;
  };

  const persoenlicheListe = el<HTMLUListElement>('[data-sh-persoenliche-aussagen]');
  const startListe = document.createElement('ul');
  startListe.className = 'sh-gruppe';
  startListe.setAttribute('role', 'list');
  liste.append(startListe);
  const sortierungen: ReturnType<typeof ziehbar>[] = [];
  const beendeSortierungen = () => sortierungen.splice(0).forEach((sortierung) => sortierung.destroy());
  signal.addEventListener('abort', beendeSortierungen, { once: true });

  const aktuelleAuswahl = () => aussagenAuswahl(ladeOrdnung(lies(STORAGE_KEYS.SPRECHHILFE_ORDNUNG))[PHRASES]?.r);

  const zeichneListe = () => {
    beendeSortierungen();
    modus.textContent = bearbeitet ? t.fertig : m.sortieren;
    modus.setAttribute('aria-pressed', String(bearbeitet));
    const alle = kacheln();
    const bestand = new Map(alle.map((k) => [k.kennung, k]));
    const gruppen = [
      { ul: persoenlicheListe, ids: aktuelleAuswahl().filter((id) => bestand.has(id)) },
      { ul: startListe, ids: alle.filter((k) => !k.aus).map((k) => k.kennung) },
    ];
    for (const { ul, ids } of gruppen) {
      ul.replaceChildren(...ids.map((id, pos) => {
        const kachel = bestand.get(id)!;
        const row = zeile(kachel);
        if (!bearbeitet) return row;
        row.classList.add('sh-sortierzeile');
        const griff = spanne('sh-sortiergriff', '⠿');
        griff.setAttribute('aria-hidden', 'true');
        const position = document.createElement('select');
        position.dataset.shPosition = '';
        position.setAttribute('aria-label', m.sortieren + ' · ' + (kachel.satz || kachel.wort));
        ids.forEach((_, index) => position.add(new Option(String(index + 1), String(index), false, index === pos)));
        row.append(griff, position);
        return row;
      }));
      if (bearbeitet && ids.length > 1) {
        sortierungen.push(ziehbar(ul, {
          handle: '.sh-sortiergriff',
          onEnd: (event) => {
            if (event.oldIndex === event.newIndex || !event.item.dataset.id) return;
            const reihenfolge = Array.from(ul.children, (row) => (row as HTMLElement).dataset.id!);
            const id = event.item.dataset.id;
            queueMicrotask(() => speichereSortierung(ul, reihenfolge, id));
          },
        }));
      }
    }
  };

  const zeichneWeitere = () => {
    const ziel = el('[data-sh-weitere-liste]');
    const suche = el<HTMLInputElement>('[data-sh-weitere-suche]').value.trim().toLowerCase();
    const kategorie = el<HTMLSelectElement>('[data-sh-weitere-kategorie]').value;
    const stufe = (k: ReturnType<typeof kacheln>[number]) => k.li.dataset.shEigen ? 0 : k.standardAus ? 1 : 2;
    const treffer = kacheln().sort((a, b) => stufe(a) - stufe(b) || Number(a.li.dataset.shNr) - Number(b.li.dataset.shNr))
      .filter(({ kennung, wort, satz }) =>
      (!kategorie || bibDaten.aussagen[kennung]?.includes(kategorie)) &&
      (!suche || wort.toLowerCase().includes(suche) || satz.toLowerCase().includes(suche)),
    );
    el('[data-sh-weitere-leer]').hidden = treffer.length > 0;
    const auswahl = new Set(aktuelleAuswahl());
    ziel.replaceChildren(...treffer.map((k) => {
      const row = zeile(k);
      row.classList.add('sh-weitere-zeile');
      const aktion = row.querySelector<HTMLButtonElement>('button')!;
      aktion.removeAttribute('data-sh-zeile');
      aktion.dataset.shHinzufuegen = '';
      aktion.lastElementChild?.remove();
      const gemerkt = auswahl.has(k.kennung);
      aktion.setAttribute('aria-disabled', String(gemerkt));
      aktion.setAttribute('aria-label', (gemerkt ? m.inSammlung : m.hinzufuegen) + ' · ' + (k.satz || k.wort));
      if (gemerkt) aktion.insertAdjacentHTML('beforeend', CHECK_SVG);
      else aktion.append(spanne('sh-zeile-stift', '+'));
      return row;
    }));
  };

  const ansicht = () => {
    const auswahl = location.hash === AUSWAHL;
    el('[data-sh-verwaltung-inhalt]').hidden = auswahl;
    weitere.hidden = !auswahl;
    const zurueckLink = root.querySelector<HTMLAnchorElement>('[data-sh-bearbeiten-knopf]');
    if (zurueckLink) {
      zurueckLink.dataset.shEinstellungen ??= zurueckLink.getAttribute('href') ?? '';
      zurueckLink.setAttribute('href', auswahl ? BEARBEITEN : zurueckLink.dataset.shEinstellungen);
    }
    const titel = root.querySelector('.sh-verwaltet-titel');
    if (titel) titel.textContent = auswahl ? m.hinzufuegen : el('[data-sh-meine-titel]').textContent;
    if (auswahl) zeichneWeitere();
    else zeichneListe();
  };

  const alles = () => {
    ordneKacheln(root);
    zeichneListe();
    if (!weitere.hidden) zeichneWeitere();
  };

  const ordneUm = (folge: string[], kennung: string) => {
    if (folge.join() === kennungenImRaster().join()) return;
    const e = eintrag();
    speichereEintrag({ r: mischeOrdnung(folge, e.r), aus: e.aus, ...(e.ein && { ein: e.ein }) });
    schliesseLeiste();
    alles();
    const wort = kacheln().find((k) => k.kennung === kennung)?.wort ?? '';
    const sichtbar = kacheln().filter((k) => !k.aus).map((k) => k.kennung);
    const msg = `${wort}: ${fuelle(t.stelle, { n: sichtbar.indexOf(kennung) + 1, max: sichtbar.length })}`;
    status.textContent = msg;
    trackUmami('sprechhilfe-startseite', { aktion: 'verschoben' });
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
    if (!weitere.hidden) zeichneWeitere();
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

  let standardBildFallback = '';

  const aktuellesBildVonForm = () => {
    const g = gewaehlt();
    if (g) return g;
    if (offen.art === 'fest' && !formular.querySelector<HTMLInputElement>('input[name="sh-bild"]:checked')) return standardBildFallback;
    return '';
  };

  const zeigeVorschau = () => {
    const ziel = el('[data-sh-blatt-vorschau]');
    const wort = bereinigeWort(wortFeld.value) || bereinigeSatz(satzFeld.value);
    const bild = aktuellesBildVonForm();
    const foto = neuesBild ?? (offen.art === 'foto' ? offen.foto.bild : null);
    if (vorschauUrl) URL.revokeObjectURL(vorschauUrl);
    vorschauUrl = foto ? URL.createObjectURL(foto) : '';
    const stufe = offen.art === 'fest' && !bild ? standard.get(offen.kennung)?.stufe : undefined;
    ziel.replaceChildren(
      ...(foto ? [Object.assign(document.createElement('img'), { src: vorschauUrl, alt: '' })] : bild ? [bildElement(kachelbild(bild))] : stufe !== undefined ? [erstelleSkalaSpan(stufe)] : []),
      spanne('sh-wort sh-wort-lang', wort),
    );
    const bildBox = box.querySelector<HTMLElement>('[data-sh-aktuelles-bild]');
    if (bildBox) {
      if (foto) {
        bildBox.replaceChildren(Object.assign(document.createElement('img'), { src: vorschauUrl, alt: '' }), spanne('', t.foto));
      } else if (bild) {
        const labelAlt = formular.querySelector<HTMLInputElement>(`input[name="sh-bild"][value="${CSS.escape(bild)}"]`)?.closest('label')?.querySelector('img')?.alt;
        bildBox.replaceChildren(bildElement(kachelbild(bild)), spanne('', labelAlt || m.aktuellesBild));
      } else if (stufe !== undefined) {
        bildBox.replaceChildren(erstelleSkalaSpan(stufe), spanne('', m.aktuellesBild));
      } else {
        bildBox.replaceChildren(spanne('', m.ohneBild));
      }
    }
  };

  const folgeSichtfeld = () => {
    const v = window.visualViewport;
    if (!v) return;
    blatt.style.setProperty('--sh-hoehe', `${v.height}px`);
    blatt.style.setProperty('--sh-oben', `${v.offsetTop}px`);
  };
  window.visualViewport?.addEventListener('resize', folgeSichtfeld, { signal });
  window.visualViewport?.addEventListener('scroll', folgeSichtfeld, { signal });

  const alleDialoge = [blatt];
  const richteBlattAus = (zielDialog: HTMLDialogElement = blatt) => {
    const alsApp = window.matchMedia?.('(display-mode: standalone)').matches === true;
    if (window.matchMedia?.(DESKTOP).matches !== true || alsApp || root.closest('.sh-arbeitsplatz')) {
      zielDialog.style.left = '';
      zielDialog.style.bottom = '';
      zielDialog.style.width = '';
      zielDialog.style.maxHeight = '';
      return;
    }
    const r = root.getBoundingClientRect();
    const rand = parseFloat(getComputedStyle(root).borderLeftWidth) || 0;
    zielDialog.style.left = `${r.left + rand}px`;
    zielDialog.style.bottom = `${Math.max(0, window.innerHeight - (r.bottom - rand))}px`;
    zielDialog.style.width = `${Math.max(0, r.width - 2 * rand)}px`;
    zielDialog.style.maxHeight = `${Math.max(0, (r.height - 2 * rand) * 0.92)}px`;
  };
  const oeffneDialog = (d: HTMLDialogElement) => {
    richteBlattAus(d);
    if (d.showModal) d.showModal();
    else d.setAttribute('open', '');
  };
  const schliesseDialog = (d: HTMLDialogElement) => {
    stoppe();
    if (d.close) d.close();
    else d.removeAttribute('open');
  };
  window.addEventListener('resize', () => alleDialoge.forEach((d) => d.open && richteBlattAus(d)), { signal });
  window.addEventListener('scroll', () => alleDialoge.forEach((d) => d.open && richteBlattAus(d)), { passive: true, signal });

  const homeFeld = formular.querySelector<HTMLInputElement>('input[name="auf-home"]');
  const zeigeHomeFelder = () => {
    el('[data-sh-kachelfelder]').hidden = !homeFeld?.checked;
  };
  const entwurf = () => JSON.stringify([satzFeld.value, wortFeld.value, aktuellesBildVonForm(), homeFeld?.checked]);
  let originalEntwurf = '';
  const oeffneBlatt = (was: Offen, vorgabe = '') => {
    if (homeFeld) homeFeld.checked = 'kennung' in was && kacheln().some((k) => k.kennung === was.kennung && !k.aus);
    offen = was;
    neuesBild = null;
    standardBildFallback = '';
    wahl.value = '';
    zeige(fehler, '');
    schliesseLeiste();
    el('[data-sh-blatt-titel]').textContent = was.art === 'neu' ? m.neu : m.editor;
    blatt.toggleAttribute('data-neu', was.art === 'neu');
    el('[data-sh-verwerfen-frage]').hidden = true;
    folgeSichtfeld();
    formular.hidden = false;
    const satzLabel = formular.querySelector<HTMLElement>('label[for="sh-neuer-satz"]');
    const bildPicker = box.querySelector<HTMLElement>('[data-sh-bild-picker]');
    const bildAendern = box.querySelector<HTMLElement>('[data-sh-bild-aendern]');
    const anhoeren = box.querySelector<HTMLElement>('[data-sh-anhoeren]');
    if (was.art === 'fest') {
      const orig = standard.get(was.kennung)!;
      const ov = kachelAenderungen[was.kennung];
      satzFeld.hidden = !was.hatSatz;
      if (satzLabel) satzLabel.hidden = !was.hatSatz;
      satzFeld.value = was.hatSatz ? (ov?.s ?? orig.satz ?? '') : '';
      wortFeld.value = ov?.w ?? orig.wort;
      const aktuellesBild = ov?.b !== undefined ? ov.b : orig.bild;
      standardBildFallback = aktuellesBild;
      formular.querySelectorAll<HTMLInputElement>('input[name="sh-bild"]').forEach((r) => (r.checked = r.value === aktuellesBild));
      el('[data-sh-bildwahl]').hidden = false;
      el('[data-sh-foto-neu]').hidden = true;
      if (bildPicker) bildPicker.hidden = true;
      bildAendern?.setAttribute('aria-expanded', 'false');
      if (bildAendern) bildAendern.hidden = false;
      if (anhoeren) anhoeren.hidden = !was.hatSatz;
      el('[data-sh-neu-senden-text]').textContent = t.speichern;
      el('[data-sh-kachel-loeschen]').hidden = !aktuelleAuswahl().includes(was.kennung);
      el('[data-sh-kachel-loeschen]').textContent = m.ausSammlung;
    } else {
      satzFeld.hidden = false;
      if (satzLabel) satzLabel.hidden = false;
      const extra = was.art === 'satz' ? bildVon(bilder, was.satz) : undefined;
      satzFeld.value = was.art === 'satz' ? was.satz : was.art === 'foto' ? was.foto.text : vorgabe;
      wortFeld.value = was.art === 'foto' ? (was.foto.wort ?? '') : (extra?.w ?? '');
      formular.querySelectorAll<HTMLInputElement>('input[name="sh-bild"]').forEach((r) => (r.checked = r.value === (extra?.b ?? '')));
      el('[data-sh-bildwahl]').hidden = was.art === 'foto';
      el('[data-sh-foto-neu]').hidden = !fotosGehen;
      if (bildPicker) bildPicker.hidden = true;
      bildAendern?.setAttribute('aria-expanded', 'false');
      if (bildAendern) bildAendern.hidden = false;
      if (anhoeren) anhoeren.hidden = false;
      el('[data-sh-foto-neu-text]').textContent = was.art === 'foto' ? t.fotoAnderes : t.fotoEigenes;
      el('[data-sh-neu-senden-text]').textContent = t.speichern;
      el('[data-sh-kachel-loeschen]').hidden = was.art === 'neu';
      el('[data-sh-kachel-loeschen]').textContent = m.loeschen;
    }
    zeigeHomeFelder();
    zeigeVorschau();
    originalEntwurf = entwurf();
    sortiereBilder(true);
    oeffneDialog(blatt);
    if (was.art === 'neu') satzFeld.focus();
  };
  const schliesseBlatt = () => schliesseDialog(blatt);

  /** Ein getippter neuer Satz geht nicht durch einen Fehltipp verloren. */
  const verlasseBlatt = () => {
    if (!neuesBild && entwurf() === originalEntwurf) return schliesseBlatt();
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

  const fokusZeile = (id: string) => {
    (persoenlicheListe.querySelector<HTMLElement>(`li[data-id="${CSS.escape(id)}"] [data-sh-zeile]`) ??
      zeileVon(id)?.querySelector<HTMLElement>('[data-sh-zeile]') ?? modus).focus();
  };

  const zeigeNeue = (kennung: string) => {
    status.textContent = t.kachelDaListe;
    const li = zeileVon(kennung);
    li?.classList.add('sh-neu-da');
    setTimeout(() => li?.classList.remove('sh-neu-da'), 2500);
    fokusZeile(kennung);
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
      stelleAus(satzKennung(satz), true);
      aendereAussagen((ids) => [...ids, satzKennung(satz)]);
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
    if (offen.art === 'neu') {
      stelleAus(fotoKennung(foto.id), true);
      aendereAussagen((ids) => [...ids, fotoKennung(foto.id)]);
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

  const speichereSortierung = (ul: HTMLUListElement, ids: string[], id: string) => {
    if (ul === persoenlicheListe) {
      aendereAussagen((alt) => mischeOrdnung(ids, alt));
      zeichneListe();
      const kachel = kacheln().find((k) => k.kennung === id);
      status.textContent = (kachel?.satz || kachel?.wort || '') + ': ' + fuelle(t.stelle, { n: ids.indexOf(id) + 1, max: ids.length });
    } else {
      ordneUm([...ids, ...kacheln().filter((k) => k.aus).map((k) => k.kennung)], id);
    }
    ul.querySelector<HTMLSelectElement>(`li[data-id="${CSS.escape(id)}"] select`)?.focus();
  };
  box.addEventListener('change', (event) => {
    const ziel = event.target;
    if (!(ziel instanceof HTMLSelectElement) || ziel.dataset.shPosition === undefined) return;
    const row = ziel.closest<HTMLLIElement>('li');
    const ul = row?.parentElement;
    if (!row?.dataset.id || !(ul instanceof HTMLUListElement)) return;
    const ids = Array.from(ul.children, (item) => (item as HTMLElement).dataset.id!);
    const pos = ids.indexOf(row.dataset.id);
    const neu = Number(ziel.value);
    if (pos < 0 || !Number.isInteger(neu) || neu < 0 || neu >= ids.length || pos === neu) return;
    ids.splice(pos, 1);
    ids.splice(neu, 0, row.dataset.id);
    speichereSortierung(ul, ids, row.dataset.id);
  }, { signal });

  box.addEventListener(
    'click',
    (e) => {
      const ziel = e.target as HTMLElement;
      const treffer = (s: string) => ziel.closest<HTMLElement>(s);
      const kennung = treffer('li[data-id]')?.dataset.id;
      if (treffer('[data-sh-edit]')) {
        bearbeitet = !bearbeitet;
        zeichneListe();
        return;
      }
      if (kennung && treffer('[data-sh-zeile]')) {
        const k = kacheln().find((x) => x.kennung === kennung)!;
        const satz = k.li.dataset.shEigen === 'satz' ? saetze.find((s) => satzKennung(s) === kennung) : undefined;
        const foto = k.li.dataset.shEigen === 'foto' ? fotos.find((f) => fotoKennung(f.id) === kennung) : undefined;
        return oeffneBlatt(
          satz
            ? { art: 'satz', kennung, satz }
            : foto
              ? { art: 'foto', kennung, foto }
              : { art: 'fest', kennung, hatSatz: standard.get(kennung)?.satz !== undefined },
        );
      }
      if (treffer('[data-sh-kachel-neu]')) {
        return oeffneBlatt({ art: 'neu' });
      }
      if (treffer('[data-sh-bild-aendern]')) {
        const picker = box.querySelector<HTMLElement>('[data-sh-bild-picker]');
        if (picker) {
          picker.hidden = !picker.hidden;
          treffer('[data-sh-bild-aendern]')?.setAttribute('aria-expanded', String(!picker.hidden));
        }
        return;
      }
      if (treffer('[data-sh-anhoeren]')) {
        const text = bereinigeSatz(satzFeld.value) || bereinigeWort(wortFeld.value);
        if (text) sprich(text);
        return;
      }
      if (kennung && treffer('[data-sh-hinzufuegen]')) {
        if (aktuelleAuswahl().includes(kennung)) return;
        aendereAussagen((ids) => [...ids, kennung]);
        alles();
        weitere.querySelector<HTMLElement>(`li[data-id="${CSS.escape(kennung)}"] [data-sh-hinzufuegen]`)?.focus();
        return;
      }
      if (treffer('[data-sh-blatt-zu]')) return verlasseBlatt();
      if (treffer('[data-sh-verwerfen]')) return schliesseBlatt();
      if (treffer('[data-sh-weiter]')) {
        el('[data-sh-verwerfen-frage]').hidden = true;
        return satzFeld.focus();
      }
      if (treffer('[data-sh-foto-neu]')) return wahl.click();
      if (treffer('[data-sh-kachel-loeschen]')) {
        if (offen.art === 'fest') {
          const id = offen.kennung;
          if (!aendereAussagen((ids) => ids.filter((kennung) => kennung !== id))) return;
          schliesseBlatt();
          zeichneListe();
          modus.focus();
          return;
        }
        if ((offen.art === 'satz' || offen.art === 'foto') && !window.confirm((treffer('[data-sh-kachel-loeschen]')?.textContent ?? '').trim() + '?')) return;
        return void loesche();
      }
      if (treffer('[data-sh-rueck-knopf]')) return void nimmZurueck();
      if (treffer('[data-sh-rueck-zu]')) return schliesseLeiste();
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

  el('[data-sh-weitere-kategorie]').addEventListener('change', zeichneWeitere, { signal });
  el('[data-sh-weitere-suche]').addEventListener('input', zeichneWeitere, { signal });

  formular.addEventListener(
    'input',
    (e) => {
      zeige(fehler, '');
      const feldName = (e.target as HTMLInputElement).name;
      if (feldName === 'auf-home') zeigeHomeFelder();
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
          ? speichereStandard(satz, wort, aktuellesBildVonForm())
          : neuesBild || offen.art === 'foto'
            ? await speichereAlsFoto(satz, wort)
            : speichereSatz(satz, wort, aktuellesBildVonForm());
      speichert = false;
      zeige(fehler, meldung);
      if (meldung) {
        haptik('warnung');
        return;
      }
      haptik('erfolg');
      if (homeFeld && zuletztGespeichert) {
        const id = zuletztGespeichert;
        const vorher = eintrag();
        const sichtbar = kacheln().some((k) => k.kennung === id && !k.aus);
        if (homeFeld.checked && !sichtbar) {
          speichereEintrag({ r: [...kennungenImRaster().filter((k) => k !== id), id],
            aus: vorher.aus.filter((k) => k !== id), ein: [...new Set([...(vorher.ein ?? []), id])] });
        } else if (!homeFeld.checked && sichtbar) {
          stelleAus(id, true);
          zeigeLeiste(m.entfernt, { art: 'start', eintrag: vorher });
        }
      }
      const neu = offen.art === 'neu';
      schliesseBlatt();
      alles();
      if (neu) zeigeNeue(zuletztGespeichert);
      else if (weitere.hidden) fokusZeile(zuletztGespeichert);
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
    urls.forEach((u) => URL.revokeObjectURL(u));
    if (vorschauUrl) URL.revokeObjectURL(vorschauUrl);
  });

  verwaltung(root, signal);
  root.addEventListener('click', (event) => {
    const link = (event.target as Element).closest<HTMLAnchorElement>('a');
    if (!link || (link.getAttribute('href') !== AUSWAHL &&
      !(location.hash === AUSWAHL && link.matches('[data-sh-bearbeiten-knopf]')))) return;
    event.preventDefault();
    location.hash = link.hash;
  }, { capture: true, signal });
  ansicht();
  window.addEventListener('hashchange', () => {
    schliesseLeiste();
    ansicht();
    if (verwaltet()) (weitere.hidden ? el('[data-sh-meine-titel]') : el('[data-sh-weitere-titel]')).focus();
  }, { signal });
  zeichneSaetze();
  void ladeFotos();
}
