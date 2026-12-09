import { anhaengen, bereiteZumZeigen, loescheLetztes } from '../sprechhilfe-schreiben';
import { haptik } from './haptik';
import { holeEntwurf, merkeEntwurf } from './sprechhilfe-entwurf';
import { aufStartLegen } from './sprechhilfe-auf-start';

/**
 * Schreiben-Seite: Nachrichtenpult oben, darunter vier Kacheln. Der geöffnete Bereich
 * steht im Hash, damit auch die Zurück-Taste des Geräts zu den Kacheln führt. Dazu Rückgängig, wenn eine Nachricht gelöscht oder ersetzt wird.
 */
export function schreibseite(root: HTMLElement, signal: AbortSignal, zeigeGross: (satz: string, von: HTMLElement) => void): void {
  const bereich = root.querySelector<HTMLElement>('[data-sh-schreiben]');
  const feld = bereich?.querySelector<HTMLTextAreaElement>('[data-sh-feld]');
  if (!bereich || !feld) return;

  const rueck = bereich.querySelector<HTMLElement>('[data-sh-schreib-rueck]');
  const modi = [...bereich.querySelectorAll<HTMLButtonElement>('[data-sh-modus]')];
  const tafeln = [...root.querySelectorAll<HTMLElement>('[data-sh-tafel]')];
  const wahl = bereich.querySelector<HTMLElement>('[data-sh-wahl]');
  const pult = feld.closest<HTMLElement>('.sh-nachricht-pult');
  const zeile = bereich.querySelector<HTMLElement>('[data-sh-bereichszeile]');
  const zeilenName = zeile?.querySelector<HTMLElement>('[data-sh-bereichsname]');
  let offen = '';
  let geleert: string | null = null;

  const ansEnde = () => {
    feld.scrollTop = feld.scrollHeight;
  };

  const zeigeRueck = (sichtbar: boolean) => {
    if (rueck) rueck.hidden = !sichtbar;
  };

  const aufStart = aufStartLegen(bereich, feld, signal);
  const ladeEntwurf = () => {
    feld.value = holeEntwurf() ?? feld.value;
    aufStart();
  };
  ladeEntwurf();
  window.addEventListener('pageshow', ladeEntwurf, { signal });
  window.addEventListener('pagehide', () => merkeEntwurf(feld.value), { signal });

  const anfaenge = [...bereich.querySelectorAll<HTMLElement>('.sh-anfang')];

  const zeigeBereich = () => {
    const hash = location.hash.slice(1);
    const [teil, nummer] = hash.split('-');
    const name = tafeln.some((t) => t.dataset.shTafel === teil) ? teil : '';
    const anfang = name === 'satzanfang' ? anfaenge[Number(nummer) - 1] : undefined;
    const stand = anfang ? `${name}-${nummer}` : name;
    if (stand === offen) return;
    const vorher = offen;
    offen = stand;
    for (const t of tafeln) t.hidden = t.dataset.shTafel !== name;
    for (const a of anfaenge) {
      a.hidden = anfang !== undefined && a !== anfang;
      a.querySelector<HTMLElement>('[data-sh-anfang-auf]')!.hidden = a === anfang;
      a.querySelector<HTMLElement>('.sh-saetze')!.hidden = a !== anfang;
    }
    if (wahl) wahl.hidden = name !== '';
    if (pult) pult.hidden = name === 'verlauf';
    const tafel = tafeln.find((t) => t.dataset.shTafel === name);
    if (zeile) zeile.hidden = name === '';
    if (zeilenName) {
      zeilenName.textContent = (anfang ? anfang.querySelector('[data-sh-anfang-auf]')?.textContent?.trim() : tafel?.getAttribute('aria-label')) ?? '';
    }
    window.scrollTo?.(0, 0);
    const verlassen = vorher.startsWith('satzanfang-') && stand === 'satzanfang' ? anfaenge[Number(vorher.split('-')[1]) - 1] : undefined;
    const ziel = verlassen?.querySelector<HTMLElement>('[data-sh-anfang-auf]') ?? tafel ?? modi.find((m) => m.dataset.shModus === vorher.split('-')[0]);
    ziel?.focus({ preventScroll: true });
  };

  const oeffne = (hash: string) => {
    history.pushState({ shBereich: true }, '', `#${hash}`);
    zeigeBereich();
  };
  zeigeBereich();
  window.addEventListener('popstate', zeigeBereich, { signal });
  window.addEventListener('hashchange', zeigeBereich, { signal });

  const leer = bereich.querySelector<HTMLElement>('[data-sh-leer]');
  feld.addEventListener(
    'input',
    () => {
      if (leer) leer.hidden = true;
      geleert = null;
      zeigeRueck(false);
    },
    { signal },
  );

  root.addEventListener(
    'click',
    (e) => {
      const ziel = e.target as HTMLElement;
      const modus = ziel.closest<HTMLElement>('[data-sh-modus]');
      if (modus?.dataset.shModus) {
        oeffne(modus.dataset.shModus);
        return;
      }
      const auf = ziel.closest('[data-sh-anfang-auf]');
      const nummer = anfaenge.findIndex((a) => a === auf?.parentElement) + 1;
      if (nummer > 0) {
        oeffne(`satzanfang-${nummer}`);
        return;
      }
      if (ziel.closest('[data-sh-schreib-zurueck]')) {
        if (history.state?.shBereich) {
          history.back();
          return;
        }
        history.replaceState(null, '', location.pathname + location.search + (offen.startsWith('satzanfang-') ? '#satzanfang' : ''));
        zeigeBereich();
        return;
      }
      const taste = ziel.closest<HTMLElement>('[data-sh-taste]');
      if (taste) {
        haptik('leicht');
        geleert = null;
        zeigeRueck(false);
        feld.value = anhaengen(feld.value, taste.dataset.shTaste ?? '');
        ansEnde();
        return;
      }
      if (ziel.closest('[data-sh-zeichen-zurueck]')) {
        haptik('leicht');
        geleert = null;
        zeigeRueck(false);
        feld.value = loescheLetztes(feld.value);
        return;
      }
      if (ziel.closest('[data-sh-leeren]')) {
        haptik('mittel');
        if (feld.value.trim().length > 0) {
          geleert = feld.value;
          zeigeRueck(true);
        }
        feld.value = '';
        feld.focus();
        return;
      }
      if (ziel.closest('[data-sh-schreib-rueck-knopf]') && geleert !== null) {
        feld.value = geleert;
        geleert = null;
        zeigeRueck(false);
        feld.focus();
        return;
      }
      const zeigen = ziel.closest<HTMLElement>('[data-sh-zeigen]');
      if (zeigen) {
        const text = bereiteZumZeigen(feld.value);
        if (!text) {
          haptik('warnung');
          if (leer) leer.hidden = false;
          feld.focus();
          return;
        }
        geleert = null;
        zeigeRueck(false);
        if (leer) leer.hidden = true;
        feld.value = text;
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
        feld.focus();
        feld.scrollIntoView?.({ block: 'center' });
      }
    },
    { signal },
  );
  // Nach dem Delegaten oben, weil Tasten und Satzanfänge den Text ohne „input“ ändern.
  root.addEventListener('click', aufStart, { signal });
  feld.addEventListener('input', aufStart, { signal });
}
