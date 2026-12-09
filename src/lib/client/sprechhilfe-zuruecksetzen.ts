import { ladeOrdnung, START, ZURUECK_EIGENES, ZURUECK_EINSTELLUNGEN } from '../sprechhilfe-ordnung';
import { ladeEigene } from '../sprechhilfe-saetze';
import { zeigeAnsicht } from './sprechhilfe-ansicht';
import { alleFotos, loescheAlleFotos, type Foto } from './sprechhilfe-fotos';
import { entferne, lies, schreibe, STORAGE_KEYS } from './sprechhilfe-speicher';
import { fuelle, mengen, seitenTexte } from './sprechhilfe-texte';

/** Ein zittriger Doppeltipp auf den roten Einstieg darf nicht gleich löschen. */
const SPERRE_MS = 800;

/** Einstellungen „Zurücksetzen“: Ordnung und Einstellungen sofort mit Rückgängig, Eigenes erst nach Bestätigung. */
export function zuruecksetzen(root: HTMLElement, signal: AbortSignal): void {
  const box = root.querySelector<HTMLElement>('[data-sh-reset]');
  if (!box) return;
  const el = <T extends HTMLElement = HTMLElement>(s: string) => box.querySelector<T>(s)!;
  const wahl = el('[data-sh-reset-wahl]');
  const frage = el('[data-sh-reset-bestaetigen]');
  const meldung = el('[data-sh-reset-meldung]');
  const rueck = el('[data-sh-reset-rueck]');
  const eigenes = el<HTMLButtonElement>('[data-sh-reset-eigenes]');
  const bestand = el('[data-sh-reset-bestand]');
  const { t } = seitenTexte();
  let alt: [string, string | null][] = [];
  let fotos: Foto[] = [];
  let gefragtUm = 0;

  const zahlen = () => {
    const n = ladeEigene(lies(STORAGE_KEYS.SPRECHHILFE_SAETZE)).length;
    const m = fotos.length;
    return { n, m, ...mengen(t, n, m) };
  };

  const zeigeBestand = async () => {
    fotos = await alleFotos().catch(() => []);
    const z = zahlen();
    const karte = lies(STORAGE_KEYS.SPRECHHILFE_KARTE) !== null;
    const leer = z.n === 0 && z.m === 0 && !karte;
    eigenes.disabled = leer;
    bestand.textContent = leer ? (bestand.dataset.nichts ?? '') : [fuelle(t.bestand, z), karte ? t.bestandKarte : ''].filter(Boolean).join(' ');
  };

  const melde = (text: string, mitRueck: boolean) => {
    el('[data-sh-reset-text]').textContent = text;
    rueck.hidden = !mitRueck;
    meldung.hidden = false;
    meldung.scrollIntoView?.({ block: 'nearest' });
  };

  const zurWahl = () => {
    frage.hidden = true;
    wahl.hidden = false;
  };

  const setzeZurueck = (schluessel: readonly string[], text: string) => {
    alt = schluessel.map((k) => [k, lies(k)]);
    schluessel.forEach(entferne);
    zeigeAnsicht(root, lies(STORAGE_KEYS.SPRECHHILFE_ANSICHT) === 'liste');
    melde(text, true);
  };

  const ordnungFrage = el('[data-sh-reset-ordnung-frage]');
  const schliesseOrdnungFrage = () => {
    ordnungFrage.hidden = true;
    el('[data-sh-reset-ordnung]').focus();
  };
  el('[data-sh-reset-ordnung]').addEventListener(
    'click',
    () => {
      meldung.hidden = true;
      ordnungFrage.hidden = false;
      el('[data-sh-reset-ordnung-nein]').focus();
    },
    { signal },
  );
  el('[data-sh-reset-ordnung-nein]').addEventListener('click', schliesseOrdnungFrage, { signal });
  el('[data-sh-reset-ordnung-ja]').addEventListener(
    'click',
    () => {
      schliesseOrdnungFrage();
      setzeZurueck([STORAGE_KEYS.SPRECHHILFE_ORDNUNG], t.ordnungZurueck);
    },
    { signal },
  );
  el('[data-sh-reset-einstellungen]').addEventListener(
    'click',
    () => {
      ordnungFrage.hidden = true;
      setzeZurueck(ZURUECK_EINSTELLUNGEN, t.einstellungenZurueck);
    },
    { signal },
  );

  rueck.addEventListener(
    'click',
    () => {
      alt.forEach(([k, wert]) => wert !== null && schreibe(k, wert));
      alt = [];
      zeigeAnsicht(root, lies(STORAGE_KEYS.SPRECHHILFE_ANSICHT) === 'liste');
      meldung.hidden = true;
    },
    { signal },
  );

  eigenes.addEventListener(
    'click',
    () => {
      const z = zahlen();
      el('[data-sh-reset-saetze]').textContent = String(z.n);
      el('[data-sh-reset-fotos]').textContent = String(z.m);
      meldung.hidden = true;
      ordnungFrage.hidden = true;
      wahl.hidden = true;
      frage.hidden = false;
      gefragtUm = Date.now();
      el('[data-sh-reset-titel]').focus();
    },
    { signal },
  );

  el('[data-sh-reset-behalten]').addEventListener(
    'click',
    () => {
      zurWahl();
      eigenes.focus();
    },
    { signal },
  );

  el('[data-sh-reset-loeschen]').addEventListener(
    'click',
    async () => {
      if (Date.now() - gefragtUm < SPERRE_MS) return;
      ZURUECK_EIGENES.forEach((k) => {
        entferne(k);
        try {
          sessionStorage.removeItem(k);
        } catch {
          /* ohne Sitzungsspeicher gibt es keinen Entwurf */
        }
      });
      const ordnung = ladeOrdnung(lies(STORAGE_KEYS.SPRECHHILFE_ORDNUNG));
      if (ordnung[START]) {
        const eigen = (k: string) => /^[sf]:/.test(k);
        ordnung[START] = { r: ordnung[START].r.filter((k) => !eigen(k)), aus: ordnung[START].aus.filter((k) => !eigen(k)) };
        schreibe(STORAGE_KEYS.SPRECHHILFE_ORDNUNG, JSON.stringify(ordnung));
      }
      let text = t.eigenesWeg;
      if (fotos.length > 0) await loescheAlleFotos().catch(() => (text = t.eigenesFehler));
      alt = [];
      zurWahl();
      await zeigeBestand();
      melde(text, false);
      el('[data-sh-reset-ordnung]').focus();
    },
    { signal },
  );

  window.addEventListener('pageshow', (e) => e.persisted && void zeigeBestand(), { signal });
  root.addEventListener('sh-meine-neu', () => void zeigeBestand(), { signal });
  void zeigeBestand();
}
