import type Sortable from 'sortablejs';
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
import { macheBlattSchliessbar } from './sprechhilfe-blatt';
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
const CHEVRON_SVG =
  '<svg class="sh-zeile-chevron" width="18" height="18" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="m184.49 136.49-80 80a12 12 0 0 1-17-17L159 128 87.51 56.49a12 12 0 1 1 17-17l80 80a12 12 0 0 1 0 17Z"/></svg>';
const CHECK_SVG =
  '<svg class="sh-zeile-chevron" width="20" height="20" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="m229.66 77.66-128 128a8 8 0 0 1-11.32 0l-56-56a8 8 0 0 1 11.32-11.32L96 188.69 218.34 66.34a8 8 0 0 1 11.32 11.32Z"/></svg>';
const UP_SVG =
  '<svg width="20" height="20" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="m208.49 120.49a12 12 0 0 1-17 0L140 69v147a12 12 0 0 1-24 0V69l-51.51 51.49a12 12 0 0 1-17-17l72-72a12 12 0 0 1 17 0l72 72a12 12 0 0 1 0 17Z"/></svg>';
const DOWN_SVG =
  '<svg width="20" height="20" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="m208.49 152.49-72 72a12 12 0 0 1-17 0l-72-72a12 12 0 0 1 17-17L116 187V40a12 12 0 0 1 24 0v147l51.51-51.51a12 12 0 0 1 17 17Z"/></svg>';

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
  window.addEventListener('popstate', () => zeigeAn(location.hash === BEARBEITEN), { signal });
  window.addEventListener('hashchange', () => zeigeAn(location.hash === BEARBEITEN), { signal });
  zeigeAn(location.hash === BEARBEITEN);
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
 * „Meine Startseite“: eine Liste aller Kacheln zum Ordnen und Ausblenden, ein Blatt zum Anlegen und Ändern
 * (Marc, 08.12.2026). Die Liste entsteht aus dem Raster auf Start, damit beide nie auseinanderlaufen.
 */
export function startseite(root: HTMLElement, signal: AbortSignal, zeigeGross: (satz: string, von: HTMLElement, bild?: string) => void): void {
  const box = root.querySelector<HTMLElement>('[data-sh-meine]');
  const raster = root.querySelector<HTMLElement>('[data-sh-start] [data-sh-kacheln]');
  const blatt = root.querySelector<HTMLDialogElement>('dialog[data-sh-blatt]');
  const weitereBlatt = root.querySelector<HTMLDialogElement>('dialog[data-sh-weitere-blatt]');
  const reihenfolgeBlatt = root.querySelector<HTMLDialogElement>('dialog[data-sh-reihenfolge-blatt]');
  if (!box || !raster || !blatt) return;
  const { t } = seitenTexte();
  const m = JSON.parse(box.dataset.shMeineTexte ?? '{}') as Record<string, string>;
  const bibRoh = root.querySelector('#sh-bibliothek')?.textContent;
  const bibDaten: BibliothekDaten = bibRoh ? (JSON.parse(bibRoh) as BibliothekDaten) : { kategorien: [], aussagen: {} };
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
  const ausgewaehlteWeitere = new Set<string>();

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
  const kennungenImRaster = () => ([...raster.children] as HTMLElement[]).map((li) => li.dataset.shId!);
  const ersetzeKennung = (alt: string, neu: string) => {
    const e = eintrag();
    const um = (k: string) => (k === alt ? neu : k);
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
        satz: knopf?.dataset.satz ?? '',
        bild: li.querySelector('.sh-bild image')?.getAttribute('href') ?? li.querySelector('img')?.getAttribute('src') ?? '',
        stufe: std?.stufe,
        aus: li.hasAttribute('data-sh-ausgeblendet'),
        standardAus: li.hasAttribute('data-sh-standard-aus'),
        untertitel: std?.untertitel ?? '',
        href: std?.href,
      };
    });

  const zeile = (k: ReturnType<typeof kacheln>[number]): HTMLLIElement => {
    const { kennung, art, wort, satz, bild, stufe, aus, untertitel } = k;
    const li = document.createElement('li');
    li.className = aus ? 'sh-zeile sh-zeile-aus' : 'sh-zeile';
    li.dataset.id = kennung;
    const knopf = (klasse: string, haken: string) => {
      const btn = Object.assign(document.createElement('button'), { type: 'button', className: klasse });
      btn.setAttribute(haken, '');
      return btn;
    };
    const rahmen = spanne('sh-zeile-bild', bild || stufe !== undefined ? '' : '„“');
    rahmen.setAttribute('aria-hidden', 'true');
    if (bild) rahmen.append(Object.assign(document.createElement('img'), { src: bild, alt: '', loading: 'lazy', draggable: false }));
    else if (stufe !== undefined) rahmen.append(erstelleSkalaSpan(stufe));
    const text = spanne('sh-zeile-text', '');
    text.append(spanne('sh-zeile-wort', wort));
    const sub = aus ? t.zeileAus : art === 'aussage' ? (satz && satz !== wort ? satz : '') : untertitel;
    if (sub) text.append(spanne('sh-zeile-zustand', sub));

    const hatEditor = true;
    const linksTeil = Object.assign(document.createElement('button'), { type: 'button', className: 'sh-zeile-auf' });
    linksTeil.setAttribute('data-sh-zeile', '');
    linksTeil.setAttribute('aria-label', fuelle(t.bearbeitenLabel, { wort }));
    linksTeil.append(rahmen, text);
    if (hatEditor) linksTeil.insertAdjacentHTML('beforeend', CHEVRON_SVG);

    const schalter = knopf('sh-schalter', 'data-sh-schalter');
    schalter.setAttribute('role', 'switch');
    schalter.setAttribute('aria-checked', String(!aus));
    schalter.setAttribute('aria-label', fuelle(t.aufStartLabel, { wort }));

    li.append(linksTeil, schalter);
    return li;
  };

  /** Persönliche Kommunikationsaussagen in ihrer aktuellen Reihenfolge. */
  const zeichneListe = () => {
    const einSet = new Set(eintrag().ein ?? []);
    const alle = kacheln();
    const sichtbarOderAktiv = alle.filter((k) => !k.standardAus || einSet.has(k.kennung) || !k.aus);

    const frag = document.createDocumentFragment();
    if (sichtbarOderAktiv.length > 0) {
      const h3 = document.createElement('h3');
      h3.className = 'sh-seitenmarke';
      h3.textContent = m.abschnittAussagen ?? 'Communication phrases';
      const ul = document.createElement('ul');
      ul.className = 'sh-gruppe';
      ul.setAttribute('role', 'list');
      ul.append(...sichtbarOderAktiv.map(zeile));
      frag.append(h3, ul);
    }
    liste.replaceChildren(frag);

    const ausgeblendet = sichtbarOderAktiv.filter((k) => k.aus).length;
    const zahl = el('[data-sh-aus-zahl]');
    zahl.hidden = ausgeblendet === 0;
    zahl.textContent = fuelle(t.ausgeblendetZahl, { n: ausgeblendet });
  };

  let ziehen: Sortable[] = [];
  const zerstoereZiehen = () => {
    ziehen.forEach((z) => z.destroy());
    ziehen = [];
  };
  const aktiviereZiehen = () => {
    zerstoereZiehen();
    if (!reihenfolgeBlatt?.open) return;
    const ziel = reihenfolgeBlatt.querySelector<HTMLElement>('[data-sh-reihenfolge-liste]');
    if (!ziel) return;
    void import('./ziehen').then(({ ziehbar }) => {
      if (signal.aborted || !reihenfolgeBlatt.open) return;
      zerstoereZiehen();
      ziehen = [...ziel.querySelectorAll<HTMLElement>('ul')].map((ul) =>
        ziehbar(ul, {
          group: 'sh-ordnung',
          draggable: 'li',
          handle: '.sh-griff',
          delay: 80,
          delayOnTouchOnly: false,
          touchStartThreshold: 6,
          chosenClass: 'sh-gewaehlt',
          ghostClass: 'sh-platz',
          fallbackClass: 'sh-schwebt',
          fallbackOnBody: false,
          onStart: () => haptik('mittel'),
          onEnd: (e) => {
            const sichtbarNeu = [...ziel.querySelectorAll<HTMLElement>('li:not(.sh-schwebt)')].map((li) => li.dataset.id!);
            const kennung = (e.item as HTMLElement).dataset.id!;
            const gesamt = mischeOrdnung(sichtbarNeu, kennungenImRaster());
            queueMicrotask(() => ordneUm(gesamt, kennung));
          },
        }),
      );
    });
  };

  const zeichneReihenfolge = () => {
    if (!reihenfolgeBlatt) return;
    zerstoereZiehen();
    const ziel = reihenfolgeBlatt.querySelector<HTMLElement>('[data-sh-reihenfolge-liste]')!;
    const sichtbar = kacheln().filter((k) => !k.aus);
    const frag = document.createDocumentFragment();
    for (let i = 0; i < sichtbar.length; i += 6) {
      const seiteIdx = Math.floor(i / 6) + 1;
      const h3 = document.createElement('h3');
      h3.className = 'sh-seitenmarke';
      h3.textContent = fuelle(t.seite, { n: seiteIdx });
      const ul = document.createElement('ul');
      ul.className = 'sh-gruppe';
      ul.setAttribute('role', 'list');
      sichtbar.slice(i, i + 6).forEach((k, offset) => {
        const pos = i + offset;
        const row = document.createElement('li');
        row.className = 'sh-reihenfolge-zeile';
        row.dataset.id = k.kennung;
        const griff = Object.assign(document.createElement('button'), { type: 'button', className: 'sh-griff' });
        griff.setAttribute('data-sh-griff', '');
        griff.setAttribute('aria-label', fuelle(t.verschiebenLabel, { wort: k.wort }));
        const striche = spanne('sh-griff-striche', '≡');
        striche.setAttribute('aria-hidden', 'true');
        griff.append(striche);
        const bildEl = spanne('sh-zeile-bild', k.bild || k.stufe !== undefined ? '' : '„“');
        bildEl.setAttribute('aria-hidden', 'true');
        if (k.bild) bildEl.append(Object.assign(document.createElement('img'), { src: k.bild, alt: '', loading: 'lazy', draggable: false }));
        else if (k.stufe !== undefined) bildEl.append(erstelleSkalaSpan(k.stufe));
        const pfa = spanne('sh-reihenfolge-pfa', '');
        const hoch = Object.assign(document.createElement('button'), { type: 'button', innerHTML: UP_SVG, disabled: pos === 0 });
        hoch.dataset.shOrdnungSchritt = '-1';
        hoch.setAttribute('aria-label', fuelle(t.nachObenLabel, { wort: k.wort }));
        const runter = Object.assign(document.createElement('button'), { type: 'button', innerHTML: DOWN_SVG, disabled: pos === sichtbar.length - 1 });
        runter.dataset.shOrdnungSchritt = '1';
        runter.setAttribute('aria-label', fuelle(t.nachUntenLabel, { wort: k.wort }));
        pfa.append(hoch, runter);
        row.append(griff, bildEl, spanne('sh-zeile-wort', k.wort), pfa);
        ul.append(row);
      });
      frag.append(h3, ul);
    }
    ziel.replaceChildren(frag);
    aktiviereZiehen();
  };

  const aktualisiereWeitereKnopf = () => {
    const btn = weitereBlatt?.querySelector<HTMLButtonElement>('[data-sh-weitere-uebernehmen]');
    if (!btn) return;
    const n = ausgewaehlteWeitere.size;
    btn.disabled = n === 0;
    btn.textContent = n === 1 ? (m.hinzufuegenEine ?? 'Add 1 phrase') : fuelle(m.hinzufuegenAnzahl ?? 'Add {n} phrases', { n });
  };

  const zeichneWeitere = () => {
    if (!weitereBlatt) return;
    const ziel = weitereBlatt.querySelector<HTMLElement>('[data-sh-weitere-liste]')!;
    const sucheEl = weitereBlatt.querySelector<HTMLInputElement>('[data-sh-weitere-suche]');
    const katEl = weitereBlatt.querySelector<HTMLSelectElement>('[data-sh-weitere-kategorie]');
    const leerEl = weitereBlatt.querySelector<HTMLElement>('[data-sh-weitere-leer]');
    const suche = (sucheEl?.value ?? '').trim().toLowerCase();
    const gewaehlteKat = katEl?.value ?? '';

    const alleFesten = kacheln().filter((k) => standard.has(k.kennung));
    const passt = (k: (typeof alleFesten)[number]) => {
      const kats = bibDaten.aussagen[k.kennung] ?? [];
      if (gewaehlteKat && !kats.includes(gewaehlteKat)) return false;
      if (!suche) return true;
      return k.wort.toLowerCase().includes(suche) || k.satz.toLowerCase().includes(suche);
    };
    const gefiltert = alleFesten.filter(passt);
    const verfuegbar = gefiltert.filter((k) => k.aus);
    const schonDa = gefiltert.filter((k) => !k.aus);

    const frag = document.createDocumentFragment();
    const baueWahlZeile = (k: (typeof alleFesten)[number]) => {
      const label = document.createElement('label');
      label.className = 'sh-weitere-zeile';
      const cb = Object.assign(document.createElement('input'), {
        type: 'checkbox',
        value: k.kennung,
        checked: ausgewaehlteWeitere.has(k.kennung),
      });
      label.append(cb);
      if (k.bild) label.append(Object.assign(document.createElement('img'), { src: k.bild, alt: '', loading: 'lazy' }));
      else if (k.stufe !== undefined) label.append(erstelleSkalaSpan(k.stufe));
      const txt = spanne('sh-weitere-zeile-text', '');
      txt.append(spanne('sh-weitere-zeile-wort', k.wort));
      if (k.satz && k.satz !== k.wort) txt.append(spanne('sh-weitere-zeile-satz', k.satz));
      label.append(txt);
      return label;
    };

    if (verfuegbar.length > 0) {
      if (!gewaehlteKat && !suche && bibDaten.kategorien.length > 0) {
        const gezeigt = new Set<string>();
        for (const kat of bibDaten.kategorien) {
          const eintraege = verfuegbar.filter((k) => !gezeigt.has(k.kennung) && (bibDaten.aussagen[k.kennung] ?? []).includes(kat.id));
          if (eintraege.length === 0) continue;
          const h3 = document.createElement('h3');
          h3.className = 'sh-seitenmarke';
          h3.textContent = kat.titel;
          frag.append(h3);
          for (const k of eintraege) {
            gezeigt.add(k.kennung);
            frag.append(baueWahlZeile(k));
          }
        }
        for (const k of verfuegbar) {
          if (!gezeigt.has(k.kennung)) frag.append(baueWahlZeile(k));
        }
      } else {
        for (const k of verfuegbar) frag.append(baueWahlZeile(k));
      }
    }

    if (schonDa.length > 0) {
      const h3 = document.createElement('h3');
      h3.className = 'sh-seitenmarke';
      h3.textContent = m.bereitsAufStart ?? 'Already on home';
      frag.append(h3);
      const ul = document.createElement('ul');
      ul.className = 'sh-gruppe';
      ul.setAttribute('role', 'list');
      for (const k of schonDa) {
        const li = document.createElement('li');
        li.className = 'sh-weitere-da';
        if (k.bild) li.append(Object.assign(document.createElement('img'), { src: k.bild, alt: '', loading: 'lazy' }));
        else if (k.stufe !== undefined) li.append(erstelleSkalaSpan(k.stufe));
        const txt = spanne('sh-weitere-da-text', '');
        txt.append(spanne('sh-weitere-da-wort', k.wort), spanne('sh-weitere-da-sub', m.bereitsHinzu ?? 'Already added'));
        li.append(txt);
        li.insertAdjacentHTML('beforeend', CHECK_SVG);
        ul.append(li);
      }
      frag.append(ul);
    }

    if (leerEl) leerEl.hidden = gefiltert.length > 0;
    ziel.replaceChildren(frag);
    aktualisiereWeitereKnopf();
  };

  const alles = () => {
    ordneKacheln(root);
    zeichneListe();
    if (reihenfolgeBlatt?.open) zeichneReihenfolge();
  };

  const ordneUm = (folge: string[], kennung: string) => {
    if (folge.join() === kennungenImRaster().join()) return;
    const e = eintrag();
    speichereEintrag({ r: mischeOrdnung(folge, e.r), aus: e.aus, ...(e.ein && { ein: e.ein }) });
    schliesseLeiste();
    alles();
    const wort = kacheln().find((k) => k.kennung === kennung)?.wort ?? '';
    const msg = `${wort}: ${fuelle(t.stelle, { n: folge.indexOf(kennung) + 1, max: folge.length })}`;
    status.textContent = msg;
    const rStatus = reihenfolgeBlatt?.querySelector<HTMLElement>('[data-sh-reihenfolge-status]');
    if (rStatus) rStatus.textContent = msg;
    trackUmami('sprechhilfe-startseite', { aktion: 'verschoben' });
  };
  const zeileVon = (kennung: string) => liste.querySelector<HTMLElement>(`li[data-id="${CSS.escape(kennung)}"]`);

  let leisteTimer: ReturnType<typeof setTimeout> | undefined;
  const zeigeLeiste = (text: string, was: Zurueck | null) => {
    clearTimeout(leisteTimer);
    zurueck = was;
    el('[data-sh-rueck-text]').textContent = text;
    el('[data-sh-rueck-knopf]').hidden = !was;
    leiste.hidden = false;
    leisteTimer = setTimeout(() => schliesseLeiste(), 6000);
  };
  function schliesseLeiste() {
    clearTimeout(leisteTimer);
    leisteTimer = undefined;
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
        bildBox.replaceChildren(bildElement(kachelbild(bild)), spanne('', labelAlt || (m.aktuellesBild ?? 'Original picture')));
      } else if (stufe !== undefined) {
        bildBox.replaceChildren(erstelleSkalaSpan(stufe), spanne('', m.aktuellesBild ?? 'Original picture'));
      } else {
        bildBox.replaceChildren(spanne('', m.ohneBild ?? 'No picture'));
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

  const alleDialoge = [blatt, weitereBlatt, reihenfolgeBlatt].filter((d): d is HTMLDialogElement => Boolean(d));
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
    if (d === reihenfolgeBlatt) zerstoereZiehen();
    if (d.close) d.close();
    else d.removeAttribute('open');
  };
  window.addEventListener('resize', () => alleDialoge.forEach((d) => d.open && richteBlattAus(d)), { signal });
  window.addEventListener('scroll', () => alleDialoge.forEach((d) => d.open && richteBlattAus(d)), { passive: true, signal });

  const oeffneBlatt = (was: Offen, vorgabe = '') => {
    offen = was;
    neuesBild = null;
    standardBildFallback = '';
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
      if (bildAendern) bildAendern.hidden = false;
      if (anhoeren) anhoeren.hidden = !was.hatSatz;
      el('[data-sh-neu-senden-text]').textContent = t.speichern;
      el('[data-sh-kachel-loeschen]').hidden = true;
    } else {
      satzFeld.hidden = false;
      if (satzLabel) satzLabel.hidden = false;
      const extra = was.art === 'satz' ? bildVon(bilder, was.satz) : undefined;
      satzFeld.value = was.art === 'satz' ? was.satz : was.art === 'foto' ? was.foto.text : vorgabe;
      wortFeld.value = was.art === 'foto' ? (was.foto.wort ?? '') : (extra?.w ?? '');
      formular.querySelectorAll<HTMLInputElement>('input[name="sh-bild"]').forEach((r) => (r.checked = r.value === (extra?.b ?? '')));
      el('[data-sh-bildwahl]').hidden = was.art === 'foto';
      el('[data-sh-foto-neu]').hidden = !fotosGehen;
      if (bildPicker) bildPicker.hidden = was.art !== 'neu';
      if (bildAendern) bildAendern.hidden = was.art === 'neu';
      if (anhoeren) anhoeren.hidden = false;
      el('[data-sh-foto-neu-text]').textContent = was.art === 'foto' ? t.fotoAnderes : t.fotoEigenes;
      el('[data-sh-neu-senden-text]').textContent = was.art === 'neu' ? t.aufStart : t.speichern;
      el('[data-sh-kachel-loeschen]').hidden = was.art === 'neu';
    }
    zeigeVorschau();
    sortiereBilder(true);
    oeffneDialog(blatt);
    if (was.art === 'neu') satzFeld.focus();
  };
  const schliesseBlatt = () => schliesseDialog(blatt);

  /** Ein getippter neuer Satz geht nicht durch einen Fehltipp verloren. */
  const verlasseBlatt = () => {
    const getippt = satzFeld.value.trim();
    if (offen.art !== 'neu' || !getippt) return schliesseBlatt();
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
  if (weitereBlatt) macheBlattSchliessbar(weitereBlatt, () => schliesseDialog(weitereBlatt), signal);
  if (reihenfolgeBlatt) macheBlattSchliessbar(reihenfolgeBlatt, () => schliesseDialog(reihenfolgeBlatt), signal);

  const zeigeNeue = (kennung: string) => {
    status.textContent = t.kachelDaListe;
    const li = zeileVon(kennung);
    li?.classList.add('sh-neu-da');
    setTimeout(() => li?.classList.remove('sh-neu-da'), 2500);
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
      if (treffer('[data-sh-weitere-knopf]') && weitereBlatt) {
        ausgewaehlteWeitere.clear();
        const sucheEl = weitereBlatt.querySelector<HTMLInputElement>('[data-sh-weitere-suche]');
        const katEl = weitereBlatt.querySelector<HTMLSelectElement>('[data-sh-weitere-kategorie]');
        if (sucheEl) sucheEl.value = '';
        if (katEl) katEl.value = '';
        zeichneWeitere();
        return oeffneDialog(weitereBlatt);
      }
      if (treffer('[data-sh-reihenfolge-knopf]') && reihenfolgeBlatt) {
        oeffneDialog(reihenfolgeBlatt);
        zeichneReihenfolge();
        return;
      }
      if (treffer('[data-sh-bild-aendern]')) {
        const picker = box.querySelector<HTMLElement>('[data-sh-bild-picker]');
        if (picker) picker.hidden = !picker.hidden;
        return;
      }
      if (treffer('[data-sh-anhoeren]')) {
        const text = bereinigeSatz(satzFeld.value) || bereinigeWort(wortFeld.value);
        if (text) sprich(text);
        return;
      }
      if (treffer('[data-sh-weitere-zu]') && weitereBlatt) return schliesseDialog(weitereBlatt);
      if (treffer('[data-sh-weitere-uebernehmen]') && weitereBlatt) {
        const gewaehlte = [...ausgewaehlteWeitere];
        if (gewaehlte.length === 0) return;
        const e = eintrag();
        const basisFolge = mischeOrdnung(kennungenImRaster(), e.r);
        // Neu ausgewählte Aussagen immer am Ende der sichtbaren Kacheln ergänzen, ohne bestehende Plätze zu verschieben.
        const sichtbarVorher = basisFolge.filter((k) => !gewaehlte.includes(k) && !e.aus.includes(k) && (!standard.get(k)?.standardAus || (e.ein ?? []).includes(k)));
        const restVorher = basisFolge.filter((k) => !gewaehlte.includes(k) && !sichtbarVorher.includes(k));
        const r = [...sichtbarVorher, ...gewaehlte, ...restVorher];
        const aus = e.aus.filter((k) => !gewaehlte.includes(k));
        const ein = [...new Set([...(e.ein ?? []), ...gewaehlte])];
        speichereEintrag({ r, aus, ein });
        ausgewaehlteWeitere.clear();
        alles();
        schliesseDialog(weitereBlatt);
        return;
      }
      if (treffer('[data-sh-reihenfolge-zu], [data-sh-reihenfolge-fertig]') && reihenfolgeBlatt) return schliesseDialog(reihenfolgeBlatt);
      const ordnungSchritt = treffer('[data-sh-ordnung-schritt]') as HTMLButtonElement | null;
      if (kennung && ordnungSchritt) {
        const schritt = Number(ordnungSchritt.dataset.shOrdnungSchritt) as -1 | 1;
        const sichtbar = kacheln().filter((k) => !k.aus).map((k) => k.kennung);
        const pos = sichtbar.indexOf(kennung);
        const zielPos = pos + schritt;
        if (pos < 0 || zielPos < 0 || zielPos >= sichtbar.length) return;
        const nachbar = sichtbar[zielPos];
        const gesamt = kennungenImRaster();
        const a = gesamt.indexOf(kennung);
        const b = gesamt.indexOf(nachbar);
        [gesamt[a], gesamt[b]] = [gesamt[b], gesamt[a]];
        haptik('leicht');
        ordneUm(gesamt, kennung);
        const neuZeile = reihenfolgeBlatt?.querySelector<HTMLElement>(`li[data-id="${CSS.escape(kennung)}"]`);
        const fokusKnopf = neuZeile?.querySelector<HTMLButtonElement>(`[data-sh-ordnung-schritt="${schritt}"]`);
        if (fokusKnopf && !fokusKnopf.disabled) fokusKnopf.focus();
        else neuZeile?.querySelector<HTMLButtonElement>(`[data-sh-ordnung-schritt="${-schritt}"]`)?.focus();
        return;
      }
      if (treffer('[data-sh-blatt-zu]')) return verlasseBlatt();
      if (treffer('[data-sh-verwerfen]')) return schliesseBlatt();
      if (treffer('[data-sh-weiter]')) {
        el('[data-sh-verwerfen-frage]').hidden = true;
        return satzFeld.focus();
      }
      if (treffer('[data-sh-foto-neu]')) return wahl.click();
      if (treffer('[data-sh-kachel-loeschen]')) return void loesche();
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

  reihenfolgeBlatt?.addEventListener(
    'keydown',
    (e) => {
      if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
      const kennung = (e.target as HTMLElement).closest('[data-sh-griff]')?.closest('li')?.dataset.id;
      if (!kennung) return;
      e.preventDefault();
      const schritt = e.key === 'ArrowUp' ? -1 : 1;
      reihenfolgeBlatt.querySelector<HTMLButtonElement>(`li[data-id="${CSS.escape(kennung)}"] [data-sh-ordnung-schritt="${schritt}"]`)?.click();
      reihenfolgeBlatt.querySelector<HTMLElement>(`li[data-id="${CSS.escape(kennung)}"] [data-sh-griff]`)?.focus();
    },
    { signal },
  );

  weitereBlatt?.addEventListener(
    'change',
    (ev) => {
      const target = ev.target as HTMLElement;
      if (target.matches('input[type="checkbox"]')) {
        const cb = target as HTMLInputElement;
        if (cb.checked) ausgewaehlteWeitere.add(cb.value);
        else ausgewaehlteWeitere.delete(cb.value);
        aktualisiereWeitereKnopf();
        return;
      }
      if (target.matches('[data-sh-weitere-kategorie]')) {
        zeichneWeitere();
      }
    },
    { signal },
  );
  weitereBlatt?.addEventListener(
    'input',
    (ev) => {
      if ((ev.target as HTMLElement).matches('[data-sh-weitere-suche]')) zeichneWeitere();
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
      const neu = offen.art === 'neu';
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
    clearTimeout(leisteTimer);
    zerstoereZiehen();
    urls.forEach((u) => URL.revokeObjectURL(u));
    if (vorschauUrl) URL.revokeObjectURL(vorschauUrl);
  });

  verwaltung(root, signal);
  if (!box.hidden) zeichneListe();
  window.addEventListener('popstate', () => !box.hidden && zeichneListe(), { signal });
  window.addEventListener('hashchange', () => !box.hidden && zeichneListe(), { signal });
  zeichneSaetze();
  void ladeFotos();
}
