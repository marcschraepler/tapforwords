import { normalisiereBeschreibung, pruefeWort, WORTLISTE_MAX } from '../sprechhilfe-wortfinden';

const ZEITGRENZE_MS = 10_000;

export interface WortInternSuche {
  suche(): Promise<void>;
  /** Eine geänderte Beschreibung macht die gezeigten Vorschläge ungültig. */
  pruefeAenderung(wert: string): void;
  zuruecksetzen(): void;
}

interface Optionen {
  tafel: HTMLElement;
  setzeStatus(text: string): void;
  waehle(wort: string): void;
  signal: AbortSignal;
  abrufen?: typeof fetch;
}

/**
 * Wortsuche über die eigene Funktion `/api/wort`. Beschreibung und Wörter leben nur in diesem Speicher der Ansicht:
 * nicht im Storage, nicht in der Adresse, nicht in der Statistik. Nichts wird automatisch gesprochen, gespeichert oder weitergeleitet.
 */
export function erzeugeWortInternSuche({ tafel, setzeStatus, waehle, signal, abrufen = (...a) => fetch(...a) }: Optionen): WortInternSuche | null {
  const feld = tafel.querySelector<HTMLTextAreaElement>('[data-sh-wort-feld]');
  const block = tafel.querySelector<HTMLElement>('[data-sh-wort-vorschlaege]');
  const titel = tafel.querySelector<HTMLElement>('[data-sh-wort-vorschlaege-titel]');
  const liste = tafel.querySelector<HTMLElement>('[data-sh-wort-vorschlaege-liste]');
  if (!feld || !block || !titel || !liste) return null;
  const extern = tafel.querySelector<HTMLElement>('[data-sh-wort-extern-block]');
  const d = tafel.dataset;

  let lauf = 0;
  let abbruch: AbortController | null = null;
  let laeuft = false;
  let gesucht = '';

  const leere = () => {
    liste.replaceChildren();
    block.hidden = true;
    if (extern) extern.hidden = true;
  };

  const zuruecksetzen = () => {
    lauf++;
    abbruch?.abort();
    abbruch = null;
    laeuft = false;
    gesucht = '';
    leere();
  };

  const zeige = (woerter: string[]) => {
    liste.replaceChildren(
      ...woerter.map((wort) => {
        const knopf = document.createElement('button');
        knopf.type = 'button';
        knopf.className = 'sh-knopf-haupt sh-wort-knopf sh-wort-vorschlag';
        knopf.dataset.shWortVorschlag = '';
        knopf.textContent = wort;
        return knopf;
      }),
    );
    block.hidden = woerter.length === 0;
    if (extern) extern.hidden = false;
    if (woerter.length > 0) {
      titel.focus({ preventScroll: true });
      block.scrollIntoView?.({ block: 'nearest' });
    }
  };

  liste.addEventListener(
    'click',
    (e) => {
      const knopf = (e.target as HTMLElement).closest<HTMLElement>('[data-sh-wort-vorschlag]');
      const wort = knopf?.textContent ? pruefeWort(knopf.textContent) : null;
      if (wort) waehle(wort);
    },
    { signal },
  );
  signal.addEventListener('abort', () => abbruch?.abort(), { once: true });

  const suche = async () => {
    const beschreibung = normalisiereBeschreibung(feld.value);
    if (!beschreibung || laeuft) return;
    zuruecksetzen();
    laeuft = true;
    gesucht = beschreibung;
    const meiner = lauf;
    const steuerung = new AbortController();
    abbruch = steuerung;
    const zeitgeber = setTimeout(() => steuerung.abort(), ZEITGRENZE_MS);
    setzeStatus(d.shWortSucht ?? '');
    try {
      const antwort = await abrufen('/api/wort', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sprache: d.shWortSprache, beschreibung }),
        cache: 'no-store',
        signal: steuerung.signal,
      });
      if (meiner !== lauf) return;
      if (!antwort.ok) throw new Error('status');
      const daten = (await antwort.json()) as { woerter?: unknown };
      if (meiner !== lauf) return;
      const woerter = (Array.isArray(daten.woerter) ? daten.woerter : [])
        .map((w) => (typeof w === 'string' ? pruefeWort(w) : null))
        .filter((w): w is string => w !== null)
        .slice(0, WORTLISTE_MAX);
      laeuft = false;
      zeige(woerter);
      setzeStatus(woerter.length === 0 ? (d.shWortKein ?? '') : '');
    } catch {
      if (meiner !== lauf) return;
      laeuft = false;
      zeige([]);
      setzeStatus(d.shWortFehlerIntern ?? '');
    } finally {
      clearTimeout(zeitgeber);
    }
  };

  return {
    suche,
    zuruecksetzen,
    pruefeAenderung(wert) {
      if (gesucht !== '' && normalisiereBeschreibung(wert) !== gesucht) zuruecksetzen();
    },
  };
}
