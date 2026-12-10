import { EIGENE_MAX_ANZAHL } from '../sprechhilfe-grenzen';
import { bereinigeSatz } from '../sprechhilfe-saetze';
import { kachelbild } from '../sprechhilfe-bilder';
import { SKALA_IDS, THEMA_IDS } from '../sprechhilfe-bibliothek';
import { fotoKennung, initialeAussagen, ladeOrdnung, ordneStart, PHRASES, satzKennung } from '../sprechhilfe-ordnung';
import { bildVon, ladeEigene, ladeSatzbilder } from '../sprechhilfe-saetze';
import { anhaengen, bereiteZumZeigen, loescheLetztes } from '../sprechhilfe-schreiben';
import { haptik } from './haptik';
import { erstelleBildSvg, ladeMigrierteStartOrdnung, ladeStandardAenderungen } from './sprechhilfe-bestand';
import { holeEntwurf, merkeEntwurf } from './sprechhilfe-entwurf';
import { alleFotos, type Foto } from './sprechhilfe-fotos';
import { lies, schreibe, STORAGE_KEYS } from './sprechhilfe-speicher';

type TastenModus = 'system' | 'abc' | '123';

const SPEAKER_SVG =
  '<svg class="sh-satz-ton" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M163.51,24.81a12,12,0,0,0-12.42,1.33L79.88,80H36A20,20,0,0,0,16,100v56a20,20,0,0,0,20,20H79.88l71.21,53.86A12,12,0,0,0,168,220V36A12,12,0,0,0,163.51,24.81ZM40,104H72v48H40Zm104,91.85-48-36.3V96.45l48-36.3Zm58.85-103.5a12,12,0,0,1,0,17,36.22,36.22,0,0,1,0,37.3,12,12,0,1,1-17-17,12.16,12.16,0,0,0,0-17,12,12,0,0,1,0-17A12,12,0,0,1,202.85,92.35Zm28.29-28.29a76.19,76.19,0,0,1,0,127.88,12,12,0,1,1-17-17,52.16,52.16,0,0,0,0-93.92,12,12,0,1,1,17-17Z"/></svg>';

/**
 * „Sätze“ (Phrases): unmittelbare vollständige Aussagenliste mit gemeinsamer Personalisierung
 * wie Home (sichtbare Home-Aussagen zuerst in Home-Reihenfolge), optionaler Suche, Kategorie-
 * und Verlaufsfilter sowie direktem Einstieg in „Nachricht schreiben“.
 */
export function schreibseite(
  root: HTMLElement,
  signal: AbortSignal,
  zeigeGross: (satz: string, von: HTMLElement, bildUrl?: string, motiv?: boolean) => void,
): void {
  const bereich = root.querySelector<HTMLElement>('[data-sh-schreiben]');
  const feld = bereich?.querySelector<HTMLTextAreaElement>('[data-sh-feld]');
  if (!bereich || !feld) return;

  const bibAnsicht = bereich.querySelector<HTMLElement>('[data-sh-bib-ansicht]');
  const bibListe = bereich.querySelector<HTMLElement>('[data-sh-bib-liste]');
  const bibSuche = bereich.querySelector<HTMLInputElement>('[data-sh-bib-suche]');
  const bibKat = bereich.querySelector<HTMLSelectElement>('[data-sh-bib-kategorie]');
  const bibLeer = bereich.querySelector<HTMLElement>('[data-sh-bib-leer]');
  const verlaufKopf = bereich.querySelector<HTMLElement>('[data-sh-verlauf-kopf]');
  const verlaufListe = bereich.querySelector<HTMLElement>('[data-sh-verlauf-liste]');

  const rueck = bereich.querySelector<HTMLElement>('[data-sh-schreib-rueck]');
  const schreibTafel = bereich.querySelector<HTMLElement>('[data-sh-tafel="schreiben"]');
  const zurueck = root.querySelector<HTMLElement>('[data-sh-schreib-zurueck]');
  const titel = root.querySelector<HTMLElement>('.sh-titel:not(.sh-verwaltet-titel)');
  const hauptTitel = titel?.textContent?.trim() ?? '';

  const zeigenKnopf = bereich.querySelector<HTMLElement>('[data-sh-zeigen]');
  const leerenKnopf = bereich.querySelector<HTMLElement>('[data-sh-leeren]');
  const leer = bereich.querySelector<HTMLElement>('[data-sh-leer]');
  const tastenSchalter = bereich.querySelector<HTMLElement>('[data-sh-tasten-umschalten]');
  const tastenText = bereich.querySelector<HTMLElement>('[data-sh-tasten-text]');
  const tastenFeld = bereich.querySelector<HTMLElement>('[data-sh-tastenfeld]');
  const tastenAbc = bereich.querySelector<HTMLElement>('[data-sh-tasten-abc]');
  const tasten123 = bereich.querySelector<HTMLElement>('[data-sh-tasten-123]');
  const tastenArtKnoepfe = [...bereich.querySelectorAll<HTMLElement>('[data-sh-tasten-art]')];

  const festeItems = [...(bibListe?.querySelectorAll<HTMLElement>(':scope > [data-sh-bib-item]:not([data-sh-eigen])') ?? [])];
  const festeIds = festeItems.map((li) => li.dataset.shId!);
  const standardAusIds = festeItems.filter((li) => li.hasAttribute('data-sh-standard-aus')).map((li) => li.dataset.shId!);
  const bildNameVonHref = (href: string) => href.match(/\/([^/]+)\.\w+(?:\?|$)/)?.[1] ?? '';

  const originale = new Map<string, { text: string; wort: string; bild: string }>();
  for (const li of festeItems) {
    const id = li.dataset.shId!;
    const btn = li.querySelector<HTMLElement>('.sh-bib-zeile');
    originale.set(id, {
      text: btn?.dataset.satz ?? li.querySelector('.sh-bib-satz')?.textContent?.trim() ?? '',
      wort: li.dataset.shWort ?? '',
      bild: bildNameVonHref(li.querySelector('.sh-bild image')?.getAttribute('href') ?? ''),
    });
  }

  const bibliothekKnopf = bereich.querySelector<HTMLButtonElement>('[data-sh-bibliothek-knopf]');
  const bibFilter = bereich.querySelector<HTMLElement>('.sh-bib-filter');
  const katalogLink = Boolean(bereich.dataset.shStartKat || bereich.dataset.shStartFilter || new URLSearchParams(location.search).has('kat'));
  let katalogOffen = katalogLink || location.hash === '#verlauf';
  let fotosGeladen = false;
  let auswahl: string[] = [];
  let fotos: Foto[] = [];
  let fotoUrls: string[] = [];
  let sonderFilter: Set<string> | null =
    bereich.dataset.shStartFilter === 'thema'
      ? new Set(THEMA_IDS)
      : bereich.dataset.shStartFilter === 'skala'
        ? new Set(SKALA_IDS)
        : null;

  const erstelleEigenZeile = (opts: {
    id: string;
    art: 'satz' | 'foto';
    text: string;
    bild?: string;
    fotoIndex?: number;
    wort?: string;
  }): HTMLLIElement => {
    const li = document.createElement('li');
    li.setAttribute('data-sh-bib-item', '');
    li.dataset.shId = opts.id;
    li.dataset.shEigen = opts.art;
    li.dataset.shKat = '';
    li.dataset.shSuche = `${opts.wort ?? ''} ${opts.text}`.trim().toLowerCase();

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'sh-bib-zeile';
    btn.dataset.shBereich = opts.art === 'satz' ? 'eigene' : 'foto';
    if (opts.art === 'satz') {
      btn.dataset.satz = opts.text;
    } else {
      btn.dataset.shFoto = String(opts.fotoIndex);
      btn.setAttribute('data-sh-ohne-verlauf', '');
    }

    const bildRahmen = document.createElement('span');
    bildRahmen.className = 'sh-bib-bild';
    bildRahmen.setAttribute('aria-hidden', 'true');
    if (opts.art === 'foto' && opts.fotoIndex !== undefined) {
      bildRahmen.append(Object.assign(document.createElement('img'), { src: fotoUrls[opts.fotoIndex], alt: '', loading: 'lazy' }));
    } else if (opts.bild) {
      bildRahmen.append(erstelleBildSvg(kachelbild(opts.bild)));
    } else {
      bildRahmen.textContent = '„“';
    }

    const satzSpan = document.createElement('span');
    satzSpan.className = 'sh-bib-satz';
    satzSpan.textContent = opts.text || opts.wort || bereich.dataset.shFotoLabel || 'Foto';

    btn.append(bildRahmen, satzSpan);
    btn.insertAdjacentHTML('beforeend', SPEAKER_SVG);
    li.append(btn);
    return li;
  };

  const filtereBib = () => {
    const suche = (bibSuche?.value ?? '').trim().toLowerCase();
    const kat = bibKat?.value ?? '';
    const istZuletzt = katalogOffen && kat === 'zuletzt';
    if (bibFilter) bibFilter.hidden = !katalogOffen;
    bibliothekKnopf?.setAttribute('aria-expanded', String(katalogOffen));

    if (bibListe) bibListe.hidden = istZuletzt;
    if (verlaufKopf) verlaufKopf.hidden = !istZuletzt;
    if (verlaufListe) verlaufListe.hidden = !istZuletzt;

    if (istZuletzt) {
      if (bibLeer) bibLeer.hidden = true;
      const eintraege = [...(verlaufListe?.querySelectorAll<HTMLElement>(':scope > li') ?? [])];
      let treffer = 0;
      for (const li of eintraege) {
        const text = (li.textContent ?? '').toLowerCase();
        const passt = !suche || text.includes(suche);
        li.hidden = !passt;
        if (passt) treffer++;
      }
      if (bibLeer && eintraege.length > 0) bibLeer.hidden = treffer > 0;
      return;
    }

    const items = [...(bibListe?.querySelectorAll<HTMLElement>(':scope > [data-sh-bib-item]') ?? [])];
    let sichtbar = 0;
    for (const item of items) {
      const kats = (item.dataset.shKat ?? '').split(',').filter(Boolean);
      const text = item.dataset.shSuche ?? '';
      const id = item.dataset.shId ?? '';
      const passtSonder = !sonderFilter || sonderFilter.has(id);
      const passt = katalogOffen ? passtSonder && (!kat || kats.includes(kat)) && (!suche || text.includes(suche)) : auswahl.includes(id);
      item.hidden = !passt;
      if (passt) sichtbar++;
    }
    if (bibLeer) bibLeer.hidden = sichtbar > 0;
  };

  const synchronisiereBestand = () => {
    if (!bibListe) return;
    const aenderungen = ladeStandardAenderungen();
    for (const li of festeItems) {
      const id = li.dataset.shId!;
      const orig = originale.get(id)!;
      const ov = aenderungen[id];
      const satz = ov?.s || orig.text;
      const wort = ov?.w || orig.wort;
      const bild = ov?.b !== undefined ? ov.b : orig.bild;
      const btn = li.querySelector<HTMLElement>('.sh-bib-zeile');
      if (btn) btn.dataset.satz = satz;
      const satzEl = li.querySelector('.sh-bib-satz');
      if (satzEl) satzEl.textContent = satz;
      li.dataset.shSuche = `${wort} ${satz}`.toLowerCase();
      const bildBox = li.querySelector<HTMLElement>('.sh-bib-bild');
      const svg = bildBox?.querySelector<SVGSVGElement>('.sh-bild');
      if (bild && svg) {
        svg.style.display = '';
        svg.querySelector('image')?.setAttribute('href', kachelbild(bild));
      } else if (bild && bildBox && !svg) {
        bildBox.replaceChildren(erstelleBildSvg(kachelbild(bild)));
      } else if (svg) {
        svg.style.display = 'none';
      }
    }

    bibListe.querySelectorAll(':scope > [data-sh-eigen]').forEach((el) => el.remove());

    const eigeneSaetze = ladeEigene(lies(STORAGE_KEYS.SPRECHHILFE_SAETZE));
    const satzBilder = ladeSatzbilder(lies(STORAGE_KEYS.SPRECHHILFE_SATZBILDER));
    const eigeneNodes: HTMLLIElement[] = [];
    const eigeneIds: string[] = [];

    for (const satz of eigeneSaetze) {
      const id = satzKennung(satz);
      if (eigeneIds.includes(id)) continue;
      const extra = bildVon(satzBilder, satz);
      eigeneIds.push(id);
      eigeneNodes.push(erstelleEigenZeile({ id, art: 'satz', text: satz, bild: extra?.b, wort: extra?.w }));
    }

    fotos.forEach((f, i) => {
      const id = fotoKennung(f.id);
      if (eigeneIds.includes(id)) return;
      eigeneIds.push(id);
      eigeneNodes.push(erstelleEigenZeile({ id, art: 'foto', text: f.text, wort: f.wort, fotoIndex: i }));
    });

    const nachId = new Map<string, HTMLElement>();
    for (const li of festeItems) nachId.set(li.dataset.shId!, li);
    for (const li of eigeneNodes) nachId.set(li.dataset.shId!, li);

    const { reihenfolge, aus } = ordneStart(festeIds, eigeneIds, ladeMigrierteStartOrdnung(), standardAusIds);
    const sichtbarAufHome = reihenfolge.filter((id) => !aus.has(id));
    const weitere = reihenfolge.filter((id) => aus.has(id));
    const ordnung = ladeOrdnung(lies(STORAGE_KEYS.SPRECHHILFE_ORDNUNG));
    const gespeichert = ordnung[PHRASES]?.r;
    const persoenlich = reihenfolge.filter((id) => eigeneIds.includes(id) || Object.hasOwn(aenderungen, id));
    auswahl = initialeAussagen(gespeichert, lies(STORAGE_KEYS.SPRECHHILFE_ANSICHT) === 'liste', sichtbarAufHome, persoenlich);
    if (!gespeichert && fotosGeladen) {
      ordnung[PHRASES] = { r: auswahl, aus: [] };
      schreibe(STORAGE_KEYS.SPRECHHILFE_ORDNUNG, JSON.stringify(ordnung));
    }
    const zielFolge = [...new Set([...auswahl, ...sichtbarAufHome, ...weitere])];
    const frag = document.createDocumentFragment();
    for (const id of zielFolge) {
      const el = nachId.get(id);
      if (el) frag.append(el);
    }
    bibListe.replaceChildren(frag);
    filtereBib();
  };

  const ladeFotosUndSync = async () => {
    try {
      fotos = await alleFotos();
      fotosGeladen = true;
      fotoUrls.forEach((u) => URL.revokeObjectURL(u));
      fotoUrls = fotos.map((f) => URL.createObjectURL(f.bild));
      synchronisiereBestand();
    } catch {
      /* Ohne IndexedDB stehen alle übrigen Aussagen unverändert bereit. */
    }
  };

  // Query-Parameter (?kat=...) und Start-Filter anwenden
  const queryKat = new URLSearchParams(location.search).get('kat');
  if (bibKat && queryKat && [...bibKat.options].some((o) => o.value === queryKat)) {
    bibKat.value = queryKat;
    sonderFilter = null;
  } else if (bibKat && bereich.dataset.shStartKat) {
    bibKat.value = bereich.dataset.shStartKat;
  }

  bibliothekKnopf?.addEventListener('click', () => {
    katalogOffen = !katalogOffen;
    filtereBib();
    if (katalogOffen) {
      bibFilter?.before(bibliothekKnopf);
      bibSuche?.focus();
      bibSuche?.scrollIntoView?.({ block: 'nearest' });
    } else {
      (verlaufListe ?? bibListe)?.after(bibliothekKnopf);
      bibliothekKnopf.focus();
    }
  }, { signal });
  const merken = root.querySelector<HTMLButtonElement>('[data-sh-aussage-merken]');
  let vorlage: string | undefined;
  let nachricht = false;
  bereich.addEventListener('click', (event) => {
    const ziel = (event.target as Element).closest<HTMLElement>('[data-sh-bib-item], [data-sh-zeigen]');
    vorlage = ziel?.dataset.shEigen === undefined ? ziel?.dataset.shId : undefined;
    nachricht = Boolean(ziel?.matches('[data-sh-zeigen]'));
    if (merken) {
      merken.hidden = !(nachricht || (vorlage && !auswahl.includes(vorlage)));
      merken.disabled = false;
    }
  }, { signal, capture: true });
  root.querySelector('[data-sh-schliessen]')?.addEventListener('click', () => {
    if (merken) merken.hidden = true;
  }, { signal });
  merken?.addEventListener('click', () => {
    const ordnung = ladeOrdnung(lies(STORAGE_KEYS.SPRECHHILFE_ORDNUNG));
    let id = vorlage;
    if (nachricht) {
      const text = bereinigeSatz(feld.value);
      if (!text) return;
      const saetze = ladeEigene(lies(STORAGE_KEYS.SPRECHHILFE_SAETZE));
      if (!saetze.includes(text)) {
        if (saetze.length >= EIGENE_MAX_ANZAHL) return;
        id = satzKennung(text);
        const start = ordnung.start ?? { r: [], aus: [] };
        ordnung.start = { ...start, aus: [...new Set([...start.aus, id])] };
        if (!schreibe(STORAGE_KEYS.SPRECHHILFE_SAETZE, JSON.stringify([...saetze, text]))) return;
      } else id = satzKennung(text);
    }
    if (!id) return;
    ordnung[PHRASES] = { r: [...new Set([...(ordnung[PHRASES]?.r ?? auswahl), id])], aus: [] };
    if (!schreibe(STORAGE_KEYS.SPRECHHILFE_ORDNUNG, JSON.stringify(ordnung))) return;
    merken.disabled = true;
    synchronisiereBestand();
  }, { signal });
  bibSuche?.addEventListener(
    'input',
    () => {
      if ((bibSuche.value ?? '').trim()) sonderFilter = null;
      filtereBib();
    },
    { signal },
  );
  bibKat?.addEventListener(
    'change',
    () => {
      katalogOffen = true;
      sonderFilter = null;
      filtereBib();
    },
    { signal },
  );
  bereich.addEventListener('sh-verlauf-geaendert', () => filtereBib(), { signal });

  let offen = '';
  let geleert: string | null = null;
  let tastenModus: TastenModus = 'system';

  const ansEnde = () => {
    feld.scrollTop = feld.scrollHeight;
  };

  const zeigeRueck = (sichtbar: boolean) => {
    if (rueck) rueck.hidden = !sichtbar;
  };

  const aktualisiereLeer = () => {
    const leerText = feld.value.trim().length === 0;
    const keinZeichen = feld.value.length === 0;
    zeigenKnopf?.setAttribute('aria-disabled', String(leerText));
    if (leerenKnopf) leerenKnopf.hidden = keinZeichen;
  };

  const setzeTastenModus = (modus: TastenModus) => {
    tastenModus = modus;
    const gross = modus !== 'system';
    bereich.dataset.tasten = modus;
    if (tastenFeld) tastenFeld.hidden = !gross;
    if (tastenAbc) tastenAbc.hidden = modus !== 'abc';
    if (tasten123) tasten123.hidden = modus !== '123';
    if (tastenSchalter) tastenSchalter.setAttribute('aria-expanded', String(gross));
    if (tastenText && tastenSchalter) {
      tastenText.textContent = (gross ? tastenSchalter.dataset.shTastenAn : tastenSchalter.dataset.shTastenAus) ?? '';
    }
    feld.inputMode = gross ? 'none' : '';
    for (const k of tastenArtKnoepfe) {
      k.setAttribute('aria-pressed', String(k.dataset.shTastenArt === modus));
    }
  };
  setzeTastenModus('system');

  const ladeEntwurf = () => {
    feld.value = holeEntwurf() ?? feld.value;
    aktualisiereLeer();
  };
  ladeEntwurf();
  window.addEventListener(
    'pageshow',
    () => {
      ladeEntwurf();
      synchronisiereBestand();
      void ladeFotosUndSync();
    },
    { signal },
  );
  window.addEventListener('pagehide', () => merkeEntwurf(feld.value), { signal });
  root.addEventListener(
    'sh-meine-neu',
    () => {
      synchronisiereBestand();
      void ladeFotosUndSync();
    },
    { signal },
  );

  const normalisiereHash = (rawHash: string): { modus: '' | 'schreiben'; autoAbc?: boolean; verlauf?: boolean } => {
    if (rawHash === 'schreiben') return { modus: 'schreiben' };
    if (rawHash === 'abc') return { modus: 'schreiben', autoAbc: true };
    if (rawHash === 'verlauf') return { modus: '', verlauf: true };
    return { modus: '' };
  };

  const zeigeBereich = () => {
    const hash = location.hash.slice(1);
    const { modus, autoAbc, verlauf } = normalisiereHash(hash);
    if (verlauf && bibKat) {
      katalogOffen = true;
      sonderFilter = null;
      bibKat.value = 'zuletzt';
      filtereBib();
    }
    if (modus === offen && !autoAbc) return;
    const vorher = offen;
    offen = modus;
    if (autoAbc && tastenModus === 'system') setzeTastenModus('abc');
    const imSchreiben = modus === 'schreiben';
    if (schreibTafel) schreibTafel.hidden = !imSchreiben;
    if (bibAnsicht) bibAnsicht.hidden = imSchreiben;
    bereich.dataset.modus = modus;
    if (zurueck) zurueck.hidden = !imSchreiben;
    root.querySelector('.sh-leiste')?.classList.toggle('sh-leiste-unter', imSchreiben);
    if (titel) {
      const unterTitel = schreibTafel?.getAttribute('aria-label') ?? '';
      const neuerTitel = imSchreiben ? unterTitel : hauptTitel;
      titel.textContent = neuerTitel;
      titel.classList.toggle('sh-titel-lang', imSchreiben && neuerTitel.length > 22);
    }
    window.scrollTo?.(0, 0);
    if (imSchreiben && tastenModus === 'system') feld.focus({ preventScroll: true });
    else if (vorher === 'schreiben') bereich.querySelector<HTMLElement>('[data-sh-modus="schreiben"]')?.focus({ preventScroll: true });
  };

  const oeffne = (hash: string) => {
    history.pushState({ shBereich: true }, '', `#${hash}`);
    zeigeBereich();
  };

  synchronisiereBestand();
  void ladeFotosUndSync();
  zeigeBereich();
  window.addEventListener('popstate', zeigeBereich, { signal });
  window.addEventListener('hashchange', zeigeBereich, { signal });

  feld.addEventListener(
    'input',
    () => {
      if (leer) leer.hidden = true;
      geleert = null;
      zeigeRueck(false);
      aktualisiereLeer();
      merkeEntwurf(feld.value);
    },
    { signal },
  );

  root.addEventListener(
    'click',
    (e) => {
      const ziel = e.target as HTMLElement;
      const fotoKnopf = ziel.closest<HTMLElement>('[data-sh-foto]');
      if (fotoKnopf && fotoKnopf.closest('[data-sh-bib-liste]')) {
        const i = Number(fotoKnopf.dataset.shFoto);
        const foto = fotos[i];
        if (foto) zeigeGross(foto.text, fotoKnopf, fotoUrls[i]);
        return;
      }
      const modus = ziel.closest<HTMLElement>('[data-sh-modus]');
      if (modus?.dataset.shModus === 'schreiben') {
        oeffne('schreiben');
        return;
      }
      if (ziel.closest('[data-sh-schreib-zurueck]')) {
        if (history.state?.shBereich) {
          history.back();
          return;
        }
        history.replaceState(null, '', location.pathname + location.search);
        zeigeBereich();
        return;
      }
      if (ziel.closest('[data-sh-tasten-umschalten]')) {
        haptik('leicht');
        setzeTastenModus(tastenModus === 'system' ? 'abc' : 'system');
        if (tastenModus === 'system') feld.focus();
        return;
      }
      const artKnopf = ziel.closest<HTMLElement>('[data-sh-tasten-art]');
      if (artKnopf?.dataset.shTastenArt) {
        haptik('leicht');
        setzeTastenModus(artKnopf.dataset.shTastenArt as TastenModus);
        return;
      }
      const taste = ziel.closest<HTMLElement>('[data-sh-taste]');
      if (taste) {
        haptik('leicht');
        geleert = null;
        zeigeRueck(false);
        feld.value = anhaengen(feld.value, taste.dataset.shTaste ?? '');
        aktualisiereLeer();
        merkeEntwurf(feld.value);
        ansEnde();
        return;
      }
      if (ziel.closest('[data-sh-zeichen-zurueck]')) {
        haptik('leicht');
        geleert = null;
        zeigeRueck(false);
        feld.value = loescheLetztes(feld.value);
        aktualisiereLeer();
        merkeEntwurf(feld.value);
        return;
      }
      if (ziel.closest('[data-sh-leeren]')) {
        haptik('mittel');
        if (feld.value.trim().length > 0) {
          geleert = feld.value;
          zeigeRueck(true);
        }
        feld.value = '';
        aktualisiereLeer();
        merkeEntwurf('');
        if (tastenModus === 'system') feld.focus();
        return;
      }
      if (ziel.closest('[data-sh-schreib-rueck-knopf]') && geleert !== null) {
        feld.value = geleert;
        aktualisiereLeer();
        merkeEntwurf(feld.value);
        geleert = null;
        zeigeRueck(false);
        if (tastenModus === 'system') feld.focus();
        return;
      }
      const zeigen = ziel.closest<HTMLElement>('[data-sh-zeigen]');
      if (zeigen) {
        const text = bereiteZumZeigen(feld.value);
        if (!text) {
          haptik('warnung');
          if (leer) leer.hidden = false;
          if (tastenModus === 'system') feld.focus();
          return;
        }
        geleert = null;
        zeigeRueck(false);
        if (leer) leer.hidden = true;
        feld.value = text;
        aktualisiereLeer();
        zeigeGross(text, zeigen);
      }
    },
    { signal },
  );

  signal.addEventListener('abort', () => {
    fotoUrls.forEach((u) => URL.revokeObjectURL(u));
  });
}
