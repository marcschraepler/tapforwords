import { kachelbild } from '../sprechhilfe-bilder';
import { fotoKennung, satzKennung } from '../sprechhilfe-ordnung';
import { ladeEigene, ladeSatzbilder } from '../sprechhilfe-saetze';
import { baueDruck, type DruckFoto, type DruckKachel, type DruckQuelle } from '../sprechhilfe-tafel-druck';
import { erstelleSkalaSpan, ladeStandardAenderungen, ladeTafelOderStandard } from './sprechhilfe-bestand';
import { alleFotos, type Foto } from './sprechhilfe-fotos';
import { beobachteBestand, lies, STORAGE_KEYS } from './sprechhilfe-speicher';
import { seitenTexte } from './sprechhilfe-texte';

/** Ohne diese Grenze bliebe „Drucken“ bei einem hängenden Bild für immer gesperrt. */
const WARTE_MS = 5000;

/** „Kommunikationstafel drucken“: baut das Blatt im Browser aus dem eigenen Bestand; nichts wird hochgeladen oder zwischengespeichert. */
export function tafelDrucken(root: HTMLElement, signal: AbortSignal): void {
  const box = root.querySelector<HTMLElement>('[data-sh-tafel-druck]');
  const daten = document.getElementById('sh-druck-daten');
  if (!box || !daten) return;
  const kacheln = box.querySelector<HTMLElement>('[data-std-kacheln]')!;
  const knopf = box.querySelector<HTMLElement>('[data-sh-drucken]')!;
  const hinweis = box.querySelector<HTMLElement>('[data-std-persoenlich]')!;
  const fotoMeldung = box.querySelector<HTMLElement>('[data-std-fotos]')!;
  const mitgeliefert = JSON.parse(daten.textContent ?? '{}') as Record<string, DruckQuelle>;
  const { t } = seitenTexte();
  let urls: string[] = [];
  let lauf = 0;

  const gibFrei = () => {
    urls.forEach((u) => URL.revokeObjectURL(u));
    urls = [];
  };

  const feld = (k: DruckKachel, fotoUrl?: string): HTMLElement => {
    const el = document.createElement('div');
    el.className = 'std-feld';
    if (fotoUrl) el.append(Object.assign(document.createElement('img'), { src: fotoUrl, alt: '', loading: 'eager' }));
    else if (k.bild) el.append(Object.assign(document.createElement('img'), { src: kachelbild(k.bild), alt: '', loading: 'eager' }));
    else if (k.stufe !== undefined) el.append(erstelleSkalaSpan(k.stufe));
    if (k.wort) el.append(Object.assign(document.createElement('strong'), { textContent: k.wort }));
    if (k.satz) el.append(Object.assign(document.createElement('span'), { textContent: k.satz }));
    return el;
  };

  const zeichne = async () => {
    const mein = ++lauf;
    knopf.setAttribute('aria-disabled', 'true');
    gibFrei();
    fotoMeldung.hidden = true;
    let fotos: Foto[] = [];
    try {
      fotos = await alleFotos();
    } catch {
      if (typeof indexedDB !== 'undefined') {
        fotoMeldung.textContent = t.fotosGesperrt;
        fotoMeldung.hidden = false;
      }
    }
    if (signal.aborted || mein !== lauf) return;
    const saetze = ladeEigene(lies(STORAGE_KEYS.SPRECHHILFE_SAETZE));
    const druckFotos: DruckFoto[] = fotos.map((f) => ({ kennung: fotoKennung(f.id), text: f.text, ...(f.wort && { wort: f.wort }) }));
    const eintrag = ladeTafelOderStandard([...saetze.map(satzKennung), ...druckFotos.map((f) => f.kennung)]);
    const { kacheln: liste, persoenlich } = baueDruck({
      mitgeliefert,
      eintrag,
      saetze,
      satzbilder: ladeSatzbilder(lies(STORAGE_KEYS.SPRECHHILFE_SATZBILDER)),
      fotos: druckFotos,
      aenderungen: ladeStandardAenderungen(),
    });
    hinweis.hidden = !persoenlich;
    const fotoUrls = new Map(fotos.map((f) => [fotoKennung(f.id), URL.createObjectURL(f.bild)]));
    urls = [...fotoUrls.values()];
    const reihen: HTMLElement[] = [];
    liste.forEach((k, i) => {
      if (i % 3 === 0) reihen.push(Object.assign(document.createElement('div'), { className: 'std-reihe' }));
      reihen.at(-1)!.append(feld(k, k.foto ? fotoUrls.get(k.kennung) : undefined));
    });
    kacheln.replaceChildren(...reihen);
    const bilder = [...kacheln.querySelectorAll('img')];
    const geladen = Promise.all(
      bilder.map((b) =>
        b.decode().catch(() => {
          // Ein Bild, das nicht lädt, fällt weg; Wort und Satz bleiben.
          b.remove();
        }),
      ),
    );
    await Promise.race([geladen, new Promise((r) => setTimeout(r, WARTE_MS))]);
    if (signal.aborted || mein !== lauf) return;
    knopf.setAttribute('aria-disabled', 'false');
  };

  signal.addEventListener('abort', gibFrei);
  // Ein zweiter Tab darf keine alte Tafel drucken.
  beobachteBestand(signal, () => void zeichne());
  window.addEventListener('pageshow', (e) => e.persisted && void zeichne(), { signal });
  void zeichne();
}
