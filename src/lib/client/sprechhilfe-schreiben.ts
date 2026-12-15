import { anfangszeichen, kachelbild } from '../sprechhilfe-bilder';
import { fotoKennung, initialeAussagen, ladeOrdnung, ordneStart, PHRASES, satzKennung, unveraenderteAussagen } from '../sprechhilfe-ordnung';
import { bildVon, ladeEigene, ladeSatzbilder } from '../sprechhilfe-saetze';
import { anhaengen, bereiteZumZeigen, loescheLetztes } from '../sprechhilfe-schreiben';
import { erstelleWortUebergabe } from '../sprechhilfe-wortfinden';
import { haptik } from './haptik';
import { erstelleBildSvg, ladeMigrierteStartOrdnung, ladeStandardAenderungen } from './sprechhilfe-bestand';
import { holeEntwurf, merkeEntwurf } from './sprechhilfe-entwurf';
import { alleFotos, type Foto } from './sprechhilfe-fotos';
import { lies, STORAGE_KEYS } from './sprechhilfe-speicher';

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

  const rueck = bereich.querySelector<HTMLElement>('[data-sh-schreib-rueck]');
  const schreibTafel = bereich.querySelector<HTMLElement>('[data-sh-tafel="schreiben"]');
  const zurueck = root.querySelector<HTMLElement>('[data-sh-schreib-zurueck]');
  const saetzeNeu = root.querySelector<HTMLElement>('[data-sh-saetze-neu]');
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

  // „Wort finden“: eigenes Feld, nur im Speicher der Ansicht; fehlt es, ist die Funktion abgeschaltet.
  const wortTafel = bereich.querySelector<HTMLElement>('[data-sh-tafel="wort-finden"]');
  const wortFeld = wortTafel?.querySelector<HTMLTextAreaElement>('[data-sh-wort-feld]') ?? null;
  const wortKnopf = wortTafel?.querySelector<HTMLElement>('[data-sh-wort-los]');
  const wortStatus = wortTafel?.querySelector<HTMLElement>('[data-sh-wort-status]');
  const wortLeeren = wortTafel?.querySelector<HTMLElement>('[data-sh-wort-leeren]');
  const wortRueck = wortTafel?.querySelector<HTMLElement>('[data-sh-wort-rueck]');
  const wortTastenPlatz = wortTafel?.querySelector<HTMLElement>('[data-sh-wort-tasten]');
  const wortAktiv = !!(wortTafel && wortFeld);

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

  let fotos: Foto[] = [];
  let fotoUrls: string[] = [];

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

    const label = opts.text || opts.wort || bereich.dataset.shFotoLabel || 'Foto';
    const bildRahmen = document.createElement('span');
    bildRahmen.className = 'sh-bib-bild';
    bildRahmen.setAttribute('aria-hidden', 'true');
    if (opts.art === 'foto' && opts.fotoIndex !== undefined) {
      bildRahmen.append(Object.assign(document.createElement('img'), { src: fotoUrls[opts.fotoIndex], alt: '', loading: 'lazy' }));
    } else if (opts.bild) {
      bildRahmen.append(erstelleBildSvg(kachelbild(opts.bild)));
    } else {
      bildRahmen.classList.add('sh-bild-monogramm');
      bildRahmen.textContent = anfangszeichen(label);
    }

    const satzSpan = document.createElement('span');
    satzSpan.className = 'sh-bib-satz';
    satzSpan.textContent = label;

    btn.append(bildRahmen, satzSpan);
    btn.insertAdjacentHTML('beforeend', SPEAKER_SVG);
    li.append(btn);
    return li;
  };

  const synchronisiereBestand = () => {
    if (!bibListe) return;
    const aenderungen = ladeStandardAenderungen();
    for (const li of festeItems) {
      const id = li.dataset.shId!;
      const orig = originale.get(id)!;
      const ov = aenderungen[id];
      const satz = ov?.s || orig.text;
      const bild = ov?.b !== undefined ? ov.b : orig.bild;
      const btn = li.querySelector<HTMLElement>('.sh-bib-zeile');
      if (btn) btn.dataset.satz = satz;
      const satzEl = li.querySelector('.sh-bib-satz');
      if (satzEl) satzEl.textContent = satz;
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
    const ordnung = ladeOrdnung(lies(STORAGE_KEYS.SPRECHHILFE_ORDNUNG));
    const gespeichert = ordnung[PHRASES]?.r;
    const geaendert = gespeichert === undefined || unveraenderteAussagen(gespeichert) ? Object.keys(aenderungen) : [];
    const zielFolge = initialeAussagen(gespeichert, lies(STORAGE_KEYS.SPRECHHILFE_ANSICHT) === 'liste',
      sichtbarAufHome, [...eigeneIds, ...geaendert, ...(ordnung.start?.ein ?? []).filter((id) => gespeichert === undefined && !aus.has(id))]);
    const frag = document.createDocumentFragment();
    for (const id of zielFolge) {
      const el = nachId.get(id);
      if (el) {
        el.hidden = false;
        frag.append(el);
      }
    }
    bibListe.replaceChildren(frag);
  };

  const ladeFotosUndSync = async () => {
    try {
      fotos = await alleFotos();
      fotoUrls.forEach((u) => URL.revokeObjectURL(u));
      fotoUrls = fotos.map((f) => URL.createObjectURL(f.bild));
      synchronisiereBestand();
    } catch {
      /* Ohne IndexedDB stehen alle übrigen Aussagen unverändert bereit. */
    }
  };

  let offen: '' | 'schreiben' | 'wort-finden' = '';
  let geleert: string | null = null;
  let wortGeleert: string | null = null;
  const imWort = () => offen === 'wort-finden' && wortFeld !== null;
  const aktivesFeld = (): HTMLTextAreaElement => (imWort() ? wortFeld! : feld);
  const merke = (f: HTMLTextAreaElement) => {
    if (f === feld) merkeEntwurf(feld.value);
  };
  const setzeWortStatus = (text: string) => {
    if (wortStatus) wortStatus.textContent = text;
  };
  let tastenModus: TastenModus = 'system';

  const zeigeRueck = (sichtbar: boolean) => {
    if (rueck) rueck.hidden = !sichtbar;
  };

  const zeigeWortRueck = (sichtbar: boolean) => {
    if (wortRueck) wortRueck.hidden = !sichtbar;
  };

  const aktualisiereWortLeer = () => {
    if (!wortFeld) return;
    wortKnopf?.setAttribute('aria-disabled', String(wortFeld.value.trim().length === 0));
    if (wortLeeren) wortLeeren.hidden = wortFeld.value.length === 0;
  };

  const verwerfeWort = () => {
    if (!wortFeld) return;
    wortFeld.value = '';
    wortGeleert = null;
    zeigeWortRueck(false);
    setzeWortStatus('');
    aktualisiereWortLeer();
  };

  const aktualisiereLeer = () => {
    if (imWort()) {
      aktualisiereWortLeer();
      return;
    }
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
    if (wortFeld) wortFeld.inputMode = gross ? 'none' : '';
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

  const normalisiereHash = (rawHash: string): { modus: '' | 'schreiben' | 'wort-finden'; autoAbc?: boolean } => {
    if (rawHash === 'schreiben') return { modus: 'schreiben' };
    if (rawHash === 'wort-finden' && wortAktiv) return { modus: 'wort-finden' };
    if (rawHash === 'abc') return { modus: 'schreiben', autoAbc: true };
    return { modus: '' };
  };

  const zeigeBereich = () => {
    const hash = location.hash.slice(1);
    const { modus, autoAbc } = normalisiereHash(hash);
    if (modus === offen && !autoAbc) return;
    const vorher = offen;
    offen = modus;
    if (autoAbc && tastenModus === 'system') setzeTastenModus('abc');
    const imSchreiben = modus === 'schreiben';
    const imWortModus = modus === 'wort-finden';
    const unten = imSchreiben || imWortModus;
    if (vorher === 'wort-finden' && !imWortModus) verwerfeWort();
    if (schreibTafel) schreibTafel.hidden = !imSchreiben;
    if (wortTafel) wortTafel.hidden = !imWortModus;
    if (bibAnsicht) bibAnsicht.hidden = unten;
    // Die eine Tastatur wandert in die geöffnete Ansicht, statt dupliziert zu werden.
    if (wortTastenPlatz && schreibTafel && tastenSchalter && tastenFeld) {
      if (imWortModus) wortTastenPlatz.append(tastenSchalter, tastenFeld);
      else schreibTafel.append(tastenSchalter, tastenFeld);
    }
    bereich.dataset.modus = modus;
    bereich.toggleAttribute('data-unter', unten);
    if (zurueck) zurueck.hidden = !unten;
    if (saetzeNeu) saetzeNeu.hidden = unten;
    root.querySelector('.sh-leiste')?.classList.toggle('sh-leiste-unter', unten);
    if (titel) {
      const unterTitel = (imWortModus ? wortTafel : schreibTafel)?.getAttribute('aria-label') ?? '';
      const neuerTitel = unten ? unterTitel : hauptTitel;
      titel.textContent = neuerTitel;
      titel.classList.toggle('sh-titel-lang', unten && neuerTitel.length > 22);
    }
    window.scrollTo?.(0, 0);
    if (unten && tastenModus === 'system') aktivesFeld().focus({ preventScroll: true });
    else if (vorher !== '' && !unten) bereich.querySelector<HTMLElement>(`[data-sh-modus="${vorher}"]`)?.focus({ preventScroll: true });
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

  wortFeld?.addEventListener(
    'input',
    () => {
      wortGeleert = null;
      zeigeWortRueck(false);
      setzeWortStatus('');
      aktualisiereWortLeer();
    },
    { signal },
  );
  window.addEventListener('online', () => setzeWortStatus(''), { signal });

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

  const starteWortSuche = () => {
    if (!wortTafel || !wortFeld) return;
    const uebergabe = erstelleWortUebergabe(wortTafel.dataset.shWortPrompt ?? '', wortFeld.value);
    if (!uebergabe) {
      haptik('warnung');
      setzeWortStatus(wortTafel.dataset.shWortLeer ?? '');
      wortFeld.focus();
      return;
    }
    if (navigator.onLine === false) {
      setzeWortStatus(wortTafel.dataset.shWortOffline ?? '');
      return;
    }
    setzeWortStatus('');
    try {
      // window.open mit noopener liefert auch bei Erfolg null; der Rückgabewert sagt nichts über Erfolg.
      window.open(uebergabe.url, '_blank', 'noopener,noreferrer');
    } catch {
      setzeWortStatus(wortTafel.dataset.shWortFehler ?? '');
    }
  };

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
      if (modus?.dataset.shModus === 'wort-finden' && wortAktiv) {
        oeffne('wort-finden');
        return;
      }
      if (wortTafel && ziel.closest('[data-sh-wort-los]')) {
        starteWortSuche();
        return;
      }
      if (wortFeld && ziel.closest('[data-sh-wort-leeren]')) {
        haptik('mittel');
        if (wortFeld.value.trim().length > 0) {
          wortGeleert = wortFeld.value;
          zeigeWortRueck(true);
        }
        wortFeld.value = '';
        setzeWortStatus('');
        aktualisiereWortLeer();
        if (tastenModus === 'system') wortFeld.focus();
        return;
      }
      if (wortFeld && ziel.closest('[data-sh-wort-rueck-knopf]') && wortGeleert !== null) {
        wortFeld.value = wortGeleert;
        wortGeleert = null;
        zeigeWortRueck(false);
        aktualisiereWortLeer();
        if (tastenModus === 'system') wortFeld.focus();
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
        if (tastenModus === 'system') aktivesFeld().focus();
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
        const ziel2 = aktivesFeld();
        if (ziel2 === feld) {
          geleert = null;
          zeigeRueck(false);
        } else {
          wortGeleert = null;
          zeigeWortRueck(false);
          setzeWortStatus('');
        }
        ziel2.value = anhaengen(ziel2.value, taste.dataset.shTaste ?? '');
        aktualisiereLeer();
        merke(ziel2);
        ziel2.scrollTop = ziel2.scrollHeight;
        return;
      }
      if (ziel.closest('[data-sh-zeichen-zurueck]')) {
        haptik('leicht');
        const ziel2 = aktivesFeld();
        if (ziel2 === feld) {
          geleert = null;
          zeigeRueck(false);
        } else {
          wortGeleert = null;
          zeigeWortRueck(false);
          setzeWortStatus('');
        }
        ziel2.value = loescheLetztes(ziel2.value);
        aktualisiereLeer();
        merke(ziel2);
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
