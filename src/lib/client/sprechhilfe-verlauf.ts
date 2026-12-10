import { ladeVerlauf, merkeVerlauf, type VerlaufEintrag } from '../sprechhilfe-schreiben';
import { lies, schreibe, STORAGE_KEYS } from './sprechhilfe-speicher';

const VORSCHAU_MAX = 3;
const SPEAKER_SVG =
  '<svg class="sh-verlauf-ton" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M163.51,24.81a12,12,0,0,0-12.42,1.33L79.88,80H36A20,20,0,0,0,16,100v56a20,20,0,0,0,20,20H79.88l71.21,53.86A12,12,0,0,0,168,220V36A12,12,0,0,0,163.51,24.81ZM40,104H72v48H40Zm104,91.85-48-36.3V96.45l48-36.3Zm58.85-103.5a12,12,0,0,1,0,17,36.22,36.22,0,0,1,0,37.3,12,12,0,1,1-17-17,12.16,12.16,0,0,0,0-17,12,12,0,0,1,0-17A12,12,0,0,1,202.85,92.35Zm28.29-28.29a76.19,76.19,0,0,1,0,127.88,12,12,0,1,1-17-17,52.16,52.16,0,0,0,0-93.92,12,12,0,1,1,17-17Z"/></svg>';

/** „Zuletzt verwendet“: die letzten Aussagen direkt am Einstieg (max. 3) sowie als vollständige Liste. */

export const merkeImVerlauf = (satz: string, sprache?: VerlaufEintrag['sprache']): void => {
  schreibe(STORAGE_KEYS.SPRECHHILFE_VERLAUF, JSON.stringify(merkeVerlauf(ladeVerlauf(lies(STORAGE_KEYS.SPRECHHILFE_VERLAUF)), satz, sprache)));
};

function eintragZeile({ satz, sprache }: VerlaufEintrag): HTMLLIElement {
  const li = document.createElement('li');
  const knopf = document.createElement('button');
  knopf.type = 'button';
  knopf.className = 'sh-verlauf-zeile';
  knopf.dataset.satz = satz;
  if (sprache) {
    knopf.dataset.shSatzSprache = sprache;
    knopf.lang = sprache;
  }
  const text = document.createElement('span');
  text.textContent = satz;
  knopf.append(text);
  knopf.insertAdjacentHTML('beforeend', SPEAKER_SVG);
  li.append(knopf);
  return li;
}

/** Gibt die Aktualisierung zurück, die nach jedem Zeigen aufzurufen ist. */
export function verlaufAnzeige(root: HTMLElement, signal: AbortSignal): () => void {
  const bereich = root.querySelector<HTMLElement>('[data-sh-verlauf]');
  const vorschau = bereich?.querySelector<HTMLElement>('[data-sh-verlauf-vorschau]');
  const kurz = bereich?.querySelector<HTMLElement>('[data-sh-verlauf-kurz]');
  const kurzBox = bereich?.querySelector<HTMLElement>('[data-sh-verlauf-kurz-box]');
  const alleKnopf = bereich?.querySelector<HTMLElement>('[data-sh-verlauf-alle]');
  const alleText = bereich?.querySelector<HTMLElement>('[data-sh-verlauf-alle-text]');
  const rueckVorschau = bereich?.querySelector<HTMLElement>('[data-sh-verlauf-rueck]');

  const liste = bereich?.querySelector<HTMLElement>('[data-sh-verlauf-liste]');
  const leer = bereich?.querySelector<HTMLElement>('[data-sh-verlauf-leer]');
  const inhalt = bereich?.querySelector<HTMLElement>('[data-sh-verlauf-inhalt]');
  const rueckVoll = bereich?.querySelector<HTMLElement>('[data-sh-verlauf-rueck-voll]');
  if (!bereich) return () => undefined;

  const aktuell = () => ladeVerlauf(lies(STORAGE_KEYS.SPRECHHILFE_VERLAUF));
  let geloescht: VerlaufEintrag[] | null = null;

  const zeichne = () => {
    const eintraege = aktuell();
    const hatRueck = Boolean(geloescht?.length && eintraege.length === 0);

    if (vorschau && kurz) {
      vorschau.hidden = eintraege.length === 0 && !hatRueck;
      if (kurzBox) kurzBox.hidden = eintraege.length === 0;
      if (rueckVorschau) rueckVorschau.hidden = !hatRueck;
      const vorschauLeeren = vorschau.querySelector<HTMLElement>('[data-sh-verlauf-leeren]');
      if (vorschauLeeren) vorschauLeeren.hidden = eintraege.length === 0;
      kurz.replaceChildren(...eintraege.slice(0, VORSCHAU_MAX).map(eintragZeile));
      if (alleKnopf && alleText) {
        const mehr = eintraege.length > VORSCHAU_MAX;
        alleKnopf.hidden = !mehr;
        alleText.textContent = mehr ? (alleKnopf.dataset.shVorlage ?? '').replace('{n}', String(eintraege.length)) : '';
      }
    }

    if (liste && leer && inhalt) {
      leer.hidden = eintraege.length > 0 || hatRueck;
      inhalt.hidden = eintraege.length === 0;
      if (rueckVoll) rueckVoll.hidden = !hatRueck;
      liste.replaceChildren(...eintraege.map(eintragZeile));
    }
  };

  bereich.addEventListener(
    'click',
    (e) => {
      const ziel = e.target as HTMLElement;
      if (ziel.closest('[data-sh-verlauf-leeren]')) {
        geloescht = aktuell();
        schreibe(STORAGE_KEYS.SPRECHHILFE_VERLAUF, '[]');
        zeichne();
        return;
      }
      if (ziel.closest('[data-sh-verlauf-rueck-knopf]') && geloescht) {
        schreibe(STORAGE_KEYS.SPRECHHILFE_VERLAUF, JSON.stringify(geloescht));
        geloescht = null;
        zeichne();
      }
    },
    { signal },
  );

  zeichne();
  return zeichne;
}
