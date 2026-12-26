import { fileName } from '../backup';
import { tileImage } from '../images';
import { CUSTOM_MAX_COUNT } from '../limits';
import { photoUid, sentenceUid } from '../order';
import { PHOTO_MAX_COUNT } from '../photos';
import { imageFrom, loadCustom, loadSentenceImages } from '../sentences';
import { TILES_MAX_BYTES, buildTiles, readTiles, type SharedTile } from '../tile-share';
import type { TileShareTexts } from '../tile-share-texts';
import { saveNewSentence } from './custom-save';
import { asBlob, asDataUrl, iphone, partsOrLoad } from './files';
import { appendToBoard, createImageSvg } from './inventory';
import { allPhotos, refusesFiles, savePhoto } from './photos';
import { allRecordings, deleteRecording, saveRecording } from './recordings';
import { historyGuard } from './history-guard';
import { alignSheet, makeSheetClosable } from './sheet';
import { STORAGE_KEYS, read, staysStored, write } from './storage';
import { fill, pageTexts } from './texts';

const uidOf = (tile: SharedTile): string => (tile.photo ? photoUid(tile.photo.id) : sentenceUid(tile.text));

/** All own tiles of this device, photos first as on the board. `complete` is false if something could not be read. */
async function ownTiles(): Promise<{ tiles: SharedTile[]; complete: boolean }> {
  let complete = true;
  const unreadable = () => {
    complete = typeof indexedDB === 'undefined';
    return [];
  };
  const images = loadSentenceImages(read(STORAGE_KEYS.SENTENCE_IMAGES));
  const photos = await allPhotos().catch(unreadable);
  const recordings = new Map((await allRecordings().catch(unreadable)).map((r) => [r.uid, r.audio]));
  const tiles: SharedTile[] = [];
  const add = async (tile: SharedTile) => {
    const audio = recordings.get(uidOf(tile));
    try {
      tiles.push({ ...tile, ...(audio && { recording: await asDataUrl(audio) }) });
    } catch {
      complete = false;
      tiles.push(tile);
    }
  };
  for (const p of photos) {
    try {
      await add({ text: p.text, ...(p.wort && { word: p.wort }), photo: { id: p.id, created: p.erstellt, image: await asDataUrl(p.bild) } });
    } catch {
      complete = false;
    }
  }
  for (const text of loadCustom(read(STORAGE_KEYS.SENTENCES))) {
    const image = imageFrom(images, text);
    await add({ text, ...(image?.w && { word: image.w }), ...(image?.b && { symbol: image.b }) });
  }
  return { tiles, complete };
}

/** Appends the tiles at the end of the board. Nothing that is already there is changed, moved or replaced. */
export async function addTiles(tiles: readonly SharedTile[]): Promise<{ added: number; complete: boolean; filesFailed: boolean }> {
  let added = 0;
  let complete = true;
  let filesFailed = false;
  for (const tile of tiles) {
    const uid = uidOf(tile);
    const sentences = loadCustom(read(STORAGE_KEYS.SENTENCES));
    try {
      if (tile.photo) {
        const { id, created, image } = tile.photo;
        // Read again: the preview may be older than the photos, and saving replaces one with the same identifier.
        const photos = await allPhotos();
        if (photos.some((p) => p.id === id)) continue;
        if (photos.length >= PHOTO_MAX_COUNT) {
          complete = false;
          continue;
        }
        await savePhoto({ id, bild: asBlob(image), text: tile.text, erstellt: created, ...(tile.word && { wort: tile.word }) });
        if (!appendToBoard(uid)) complete = false;
      } else {
        if (saveNewSentence(tile.text, sentences) !== 'gespeichert') {
          complete = false;
          continue;
        }
        const images = loadSentenceImages(read(STORAGE_KEYS.SENTENCE_IMAGES));
        delete images[tile.text];
        if (tile.word || tile.symbol) images[tile.text] = { ...(tile.word && { w: tile.word }), ...(tile.symbol && { b: tile.symbol }) };
        if (!write(STORAGE_KEYS.SENTENCE_IMAGES, JSON.stringify(images))) complete = false;
      }
      added++;
    } catch {
      complete = false;
      filesFailed = true;
      continue;
    }
    try {
      if (tile.recording) await saveRecording(uid, asBlob(tile.recording));
      // One left over from a deleted tile must not speak for the new one.
      else await deleteRecording(uid);
    } catch {
      if (tile.recording) {
        complete = false;
        filesFailed = true;
      }
    }
  }
  if (added > 0) staysStored();
  return { added, complete, filesFailed };
}

/** Passing on and adding single tiles. Returns how to open a file, because “Load backup” may receive one as well. */
export function tileShare(root: HTMLElement, signal: AbortSignal): ((file: string) => Promise<boolean>) | undefined {
  const box = root.querySelector<HTMLElement>('[data-app-tileshare]');
  const sheet = root.querySelector<HTMLDialogElement>('[data-app-tileshare-sheet]');
  if (!box || !sheet) return undefined;
  const { t } = pageTexts();
  const s = JSON.parse(box.dataset.texts ?? '{}') as TileShareTexts;
  const symbols = new Set((box.dataset.symbols ?? '').split(' '));
  const el = <T extends HTMLElement>(name: string) => root.querySelector<T>(`[data-app-tileshare-${name}]`)!;
  const [message, choice, list, confirm, all, hint, title] = [el('message'), el<HTMLInputElement>('file'), el('list'), el<HTMLButtonElement>('confirm'), el<HTMLButtonElement>('all'), el('hint'), el('title')];

  /** `neutral`: nothing was done, so neither green nor red. */
  const notify = (text: string, kind: boolean | 'neutral' = false) => {
    message.textContent = text;
    message.classList.toggle('app-error', kind === true);
    message.classList.toggle('app-message', !kind);
    message.classList.toggle('app-neutral', kind === 'neutral');
    message.hidden = !text;
  };

  interface Row { tile: SharedTile; input: HTMLInputElement; note: HTMLElement; fixed: boolean }
  let rows: Row[] = [];
  let slots = { photos: 0, sentences: 0 };
  let mode: 'give' | 'add' = 'give';
  let damaged = false;
  let busy = false;
  let urls: string[] = [];
  let sound: HTMLAudioElement | undefined;
  const silence = () => {
    sound?.pause();
    sound = undefined;
  };
  const url = (data: string) => {
    const made = URL.createObjectURL(asBlob(data));
    urls.push(made);
    return made;
  };
  const kind = (r: Row) => (r.tile.photo ? 'photos' : 'sentences');
  const chosen = () => rows.filter((r) => r.input.checked);

  const update = () => {
    const taken = { photos: 0, sentences: 0 };
    chosen().forEach((r) => taken[kind(r)]++);
    for (const r of rows) {
      if (r.fixed) continue;
      const full = !r.input.checked && taken[kind(r)] >= slots[kind(r)];
      r.input.disabled = full;
      r.note.textContent = full ? s.full : '';
    }
    const n = chosen().length;
    confirm.setAttribute('aria-disabled', String(n === 0));
    confirm.textContent = `${mode === 'give' ? s.giveButton : s.addButton}${n > 0 ? ` (${n})` : ''}`;
    all.textContent = n > 0 && rows.every((r) => r.input.checked || r.input.disabled) ? s.none : s.all;
  };

  const span = (className: string, text: string) => Object.assign(document.createElement('span'), { className, textContent: text });
  const row = (tile: SharedTile, there: boolean): Row => {
    const li = document.createElement('li');
    const label = document.createElement('label');
    const input = Object.assign(document.createElement('input'), { type: 'checkbox', disabled: there });
    const picture = span('app-tileshare-picture', '');
    if (tile.photo) picture.append(Object.assign(document.createElement('img'), { src: url(tile.photo.image), alt: '' }));
    else if (tile.symbol) picture.append(createImageSvg(tileImage(tile.symbol)));
    const text = span('app-tileshare-text', '');
    const main = tile.word || tile.text || s.photo;
    text.append(span('app-tileshare-word', main));
    if (tile.word && tile.text && tile.text !== tile.word) text.append(span('app-tileshare-sentence', tile.text));
    if (tile.recording) text.append(span('app-tileshare-sentence', s.recording));
    const note = span('app-tileshare-note', there ? s.present : '');
    text.append(note);
    label.append(input, picture, text);
    li.append(label);
    if (tile.recording && mode === 'add') {
      const listen = Object.assign(document.createElement('button'), { type: 'button', className: 'app-button app-tileshare-listen' });
      listen.setAttribute('aria-label', `${s.listen}: ${main}`);
      listen.append(el<HTMLTemplateElement>('speaker').content.cloneNode(true));
      const source = url(tile.recording);
      listen.addEventListener('click', () => {
        silence();
        sound = new Audio(source);
        void sound.play().catch(() => undefined);
      });
      li.append(listen);
    }
    return { tile, input, note, fixed: there };
  };

  const show = (tiles: readonly SharedTile[], there: ReadonlySet<string>) => {
    rows = tiles.map((tile) => row(tile, there.has(uidOf(tile))));
    list.replaceChildren(...rows.map((r) => r.input.closest('li')!));
    title.textContent = mode === 'give' ? s.give : s.add;
    hint.textContent = mode === 'give' ? s.giveHint : rows.every((r) => r.fixed) ? s.allThere : s.addHint;
    // Whoever receives a file wants its tiles; whoever passes on picks them one by one.
    if (mode === 'add') {
      const free = { ...slots };
      for (const r of rows) if (!r.fixed && free[kind(r)]-- > 0) r.input.checked = true;
    }
    all.hidden = rows.filter((r) => !r.fixed).length < 2;
    update();
    notify('');
    alignSheet(sheet, root);
    sheet.showModal();
    guard.arm();
    sheet.scrollTop = 0;
    title.focus({ preventScroll: true });
  };
  const close = () => {
    if (!busy) sheet.close();
  };
  const guard = historyGuard(signal, () => (sheet.open ? close : null));

  const openFile = async (text: string): Promise<boolean> => {
    const file = readTiles(text, symbols);
    if (file.result !== 'tiles') {
      notify({ backup: s.isBackup, newer: s.newer, wrong: s.wrong }[file.result], true);
      return false;
    }
    const sentences = loadCustom(read(STORAGE_KEYS.SENTENCES));
    const photos = await allPhotos().catch(() => []);
    mode = 'add';
    damaged = file.damaged;
    slots = { photos: Math.max(0, PHOTO_MAX_COUNT - photos.length), sentences: Math.max(0, CUSTOM_MAX_COUNT - sentences.length) };
    show(file.tiles, new Set([...sentences.map(sentenceUid), ...photos.map((p) => photoUid(p.id))]));
    return true;
  };

  const give = async () => {
    const file = new File([JSON.stringify(buildTiles(chosen().map((r) => r.tile)))], fileName('tap-for-words-tiles'), { type: 'application/json' });
    try {
      if (!(await partsOrLoad(file))) return;
      // Elsewhere the file was only stored, on Android in the app as well.
      notify([iphone() ? s.ready : s.saved, s.created].join(' '));
    } catch {
      notify(t.backupIncomplete, true);
    }
    sheet.close();
  };
  const add = async () => {
    const { added, complete, filesFailed } = await addTiles(chosen().map((r) => r.tile));
    const report = [added > 0 ? fill(s.added, { n: added }) : '', damaged ? s.damaged : ''];
    if (!complete) report.unshift(filesFailed && (await refusesFiles()) ? t.privateTab : t.backupIncomplete);
    notify(report.filter(Boolean).join(' '), !complete || damaged);
    root.dispatchEvent(new CustomEvent('app-mine-new'));
    sheet.close();
  };

  el('give').addEventListener(
    'click',
    async () => {
      const { tiles, complete } = await ownTiles();
      if (tiles.length === 0) return notify(complete ? s.empty : t.backupWithoutPhotos, complete ? 'neutral' : true);
      mode = 'give';
      slots = { photos: Infinity, sentences: Infinity };
      show(tiles, new Set());
      if (!complete) hint.textContent = `${s.giveHint} ${t.backupWithoutPhotos}`;
    },
    { signal },
  );
  el('add').addEventListener('click', () => choice.click(), { signal });
  choice.addEventListener(
    'change',
    async () => {
      const file = choice.files?.[0];
      choice.value = '';
      if (!file) return;
      if (file.size > TILES_MAX_BYTES) return notify(s.tooLarge, true);
      await openFile(await file.text().catch(() => ''));
    },
    { signal },
  );
  list.addEventListener('change', update, { signal });
  all.addEventListener(
    'click',
    () => {
      const on = !rows.every((r) => r.input.checked || r.input.disabled) || chosen().length === 0;
      const free = { ...slots };
      for (const r of rows) if (!r.fixed) r.input.checked = on && free[kind(r)]-- > 0;
      update();
    },
    { signal },
  );
  confirm.addEventListener(
    'click',
    async () => {
      if (busy || chosen().length === 0) return;
      busy = true;
      try {
        await (mode === 'give' ? give() : add());
      } finally {
        busy = false;
      }
    },
    { signal },
  );
  el('close').addEventListener('click', close, { signal });
  makeSheetClosable(sheet, close, signal);
  sheet.addEventListener('cancel', (e) => busy && e.preventDefault(), { signal });
  sheet.addEventListener(
    'close',
    () => {
      silence();
      urls.forEach((u) => URL.revokeObjectURL(u));
      urls = [];
      list.replaceChildren();
      const trigger = el(mode);
      trigger.focus();
      if (!message.hidden) message.scrollIntoView?.({ block: 'nearest' });
    },
    { signal },
  );
  return openFile;
}
