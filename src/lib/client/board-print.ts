import { tileImage } from '../images';
import { photoUid, sentenceUid } from '../order';
import { loadCustom, loadSentenceImages } from '../sentences';
import { buildPrint, type PrintPhoto, type PrintTile, type PrintSource } from '../board-print';
import { createScaleSpan, loadDefaultChanges, loadBoardOrDefault } from './inventory';
import { allPhotos, type Photo } from './photos';
import { observeInventory, read, STORAGE_KEYS } from './storage';
import { pageTexts } from './texts';

/** Without this limit „Drucken“ would stay disabled forever with a stalled picture. */
const WAIT_MS = 5000;

/** „Kommunikationstafel drucken“: builds the sheet in the browser from the person's own inventory; nothing is uploaded or cached. */
export function boardPrint(root: HTMLElement, signal: AbortSignal): void {
  const box = root.querySelector<HTMLElement>('[data-app-board-print]');
  const data = document.getElementById('app-print-data');
  if (!box || !data) return;
  const tiles = box.querySelector<HTMLElement>('[data-default-tiles]')!;
  const button = box.querySelector<HTMLElement>('[data-app-print]')!;
  const notice = box.querySelector<HTMLElement>('[data-default-personal]')!;
  const photoMessage = box.querySelector<HTMLElement>('[data-default-photos]')!;
  const bundled = JSON.parse(data.textContent ?? '{}') as Record<string, PrintSource>;
  const { t } = pageTexts();
  let urls: string[] = [];
  let run = 0;

  const release = () => {
    urls.forEach((u) => URL.revokeObjectURL(u));
    urls = [];
  };

  const field = (k: PrintTile, photoUrl?: string): HTMLElement => {
    const el = document.createElement('div');
    el.className = 'std-feld';
    if (photoUrl) el.append(Object.assign(document.createElement('img'), { src: photoUrl, alt: '', loading: 'eager' }));
    else if (k.bild) el.append(Object.assign(document.createElement('img'), { src: tileImage(k.bild), alt: '', loading: 'eager' }));
    else if (k.level !== undefined) el.append(createScaleSpan(k.level));
    if (k.wort) el.append(Object.assign(document.createElement('strong'), { textContent: k.wort }));
    if (k.satz) el.append(Object.assign(document.createElement('span'), { textContent: k.satz }));
    return el;
  };

  const draw = async () => {
    const mein = ++run;
    button.setAttribute('aria-disabled', 'true');
    release();
    photoMessage.hidden = true;
    let photos: Photo[] = [];
    try {
      photos = await allPhotos();
    } catch {
      if (typeof indexedDB !== 'undefined') {
        photoMessage.textContent = t.photosLocked;
        photoMessage.hidden = false;
      }
    }
    if (signal.aborted || mein !== run) return;
    const sentences = loadCustom(read(STORAGE_KEYS.SENTENCES));
    const printPhotos: PrintPhoto[] = photos.map((f) => ({ uid: photoUid(f.id), text: f.text, ...(f.wort && { wort: f.wort }) }));
    const entry = loadBoardOrDefault([...sentences.map(sentenceUid), ...printPhotos.map((f) => f.uid)]);
    const { kacheln: list, personal } = buildPrint({
      bundled,
      eintrag: entry,
      saetze: sentences,
      satzbilder: loadSentenceImages(read(STORAGE_KEYS.SENTENCE_IMAGES)),
      fotos: printPhotos,
      changes: loadDefaultChanges(),
    });
    notice.hidden = !personal;
    const photoUrls = new Map(photos.map((f) => [photoUid(f.id), URL.createObjectURL(f.bild)]));
    urls = [...photoUrls.values()];
    const rows: HTMLElement[] = [];
    list.forEach((k, i) => {
      if (i % 3 === 0) rows.push(Object.assign(document.createElement('div'), { className: 'std-reihe' }));
      rows.at(-1)!.append(field(k, k.foto ? photoUrls.get(k.uid) : undefined));
    });
    tiles.replaceChildren(...rows);
    const images = [...tiles.querySelectorAll('img')];
    const loaded = Promise.all(
      images.map((b) =>
        b.decode().catch(() => {
          // A picture that does not load is dropped; word and phrase remain.
          b.remove();
        }),
      ),
    );
    await Promise.race([loaded, new Promise((r) => setTimeout(r, WAIT_MS))]);
    if (signal.aborted || mein !== run) return;
    button.setAttribute('aria-disabled', 'false');
  };

  signal.addEventListener('abort', release);
  // A second tab must not print an old board.
  observeInventory(signal, () => void draw());
  window.addEventListener('pageshow', (e) => e.persisted && void draw(), { signal });
  void draw();
}
