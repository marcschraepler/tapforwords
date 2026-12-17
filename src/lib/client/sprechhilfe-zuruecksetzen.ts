import { ladeOrdnung, PHRASES, START, TAFEL, ZURUECK_EIGENES } from '../sprechhilfe-ordnung';
import { ladeEigene } from '../sprechhilfe-saetze';
import { ladeStandardAenderungen } from './sprechhilfe-bestand';
import { alleFotos, loescheAlleFotos, type Foto } from './sprechhilfe-fotos';
import { entferne, lies, schreibe, STORAGE_KEYS } from './sprechhilfe-speicher';
import { fuelle, mengen, seitenTexte } from './sprechhilfe-texte';

/** Ein zittriger Doppeltipp auf den roten Einstieg darf nicht gleich löschen. */
const SPERRE_MS = 800;

/** „Zurücksetzen“: Eigenes löschen erst nach Bestätigung, nur sichtbar, wenn es etwas zu löschen gibt. */
export function zuruecksetzen(root: HTMLElement, signal: AbortSignal): void {
  const box = root.querySelector<HTMLElement>('[data-sh-reset]');
  if (!box) return;
  const el = <T extends HTMLElement = HTMLElement>(s: string) => box.querySelector<T>(s)!;
  const wahl = el('[data-sh-reset-wahl]');
  const frage = el('[data-sh-reset-bestaetigen]');
  const meldung = el('[data-sh-reset-meldung]');
  const eigenes = el<HTMLButtonElement>('[data-sh-reset-eigenes]');
  const bestand = el('[data-sh-reset-bestand]');
  const leerText = el('[data-sh-reset-leer]');
  const { t, sprache } = seitenTexte();
  let fotos: Foto[] = [];
  let fotosUnklar = false;
  let gefragtUm = 0;

  const zahlen = () => {
    const n = ladeEigene(lies(STORAGE_KEYS.SPRECHHILFE_SAETZE)).length;
    const m = fotos.length;
    return { n, m, ...mengen(t, n, m, sprache) };
  };

  /** Reste ohne eigene Anzeige: ein begonnener Text oder die Karte einer früheren Fassung. */
  const hatRest = (k: string) => {
    try {
      return Boolean(lies(k) || sessionStorage.getItem(k));
    } catch {
      return false;
    }
  };

  const zeigeBestand = async () => {
    fotosUnklar = false;
    fotos = await alleFotos().catch(() => {
      fotosUnklar = typeof indexedDB !== 'undefined';
      return [];
    });
    const z = zahlen();
    const karte = lies(STORAGE_KEYS.SPRECHHILFE_KARTE) !== null;
    const inhalt = z.n > 0 || z.m > 0 || karte;
    const rest = [STORAGE_KEYS.SPRECHHILFE_ENTWURF, STORAGE_KEYS.SPRECHHILFE_NEUER_SATZ, STORAGE_KEYS.KOMMUNIKATIONSKARTE].some(hatRest);
    const leer = !inhalt && !rest && !fotosUnklar && Object.keys(ladeStandardAenderungen()).length === 0;
    eigenes.hidden = leer;
    leerText.hidden = !leer;
    eigenes.disabled = leer;
    bestand.textContent = !inhalt || fotosUnklar ? '' : [fuelle(t.bestand, z), karte ? t.bestandKarte : ''].filter(Boolean).join(' ');
  };

  const melde = (text: string) => {
    el('[data-sh-reset-text]').textContent = text;
    meldung.hidden = false;
    meldung.scrollIntoView?.({ block: 'nearest' });
  };

  const zurWahl = () => {
    frage.hidden = true;
    wahl.hidden = false;
  };

  eigenes.addEventListener(
    'click',
    () => {
      const z = zahlen();
      el('[data-sh-reset-saetze]').textContent = String(z.n);
      el('[data-sh-reset-fotos]').textContent = fotosUnklar ? '?' : String(z.m);
      meldung.hidden = true;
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
      const eigen = (k: string) => /^[sf]:/.test(k);
      let geaendert = false;
      for (const seite of [START, PHRASES, TAFEL]) {
        if (!ordnung[seite]) continue;
        const { r, aus, ein } = ordnung[seite];
        const ohne = (liste: string[]) => liste.filter((k) => !eigen(k));
        ordnung[seite] = { r: ohne(r), aus: ohne(aus), ...(ein && { ein: ohne(ein) }) };
        geaendert = true;
      }
      if (geaendert) schreibe(STORAGE_KEYS.SPRECHHILFE_ORDNUNG, JSON.stringify(ordnung));
      let text = t.eigenesWeg;
      // Auch bei unlesbarem Speicher löschen: Die Anzahl 0 heißt dann nicht, dass nichts da ist.
      if (fotos.length > 0 || typeof indexedDB !== 'undefined') await loescheAlleFotos().catch(() => (text = t.eigenesFehler));
      window.dispatchEvent(new Event('sh-alles-geloescht'));
      zurWahl();
      await zeigeBestand();
      melde(text);
      meldung.focus();
    },
    { signal },
  );

  window.addEventListener('pageshow', (e) => e.persisted && void zeigeBestand(), { signal });
  root.addEventListener('sh-meine-neu', () => void zeigeBestand(), { signal });
  void zeigeBestand();
}
