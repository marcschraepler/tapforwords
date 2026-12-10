import { anhaengen, bereiteZumZeigen, loescheLetztes } from '../sprechhilfe-schreiben';
import { haptik } from './haptik';
import { holeEntwurf, merkeEntwurf } from './sprechhilfe-entwurf';

type TastenModus = 'system' | 'abc' | '123';

/**
 * „Mehr sagen“-Seite: Einstieg mit zwei ruhigen Wegen („Einen Satz finden“ und „Nachricht schreiben“)
 * sowie den letzten Sätzen direkt darunter. Unteransichten stehen im Hash für die Zurück-Taste.
 */
export function schreibseite(root: HTMLElement, signal: AbortSignal, zeigeGross: (satz: string, von: HTMLElement) => void): void {
  const bereich = root.querySelector<HTMLElement>('[data-sh-schreiben]');
  const feld = bereich?.querySelector<HTMLTextAreaElement>('[data-sh-feld]');
  if (!bereich || !feld) return;

  const einstieg = bereich.querySelector<HTMLElement>('[data-sh-einstieg]');
  const rueck = bereich.querySelector<HTMLElement>('[data-sh-schreib-rueck]');
  const tafeln = [...root.querySelectorAll<HTMLElement>('[data-sh-tafel]')];
  const zurueck = root.querySelector<HTMLElement>('[data-sh-schreib-zurueck]');
  const titel = root.querySelector<HTMLElement>('.sh-titel:not(.sh-verwaltet-titel)');
  const hauptTitel = titel?.textContent?.trim() ?? '';
  const anfaenge = [...bereich.querySelectorAll<HTMLElement>('.sh-anfang')];

  const zeigenKnopf = bereich.querySelector<HTMLElement>('[data-sh-zeigen]');
  const leerenKnopf = bereich.querySelector<HTMLElement>('[data-sh-leeren]');
  const leer = bereich.querySelector<HTMLElement>('[data-sh-leer]');
  const tastenSchalter = bereich.querySelector<HTMLElement>('[data-sh-tasten-umschalten]');
  const tastenText = bereich.querySelector<HTMLElement>('[data-sh-tasten-text]');
  const tastenFeld = bereich.querySelector<HTMLElement>('[data-sh-tastenfeld]');
  const tastenAbc = bereich.querySelector<HTMLElement>('[data-sh-tasten-abc]');
  const tasten123 = bereich.querySelector<HTMLElement>('[data-sh-tasten-123]');
  const tastenArtKnoepfe = [...bereich.querySelectorAll<HTMLElement>('[data-sh-tasten-art]')];
  const bibSuche = bereich.querySelector<HTMLInputElement>('[data-sh-bib-suche]');
  const bibKat = bereich.querySelector<HTMLSelectElement>('[data-sh-bib-kategorie]');
  const bibLeer = bereich.querySelector<HTMLElement>('[data-sh-bib-leer]');
  const bibItems = [...bereich.querySelectorAll<HTMLElement>('[data-sh-bib-item]')];

  const filtereBib = () => {
    const suche = (bibSuche?.value ?? '').trim().toLowerCase();
    const kat = bibKat?.value ?? '';
    let sichtbar = 0;
    for (const item of bibItems) {
      const kats = (item.dataset.shKat ?? '').split(',');
      const text = item.dataset.shSuche ?? '';
      const passt = (!kat || kats.includes(kat)) && (!suche || text.includes(suche));
      item.hidden = !passt;
      if (passt) sichtbar++;
    }
    if (bibLeer) bibLeer.hidden = sichtbar > 0;
  };
  bibSuche?.addEventListener('input', filtereBib, { signal });
  bibKat?.addEventListener('change', filtereBib, { signal });

  let offen = '';
  let geleert: string | null = null;
  let tastenModus: TastenModus = 'system';
  let vonSatzanfang: string | null = null;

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
  window.addEventListener('pageshow', ladeEntwurf, { signal });
  window.addEventListener('pagehide', () => merkeEntwurf(feld.value), { signal });

  const normalisiereHash = (rawHash: string): { teil: string; nummer?: string; autoAbc?: boolean } => {
    const [rohTeil, nummer] = rawHash.split('-');
    if (rohTeil === 'satzanfang') return { teil: 'saetze', nummer };
    if (rohTeil === 'abc') return { teil: 'schreiben', autoAbc: true };
    return { teil: rohTeil, nummer };
  };

  const zeigeBereich = () => {
    const hash = location.hash.slice(1);
    const { teil, nummer, autoAbc } = normalisiereHash(hash);
    const name = tafeln.some((x) => x.dataset.shTafel === teil) ? teil : '';
    const anfang = name === 'saetze' ? anfaenge[Number(nummer) - 1] : undefined;
    const stand = anfang ? `${name}-${nummer}` : name;
    if (stand === offen) return;
    const vorher = offen;
    offen = stand;
    if (autoAbc && tastenModus === 'system') setzeTastenModus('abc');
    for (const x of tafeln) x.hidden = x.dataset.shTafel !== name;
    for (const a of anfaenge) {
      a.hidden = anfang !== undefined && a !== anfang;
      a.querySelector<HTMLElement>('[data-sh-anfang-auf]')!.hidden = a === anfang;
      a.querySelector<HTMLElement>('.sh-saetze')!.hidden = a !== anfang;
    }
    if (einstieg) einstieg.hidden = name !== '';
    bereich.dataset.modus = name;
    const tafel = tafeln.find((x) => x.dataset.shTafel === name);
    if (zurueck) zurueck.hidden = name === '';
    root.querySelector('.sh-leiste')?.classList.toggle('sh-leiste-unter', name !== '');
    if (titel) {
      const unterTitel = (anfang ? anfang.querySelector('[data-sh-anfang-auf]')?.textContent?.trim() : tafel?.getAttribute('aria-label')) ?? '';
      const neuerTitel = name ? unterTitel : hauptTitel;
      titel.textContent = neuerTitel;
      titel.classList.toggle('sh-titel-lang', name !== '' && neuerTitel.length > 22);
    }
    window.scrollTo?.(0, 0);
    const verlassen = vorher.startsWith('saetze-') && stand === 'saetze' ? anfaenge[Number(vorher.split('-')[1]) - 1] : undefined;
    const ziel =
      verlassen?.querySelector<HTMLElement>('[data-sh-anfang-auf]') ??
      (name === 'schreiben' && tastenModus === 'system' ? feld : tafel) ??
      bereich.querySelector<HTMLElement>(`[data-sh-modus="${vorher.split('-')[0]}"]`);
    ziel?.focus({ preventScroll: true });
  };

  const oeffne = (hash: string) => {
    history.pushState({ shBereich: true }, '', `#${hash}`);
    zeigeBereich();
  };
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
      const modus = ziel.closest<HTMLElement>('[data-sh-modus]');
      if (modus?.dataset.shModus) {
        vonSatzanfang = null;
        oeffne(modus.dataset.shModus);
        return;
      }
      const auf = ziel.closest('[data-sh-anfang-auf]');
      const nummer = anfaenge.findIndex((a) => a === auf?.parentElement) + 1;
      if (nummer > 0) {
        oeffne(`saetze-${nummer}`);
        return;
      }
      if (ziel.closest('[data-sh-schreib-zurueck]')) {
        if (history.state?.shBereich) {
          history.back();
          return;
        }
        const rueckZiel = offen === 'schreiben' && vonSatzanfang ? `#${vonSatzanfang}` : offen.startsWith('saetze-') ? '#saetze' : '';
        vonSatzanfang = null;
        history.replaceState(null, '', location.pathname + location.search + rueckZiel);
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
        return;
      }
      const anfang = ziel.closest<HTMLElement>('[data-sh-anfang]');
      if (anfang) {
        const neu = anfang.dataset.shAnfang ?? '';
        const alt = feld.value.trim();
        geleert = alt && !neu.startsWith(alt) ? feld.value : null;
        zeigeRueck(geleert !== null);
        feld.value = neu;
        aktualisiereLeer();
        merkeEntwurf(feld.value);
        vonSatzanfang = offen.startsWith('saetze-') ? offen : null;
        oeffne('schreiben');
        if (tastenModus === 'system') {
          feld.focus();
          feld.setSelectionRange?.(feld.value.length, feld.value.length);
        }
      }
    },
    { signal },
  );
}
