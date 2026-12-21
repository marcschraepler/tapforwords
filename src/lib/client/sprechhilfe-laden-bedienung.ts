import { fuelle } from './sprechhilfe-texte';
import { aktiveStimme, liegtAufGeraet, pruefeGeladen } from './sprechhilfe-sprechen';
import { verzeichnis } from './sprechhilfe-audio';
import { bereinigeWaisen, entferne, ladeStimme } from './sprechhilfe-laden';
import type { Geschlecht } from '../sprechhilfe-stimme';

interface Texte {
  fest: string;
  offen: string;
  knopf: Record<Geschlecht, string>;
  laeuft: string;
  abbrechen: string;
  fertig: string;
  entfernen: string;
  fehler: string;
}

/** One sentence and one button below the voice choice; returns the function that redraws both. */
export function stimmeLaden(block: HTMLElement, signal: AbortSignal): () => void {
  const feld = block.querySelector<HTMLElement>('[data-sh-laden]');
  const satz = feld?.querySelector<HTMLElement>('[data-sh-laden-text]');
  const balken = feld?.querySelector<HTMLProgressElement>('[data-sh-laden-balken]');
  const knopf = feld?.querySelector<HTMLButtonElement>('[data-sh-laden-knopf]');
  if (!feld || !satz || !knopf) return () => undefined;
  const t = JSON.parse(feld.dataset.texte ?? '{}') as Texte;
  let laeuft: { art: Geschlecht; prozent: number; abbruch: AbortController } | null = null;
  let gescheitert: Geschlecht | null = null;

  const gewaehlt = (): Geschlecht | null => (['w', 'm'] as const).find((a) => aktiveStimme() === `sprechhilfe:${a}`) ?? null;

  const setze = (text: string, aufschrift: string | null, leise = false, prozent: number | null = null) => {
    if (satz.textContent !== text) satz.textContent = text;
    if (balken) {
      balken.hidden = prozent === null;
      if (prozent !== null) balken.value = prozent;
    }
    knopf.hidden = aufschrift === null;
    knopf.textContent = aufschrift ?? '';
    knopf.toggleAttribute('data-leise', leise);
  };

  const zeige = () => {
    const art = gewaehlt();
    const mb = art ? verzeichnis()?.laden[art] : undefined;
    if (laeuft) setze(fuelle(t.laeuft, { prozent: String(laeuft.prozent) }), t.abbrechen, false, laeuft.prozent);
    else if (!art) setze('', null);
    else if (mb === undefined) setze(t.fest, null);
    else if (gescheitert === art) setze(t.fehler, fuelle(t.knopf[art], { mb: String(mb) }));
    else if (liegtAufGeraet(art)) setze(t.fertig, t.entfernen, true);
    else setze(t.offen, fuelle(t.knopf[art], { mb: String(mb) }));
  };

  const lade = async (art: Geschlecht) => {
    const sprache = verzeichnis()?.sprache;
    if (!sprache) return;
    const abbruch = new AbortController();
    laeuft = { art, prozent: 0, abbruch };
    zeige();
    try {
      await ladeStimme(sprache, art, (prozent) => {
        if (laeuft) laeuft.prozent = prozent;
        zeige();
      }, abbruch.signal);
    } catch {
      if (!abbruch.signal.aborted) gescheitert = art;
    }
    laeuft = null;
    await pruefeGeladen();
    zeige();
  };

  knopf.addEventListener(
    'click',
    () => {
      if (laeuft) {
        laeuft.abbruch.abort();
        return;
      }
      const art = gewaehlt();
      const sprache = verzeichnis()?.sprache;
      if (!art || !sprache) return;
      if (liegtAufGeraet(art)) {
        knopf.disabled = true;
        void entferne(sprache, art)
          .then(pruefeGeladen)
          .finally(() => {
            knopf.disabled = false;
            zeige();
          });
      } else {
        gescheitert = null;
        void lade(art);
      }
    },
    { signal },
  );
  signal.addEventListener('abort', () => laeuft?.abbruch.abort());
  const startSprache = verzeichnis()?.sprache;
  void (startSprache ? bereinigeWaisen(startSprache) : Promise.resolve())
    .catch(() => {})
    .then(pruefeGeladen)
    .then(zeige);
  return () => {
    gescheitert = null;
    zeige();
  };
}
