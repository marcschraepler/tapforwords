import { announce } from './announcement';
import { buildPages, isCustomUid, removeOff, replaceIn, insert, swap } from '../board';
import { perPage, checkSize, type TileSize } from '../tile-size';
import { readSize, saveSize } from './tile-size';
import { arrange } from './arrange';
import { historyGuard } from './history-guard';
import { trackUmami } from '../umami-track';
import { tileImage } from '../images';
import { PHOTO_MAX_COUNT, cleanPhotoText } from '../photos';
import { CUSTOM_MAX_COUNT } from '../limits';
import { NEW_START, waitingTiles, withoutWaiting } from '../new-device';
import { photoUid, loadOrder, mergeOrder, sentenceUid, BOARD, type OrderEntry } from '../order';
import { cleanSentence, cleanWord, imageFrom, replaceSentence, loadCustom, loadSentenceImages, setAgainOn, type SentenceImage } from '../sentences';
import { pastedImage } from './paste-image';
import { shrink } from './shrink-image';
import { haptics } from './haptics';
import { createImageSvg, createScaleSpan, loadDefaultChanges, loadBoard, loadBoardOrDefault, type DefaultChange } from './inventory';
import { orderTiles, setCustomTiles } from './custom-tiles';
import { allPhotos, deletePhoto, newPhoto, refusesFiles, savePhoto, type Photo } from './photos';
import { recordingSheet } from './recording-sheet';
import { deleteRecording, loadRecordings, recordingOf, saveRecording, storedRecording } from './recordings';
import { observeInventory, staysStored, read, write, STORAGE_KEYS } from './storage';
import { makeSheetClosable, alignSheet as alignSheetToFrame } from './sheet';
import { lockAfterOpen } from './lock';
import { SPEAK_EVENT, speak, speakRecording, speaksCurrent, stop, soundRunning, showPlayback, stopMeant } from './speak';
import { fill, pageTexts } from './texts';

const show = (el: HTMLElement | null | undefined, text: string) => {
  if (!el) return;
  el.textContent = text;
  el.hidden = !text;
};

/** Former address of edit mode; it leads to the normal board. */
const EDIT = '#bearbeiten';
const ADD = '#aussagen-hinzufuegen';
const HIDDEN = '#ausgeblendete-kacheln';
/** This many symbols the symbol picker shows first; “Mehr Bilder” adds further ones with each tap. */
const IMAGES_FIRST = 12;
const IMAGES_MORE = 12;
type TileKind = 'aussage' | 'thema' | 'werkzeug';
type Open =
  | { art: 'neu' }
  | { art: 'fest'; uid: string; hasSentence: boolean }
  | { art: 'satz'; uid: string; satz: string }
  | { art: 'foto'; uid: string; foto: Photo };
type Back =
  | { art: 'satz'; satz: string; index: number; bild?: SentenceImage; tafel: OrderEntry; ton: Blob | null }
  | { art: 'foto'; foto: Photo; tafel: OrderEntry; ton: Blob | null }
  | { art: 'aus'; uids: string[] }
  | { art: 'start'; tafel: OrderEntry };

function imageElement(href: string): SVGSVGElement {
  return createImageSvg(href);
}

/** A custom sentence without a short word can be 200 characters long; questions and messages only need the beginning. */
const short = (word: string) => (word.length > 24 ? `${word.slice(0, 23).trimEnd()}…` : word);

const span = (cssClass: string, text: string) => Object.assign(document.createElement('span'), { className: cssClass, textContent: text });

/** With a picture or word, a custom sentence looks like a fixed tile; the whole sentence is shown and spoken. */
function sentenceTile(sentence: string, extra?: SentenceImage): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.sentence = sentence;
  const display = (extra?.w ?? sentence).trim();
  const size = display.length <= 16 ? ' app-tile-short' : display.length > 40 ? ' app-tile-long' : '';
  if (!extra) {
    button.className = `app-tile app-tile-sentence${size}`;
    button.append(span('app-sentencetext', sentence));
    return button;
  }
  if (!extra.b) {
    button.className = `app-tile app-tile-sentence${size}`;
    button.append(span(extra.w ? 'app-word' : 'app-word app-word-long', extra.w ?? sentence), span('app-full', sentence));
    return button;
  }
  button.className = 'app-tile';
  button.append(imageElement(tileImage(extra.b)));
  button.append(span(extra.w ? 'app-word' : 'app-word app-word-long', extra.w ?? sentence), span('app-full', sentence));
  return button;
}

/** The board: add tiles, change them from the large display, hide and delete them. */
export function homePage(root: HTMLElement, signal: AbortSignal, showLarge: (sentence: string, from: HTMLElement, image?: string) => void): void {
  const box = root.querySelector<HTMLElement>('[data-app-mine]');
  const grid = root.querySelector<HTMLElement>('[data-app-start] [data-app-tiles]');
  const sheet = root.querySelector<HTMLDialogElement>('dialog[data-app-sheet]');
  const hiddenSheet = root.querySelector<HTMLDialogElement>('dialog[data-app-hidden-sheet]');
  if (!box || !grid || !sheet || !hiddenSheet) return;
  const { t, language } = pageTexts();
  const m = JSON.parse(box.dataset.appMineTexts ?? '{}') as Record<string, string>;
  const el = <T extends HTMLElement = HTMLElement>(s: string) => box.querySelector<T>(s)!;
  const form = el<HTMLFormElement>('[data-app-new]');
  const sentenceField = el<HTMLTextAreaElement>('#app-new-sentence');
  const wordField = el<HTMLInputElement>('#app-word');
  const choice = el<HTMLInputElement>('[data-app-photo-choice]');
  const kamera = el<HTMLInputElement>('[data-app-photo-camera]');
  const error = el('[data-app-error]');
  const imageError = el('[data-app-image-error]');
  const photoLoads = el('[data-app-photo-loading]');
  const listenButton = el('[data-app-listen]');
  const saveButton = el('[data-app-save]');
  const bar = el('[data-app-undo]');
  const status = root.querySelector<HTMLElement>('[data-app-added]');
  const alarm = el<HTMLDialogElement>('[data-app-alarm]');
  const questions = JSON.parse(alarm.dataset.appAlarmTexts ?? '{}') as Record<'neu' | 'aenderung' | 'anordnung' | 'loeschen', string[]>;
  const storageError = root.querySelector<HTMLElement>('[data-app-saveerror]');
  const newButton = root.querySelector<HTMLElement>('[data-app-tile-new]');
  const large = root.querySelector<HTMLDialogElement>('[data-app-large]');

  const imageNameFromHref = (href: string) => href.match(/\/([^/]+)\.\w+(?:\?|$)/)?.[1] ?? '';
  const defaults = new Map<
    string,
    { wort: string; satz?: string; bild: string; level?: number; art: TileKind; href?: string; subtitle?: string; area?: string; defaultOff: boolean }
  >();
  for (const li of [...grid.children] as HTMLElement[]) {
    const uid = li.dataset.appId;
    if (!uid || li.dataset.appOwn) continue;
    const button = li.querySelector<HTMLElement>('.app-tile');
    defaults.set(uid, {
      wort: li.querySelector('.app-word')?.textContent?.trim() ?? '',
      satz: button?.dataset.sentence,
      bild: imageNameFromHref(li.querySelector('.app-image image')?.getAttribute('href') ?? ''),
      level: li.dataset.appLevel !== undefined ? Number(li.dataset.appLevel) : undefined,
      art: (li.dataset.appKind as TileKind | undefined) ?? 'aussage',
      href: button?.getAttribute('href') ?? undefined,
      subtitle: li.dataset.appSubtitle,
      area: li.dataset.appArea,
      defaultOff: li.hasAttribute('data-app-default-off'),
    });
  }
  let tileChanges = loadDefaultChanges();

  const applyDefaultAn = () => {
    for (const [uid, orig] of defaults) {
      const li = [...grid.children].find((el) => (el as HTMLElement).dataset.appId === uid) as HTMLElement | undefined;
      if (!li) continue;
      const ov = tileChanges[uid];
      const wordEl = li.querySelector('.app-word');
      if (wordEl) wordEl.textContent = ov?.w || orig.wort;
      if (orig.satz !== undefined) {
        const sentence = ov?.s || orig.satz;
        const button = li.querySelector<HTMLElement>('.app-tile');
        if (button) button.dataset.sentence = sentence;
        const full = li.querySelector('.app-full');
        if (full) full.textContent = sentence;
      }
      const image = ov?.b !== undefined ? ov.b : orig.bild;
      const svg = li.querySelector<SVGSVGElement>('.app-image');
      if (svg) {
        svg.style.display = image ? '' : 'none';
        if (image) svg.querySelector('image')?.setAttribute('href', tileImage(image));
      }
    }
  };
  applyDefaultAn();

  let sentences = loadCustom(read(STORAGE_KEYS.SENTENCES));
  let images = loadSentenceImages(read(STORAGE_KEYS.SENTENCE_IMAGES));
  let photos: Photo[] = [];
  let urls: string[] = [];
  let open: Open = { art: 'neu' };
  let newImage: Blob | null = null;
  let previewUrl = '';
  let back: Back | null = null;
  let photosGo = true;
  let lastStored = '';
  let boardState: OrderEntry | undefined;
  /** If the browser refuses to save, the state of this session applies; otherwise always the saved one. */
  const denied = new Set<string>();

  const remember = (key: string, value: unknown) => {
    const ok = write(key, JSON.stringify(value));
    if (ok) denied.delete(key);
    else denied.add(key);
    inventory.adopt();
    if (storageError) storageError.hidden = denied.size === 0;
    return ok;
  };
  const saveSentences = (updated: string[]) => {
    sentences = updated;
    images = Object.fromEntries(Object.entries(images).filter(([sentence]) => updated.includes(sentence)));
    const ok = remember(STORAGE_KEYS.SENTENCES, sentences);
    remember(STORAGE_KEYS.SENTENCE_IMAGES, images);
    if (ok && updated.length > 0) staysStored();
  };

  const customUids = () => [...sentences.map(sentenceUid), ...photos.map((f) => photoUid(f.id))];
  const uidsImGrid = () => ([...grid.children] as HTMLElement[]).map((li) => li.dataset.appId!);
  /** `ohne`: a just-created ID that does not yet count in the first build of the board, so that it goes to the end. */
  const board = (without?: string): OrderEntry =>
    (denied.has(STORAGE_KEYS.ORDER) && boardState) || loadBoardOrDefault(customUids().filter((k) => k !== without));
  /** Writes the board and syncs the hiding of the tiles immediately, even if the browser refuses to save. */
  const saveBoard = (updated: OrderEntry) => {
    boardState = updated;
    const everything = loadOrder(read(STORAGE_KEYS.ORDER));
    if (remember(STORAGE_KEYS.ORDER, { ...everything, [BOARD]: updated })) grid.dataset.appRemembered = JSON.stringify(updated);
    for (const li of [...grid.children] as HTMLElement[]) {
      const k = li.dataset.appId!;
      if (li.dataset.appOwn) continue;
      const more = li.hasAttribute('data-app-default-off');
      li.toggleAttribute('data-app-hidden', updated.aus.includes(k) || (more && !updated.ein?.includes(k)));
    }
    drawHidden();
  };
  const withSequence = (e: OrderEntry): OrderEntry => ({ ...e, r: mergeOrder(uidsImGrid(), e.r) });
  const append = (uid: string) => {
    const e = board(uid);
    saveBoard(insert(e, uid));
  };
  const replaceUid = (alt: string, updated: string) => {
    saveBoard(replaceIn(board(), alt, updated));
  };
  const removeUid = (uid: string) => {
    saveBoard(removeOff(board(), (k) => k === uid));
  };
  const placeOff = (uids: readonly string[], off: boolean) => {
    const e = withSequence(board());
    const without = e.aus.filter((k) => !uids.includes(k));
    const more = off ? [] : uids.filter((k) => grid.querySelector(`li[data-app-id="${CSS.escape(k)}"][data-app-default-off]`));
    const on = more.length ? [...new Set([...(e.ein ?? []), ...more])] : e.ein;
    saveBoard({ ...withoutWaiting(e, uids), aus: off ? [...without, ...uids] : without, ...(on && { ein: on }) });
  };

  const tiles = () =>
    ([...grid.children] as HTMLElement[]).map((li) => {
      const uid = li.dataset.appId!;
      const button = li.querySelector<HTMLElement>('.app-tile');
      return {
        li,
        uid,
        wort: li.querySelector('.app-word, .app-sentencetext, .app-phototext')?.textContent?.trim() || t.foto,
        satz: photos.find((photo) => photoUid(photo.id) === uid)?.text ?? button?.dataset.sentence ?? '',
        aus: li.hasAttribute('data-app-hidden'),
        eigen: li.dataset.appOwn !== undefined,
      };
    });
  const nameTile = (uid: string) => {
    const k = tiles().find((x) => x.uid === uid);
    return k ? k.satz || k.wort : '';
  };

  const everything = () => orderTiles(root);

  const showBar = (text: string, was: Back | null) => {
    back = was;
    el('[data-app-return-text]').textContent = text;
    el('[data-app-return-button]').hidden = !was;
    bar.hidden = false;
    announce(text);
    // On short screens the bar ends up behind the fixed footer. After the focus has moved, otherwise that scrolls it away again.
    if (root.dataset.appMode !== 'anordnen') requestAnimationFrame(() => el('[data-app-return-close]').scrollIntoView?.({ block: 'nearest' }));
  };
  function closeBar() {
    back = null;
    bar.hidden = true;
  }

  const focusTile = (uid: string) => {
    // In tile management the board is hidden: what counts there is the tile in the overview, which only exists after re-rendering.
    if (root.dataset.appMode === 'anordnen')
      return requestAnimationFrame(() => {
        const el = root.querySelector<HTMLElement>(`.app-arrange-tile[data-uid="${CSS.escape(uid)}"]`);
        el?.focus({ preventScroll: true });
        el?.scrollIntoView?.({ block: 'center' });
      });
    grid.querySelector<HTMLElement>(`li[data-app-id="${CSS.escape(uid)}"] .app-tile`)?.focus({ preventScroll: false });
  };
  /** “Neue Kachel” is in tile management; outside it, the gear takes the focus. */
  const replacementFocus = () => (newButton && !newButton.hidden ? newButton : root.querySelector<HTMLElement>('[data-app-settings-link]'));

  const drawSentences = () => {
    setCustomTiles(root, 'satz', sentences.map((sentence) => ({ uid: sentenceUid(sentence), tile: sentenceTile(sentence, imageFrom(images, sentence)) })));
    el('[data-app-custom]').replaceChildren(...sentences.map((sentence) => Object.assign(document.createElement('li'), { textContent: sentence })));
  };

  const drawPhotos = () => {
    urls.forEach((u) => URL.revokeObjectURL(u));
    urls = photos.map((f) => URL.createObjectURL(f.bild));
    setCustomTiles(
      root,
      'foto',
      photos.map((f, i) => {
        const button = Object.assign(document.createElement('button'), { type: 'button', className: 'app-tile app-tile-photo' });
        button.dataset.appPhoto = String(i);
        const name = f.wort || f.text;
        button.setAttribute('aria-label', name ? fill(t.photoShowLabel, { text: name }) : t.photoShow);
        button.append(Object.assign(document.createElement('img'), { src: urls[i], alt: '' }));
        if (f.wort || f.text) button.append(span('app-phototext', f.wort || f.text));
        return { uid: photoUid(f.id), tile: button };
      }),
    );
  };

  // Without a readable recording the voice of the device speaks.
  const readRecordings = () => void loadRecordings().catch(() => undefined);
  let photosReady: Promise<void> = Promise.resolve();
  const loadPhotos = async () => {
    try {
      photos = await allPhotos();
      if (signal.aborted) return;
      // Another tab may have stored tiles meanwhile. Migrating with the old list would settle their place without them, for good.
      const loading = photosReady;
      inventory.check();
      if (photosReady !== loading) return await photosReady;
      // Only now are all custom tiles known; the migration of old arrangements may be saved.
      loadBoard(customUids(), true);
      inventory.adopt();
      grid.dataset.appRemembered = JSON.stringify(loadOrder(read(STORAGE_KEYS.ORDER))[BOARD] ?? null);
      drawPhotos();
      order.draw(true);
      showNewFromWrite();
    } catch {
      photosGo = false;
    }
  };

  /* Status and highlight after adding: they end with the next tap or page change, not after a time. */
  const endNew = () => {
    grid.querySelectorAll('.app-new-there').forEach((li) => li.classList.remove('app-new-there'));
    show(status, '');
  };
  const highlight = (uid: string) => {
    endNew();
    root.dispatchEvent(new CustomEvent('app-show-tile', { detail: uid }));
    grid.querySelector(`li[data-app-id="${CSS.escape(uid)}"]`)?.classList.add('app-new-there');
    focusTile(uid);
  };
  const saveSwap = (pairs: [string, string][]): boolean => {
    inventory.check();
    const there = tiles().filter((k) => !k.aus);
    const valid = pairs.filter((p) => p.every((k) => there.some((x) => x.uid === k)));
    if (!valid.length) return true;
    const before = withSequence(board());
    const alreadyDenied = denied.has(STORAGE_KEYS.ORDER);
    saveBoard(valid.reduce((o, [a, b]) => swap(o, a, b), before));
    if (denied.has(STORAGE_KEYS.ORDER)) {
      boardState = before;
      if (!alreadyDenied) denied.delete(STORAGE_KEYS.ORDER);
      return false;
    }
    everything();
    return true;
  };
  /** Size and order only apply together: if one half stayed, a second “Fertig” would swap the tiles back. */
  const saveAdjustment = (pairs: [string, string][], size?: TileSize): boolean => {
    const before = readSize();
    if ((size && !saveSize(size)) || !saveSwap(pairs)) {
      if (size) saveSize(before);
      if (storageError) storageError.hidden = false;
      return false;
    }
    if (size) {
      if (size === 'standard') delete grid.dataset.appSize;
      else grid.dataset.appSize = size;
      root.dispatchEvent(new Event('app-size'));
    }
    return true;
  };
  // After “Abbrechen” nothing is unsaved any more, so the message would be wrong.
  root.addEventListener('app-mode', () => storageError && (storageError.hidden = denied.size === 0), { signal });
  const showNew = (uid: string) => {
    highlight(uid);
    if (denied.size === 0) show(status, m.added);
  };
  /** “Schreiben” stores the ID; on the next switch to the board, it opens the page of the new tile. */
  const showNewFromWrite = () => {
    let uid: string | null = null;
    try {
      uid = sessionStorage.getItem(STORAGE_KEYS.NEW_SENTENCE);
    } catch {
      /* without session storage it stays on page 1 */
    }
    if (!uid || !grid.querySelector(`li[data-app-id="${CSS.escape(uid)}"]`)) return;
    try {
      sessionStorage.removeItem(STORAGE_KEYS.NEW_SENTENCE);
    } catch {
      /* see above */
    }
    showNew(uid);
  };
  for (const kind of ['pointerdown', 'keydown'] as const)
    root.addEventListener(kind, (e) => !(e.target as HTMLElement).closest('[data-app-sheet]') && endNew(), { capture: true, signal });

  /* Hidden tiles: only bundled ones that the user has hidden. */
  const hiddenItems = () => {
    const e = board();
    const waiting = waitingTiles(e);
    const off = new Set(e.aus.filter((k) => !waiting.includes(k)));
    return tiles().filter((k) => !k.eigen && k.aus && off.has(k.uid));
  };
  const list = el<HTMLUListElement>('[data-app-hidden-list]');
  function drawHidden() {
    const a = hiddenItems();
    list.replaceChildren(
      ...a.map((k) => {
        const li = document.createElement('li');
        const button = Object.assign(document.createElement('button'), { type: 'button', className: 'app-button', textContent: t.show });
        button.dataset.appUnhide = k.uid;
        button.setAttribute('aria-label', `${t.show}: ${k.satz || k.wort}`);
        const image = k.li.querySelector<SVGSVGElement>('svg.app-image');
        const copy = image && image.style.display !== 'none' ? (image.cloneNode(true) as SVGSVGElement) : null;
        li.append(...(copy ? [copy] : []), span('app-hidden-word', k.wort || k.satz), button);
        return li;
      }),
    );
  }

  const imageBar = el('[data-app-imagechoice-bar]');
  const symbolOriginal = [...imageBar.querySelectorAll<HTMLButtonElement>('[data-app-symbol]')];
  const symbolButtons = [...symbolOriginal];
  const moreImages = el<HTMLButtonElement>('[data-app-more-images]');
  let imagesShown = IMAGES_FIRST;
  let symbol = '';
  /** What a symbol has written into the field. Untouched, it follows the next symbol; anything typed stays. */
  let filledText = '';
  /** The word of that symbol: the beginning of a long sentence would be cut off on the tile. */
  let filledWord = '';
  /** Removed in the sheet: also applies to the saved photo or picture of the opened tile. */
  let imageRemoved = false;
  const setSymbol = (name: string) => {
    symbol = name;
    symbolButtons.forEach((k) => k.setAttribute('aria-pressed', String(k.dataset.appSymbol === name)));
  };
  const showImages = () => {
    symbolButtons.forEach((k, i) => (k.hidden = i >= imagesShown && k.dataset.appSymbol !== symbol));
    moreImages.hidden = imagesShown >= symbolButtons.length;
  };
  /**
   * Once when the symbol picker opens: while choosing, every symbol stays in its place. What the board does not show yet
   * comes first, both parts in the usual sequence.
   */
  const sortImages = () => {
    const typed = sentenceField.value === filledText ? '' : sentenceField.value;
    const words = `${wordField.value} ${typed}`
      .toLocaleLowerCase(language)
      .split(/[\s.,!?;:„“"()，。？！]+/)
      .filter((w) => w.length >= 2);
    const matchValue = (button: HTMLElement) => {
      if (symbol && button.dataset.appSymbol === symbol) return 3;
      const alt = (button.dataset.word ?? '').replace(/\u00ad/g, '').toLocaleLowerCase(language);
      if (!words.length || !alt) return 0;
      if (words.some((w) => alt === w)) return 2;
      if (words.some((w) => alt.includes(w) || w.includes(alt))) return 1;
      return 0;
    };
    const onBoard = new Set(tiles().filter((k) => !k.aus).map((k) => imageNameFromHref(k.li.querySelector('.app-image image')?.getAttribute('href') ?? '')));
    const rank = (button: HTMLElement) => matchValue(button) * 2 + (onBoard.has(button.dataset.appSymbol ?? '') ? 0 : 1);
    const ordered = [...symbolOriginal].sort((a, b) => rank(b) - rank(a));
    imageBar.replaceChildren(...ordered);
    symbolButtons.splice(0, symbolButtons.length, ...ordered);
    showImages();
  };
  moreImages.addEventListener(
    'click',
    () => {
      const previous = imagesShown;
      imagesShown += IMAGES_MORE;
      showImages();
      // The button disappears with the last symbol; focus goes to the first new one.
      symbolButtons[previous]?.focus();
    },
    { signal },
  );

  let defaultImageFallback = '';

  const currentImageFromForm = () => symbol || (open.art === 'fest' && !imageRemoved ? defaultImageFallback : '');
  const storedPhoto = () => (open.art === 'foto' && !imageRemoved ? open.foto.bild : null);
  const photoThere = () => Boolean(newImage || shrunk || storedPhoto());

  /** Listening needs text, saving needs text or a photo. Both stay disabled in their place instead of producing an error message. */
  const nothingToSave = () => {
    const sentence = cleanSentence(sentenceField.value);
    return open.art === 'fest' ? open.hasSentence && !sentence : !sentence && !photoThere();
  };
  const recording = recordingSheet(box, signal, () => checkButtons());
  const checkButtons = () => {
    showPlayback(listenButton);
    recording.textIs(cleanSentence(sentenceField.value));
    // During speech, “Stoppen” stays reachable even if the field is now empty.
    const locked = speaksCurrent() ? !soundRunning() : !(recording.current() || cleanSentence(sentenceField.value) || cleanWord(wordField.value));
    listenButton.setAttribute('aria-disabled', String(locked));
    saveButton.setAttribute('aria-disabled', String(nothingToSave()));
  };

  const updateImage = () => {
    const image = currentImageFromForm();
    const photo = newImage ?? storedPhoto();
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = photo ? URL.createObjectURL(photo) : '';
    const level = open.art === 'fest' && !image ? defaults.get(open.uid)?.level : undefined;
    const imageBox = el('[data-app-current-image]');
    imageBox.replaceChildren(...(photo ? [Object.assign(document.createElement('img'), { src: previewUrl, alt: '' })]
      : image ? [imageElement(tileImage(image))] : level !== undefined ? [createScaleSpan(level)] : []));
    const there = imageBox.childElementCount > 0;
    const pattern = [...grid.querySelectorAll<HTMLElement>('.app-tile')].find((k) => k.clientWidth > 0 && k.clientHeight > 0);
    if (pattern) {
      const s = getComputedStyle(pattern);
      const width = pattern.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight);
      const height = pattern.clientHeight - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom);
      if (width > 0 && height > 0) imageBox.style.setProperty('--app-tile-format', String(width / height));
    }
    el('[data-app-image-preview]').hidden = !there;
    el('[data-app-image-add]').hidden = there;
    el('[data-app-image-remove]').hidden = !(photo || image);
    checkButtons();
  };
  const imageButton = () => el(el('[data-app-image-preview]').hidden ? '[data-app-image-add]' : '[data-app-image-change]');

  const followViewport = () => {
    const v = window.visualViewport;
    if (!v) return;
    sheet.style.setProperty('--app-height', `${v.height}px`);
    sheet.style.setProperty('--app-top', `${v.offsetTop}px`);
  };
  window.visualViewport?.addEventListener('resize', followViewport, { signal });
  window.visualViewport?.addEventListener('scroll', followViewport, { signal });

  /** One step per “back”: first what lies on top. */
  const guard = historyGuard(signal, () => (alarm.open ? stay : sheet.open ? () => leaveSheet() : hiddenSheet.open ? () => closeDialog(hiddenSheet) : order.held()));
  const order = arrange(root, signal, {
    grid,
    bereit: () => photosReady,
    groesse: () => checkSize(grid.dataset.appSize),
    pages: (size) => {
      const there = new Map(tiles().filter((k) => !k.aus).map((k) => [k.uid, { uid: k.uid, wort: short(k.wort), li: k.li }]));
      return buildPages([...there.keys()], perPage(size)).map((s) => s.map((k) => there.get(k)!));
    },
    save: saveAdjustment,
    swapped: t.swapped,
    ausgeblendet: () => hiddenItems().length,
    wieNeu: () => bundledShown().join() === NEW_START.r.filter((k) => !NEW_START.aus.includes(k)).join(),
    highlight: (k) => highlight(k),
    closeBar,
    guard,
    ask: (yes) => question('anordnung', yes),
  });
  const allDialogs = [sheet, alarm];
  const alignSheet = (targetDialog: HTMLDialogElement = sheet) => alignSheetToFrame(targetDialog, root);
  const openDialog = (d: HTMLDialogElement) => {
    alignSheet(d);
    if (d.showModal) d.showModal();
    else d.setAttribute('open', '');
  };
  const openHidden = () => {
    openDialog(hiddenSheet);
    guard.arm();
  };
  const closeDialog = (d: HTMLDialogElement) => {
    stop();
    if (d.close) d.close();
    else d.removeAttribute('open');
  };
  window.addEventListener('resize', () => allDialogs.forEach((d) => d.open && alignSheet(d)), { signal });
  window.addEventListener('scroll', () => allDialogs.forEach((d) => d.open && alignSheet(d)), { passive: true, signal });

  document.addEventListener(SPEAK_EVENT, checkButtons, { signal });

  const shortText = () => {
    const text = sentenceField.value.trim().replace(/[.!?…。？！]+$/u, '');
    const shortened = document.documentElement.lang === 'de' ? text.replace(/^(?:Ich (?:möchte|brauche|hätte gern)\s+(?:(?:einen?|eine|etwas)\s+)?|Bitte\s+)/iu, '') : text;
    return cleanWord(shortened || text);
  };
  const draft = () => JSON.stringify([cleanSentence(sentenceField.value), cleanWord(wordField.value), currentImageFromForm(), open.art === 'foto' && imageRemoved]);
  let originalDraft = '';
  let sheetTrigger: HTMLElement | null = null;
  /** If a downscaling is still running, “Speichern” waits for it; a result for an earlier sheet is discarded. */
  let shrunk: Promise<boolean> | null = null;
  let choiceNr = 0;
  const discardChoice = () => {
    choiceNr++;
    shrunk = null;
    photoLoads.hidden = true;
  };
  type View = 'blatt' | 'bild' | 'symbole' | 'aufnahme';
  let view: View = 'blatt';
  const showView = (updated: View, focus?: HTMLElement | null) => {
    view = updated;
    sheet.dataset.view = updated;
    form.hidden = updated !== 'blatt';
    el('[data-app-imagesources]').hidden = updated !== 'bild';
    el('[data-app-imagechoice]').hidden = updated !== 'symbole';
    el('[data-app-recording]').hidden = updated !== 'aufnahme';
    const toText = el('[data-app-close-text]');
    const newSheet = sheet.hasAttribute('data-new');
    toText.textContent = (updated !== 'blatt' ? toText.dataset.back : newSheet ? toText.dataset.cancel : toText.dataset.close) ?? '';
    const title: Record<View, () => string> = {
      blatt: () => (newSheet ? m.neu : m.editor),
      bild: () => (el('[data-app-image-preview]').hidden ? m.imageAdd : m.imageChange),
      symbole: () => m.symbolChoose,
      aufnahme: recording.title,
    };
    el('[data-app-sheet-title]').textContent = title[updated]();
    sheet.scrollTop = 0;
    focus?.focus();
  };
  /** Fixed tiles only have symbols; there “Bild hinzufügen” leads to them without an intermediate step. */
  const onlySymbols = () => open.art === 'fest' || !photosGo;
  const openSymbols = () => {
    imagesShown = IMAGES_FIRST;
    sortImages();
    showView('symbole', symbolButtons.find((k) => k.dataset.appSymbol === symbol) ?? symbolButtons[0]);
  };
  const openImageChoice = () => {
    if (onlySymbols()) return openSymbols();
    // On a computer without touch, “Foto aufnehmen” would only open the same file dialog as “Foto auswählen”.
    el('[data-app-camera-row]').hidden = window.matchMedia?.('(pointer: coarse)').matches !== true;
    showView('bild', el('[data-app-imagesources] li:not([hidden]) button'));
  };
  const openSheet = (was: Open, fallbackValue = '') => {
    discardChoice();
    sheetTrigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    open = was;
    newImage = null;
    imageRemoved = false;
    filledText = '';
    filledWord = '';
    defaultImageFallback = '';
    imagesShown = IMAGES_FIRST;
    choice.value = '';
    kamera.value = '';
    show(error, '');
    show(imageError, '');
    closeBar();
    el('[data-app-sheet-title]').textContent = was.art === 'neu' ? m.neu : m.editor;
    sheet.toggleAttribute('data-new', was.art === 'neu');
    const toText = el('[data-app-close-text]');
    toText.textContent = (was.art === 'neu' ? toText.dataset.cancel : toText.dataset.close) ?? '';
    followViewport();
    form.hidden = false;
    const sentenceLabel = form.querySelector<HTMLElement>('label[for="app-new-sentence"]');
    el('[data-app-tilefields]').hidden = was.art === 'neu';
    el('[data-app-hide]').hidden = was.art !== 'fest';
    el('[data-app-position]').hidden = was.art === 'neu' || tiles().filter((k) => !k.aus).length < 2;
    connection = null;
    if (was.art === 'fest') {
      const orig = defaults.get(was.uid)!;
      const ov = tileChanges[was.uid];
      sentenceField.hidden = !was.hasSentence;
      if (sentenceLabel) sentenceLabel.hidden = !was.hasSentence;
      sentenceField.value = was.hasSentence ? (ov?.s ?? orig.satz ?? '') : '';
      wordField.value = ov?.w ?? orig.wort;
      const currentImage = ov?.b !== undefined ? ov.b : orig.bild;
      defaultImageFallback = currentImage;
      setSymbol(currentImage);
      listenButton.hidden = !was.hasSentence;
      el('[data-app-new-send-text]').textContent = t.speichern;
      el('[data-app-tile-delete]').hidden = true;
    } else {
      sentenceField.hidden = false;
      if (sentenceLabel) sentenceLabel.hidden = false;
      const extra = was.art === 'satz' ? imageFrom(images, was.satz) : undefined;
      sentenceField.value = was.art === 'satz' ? was.satz : was.art === 'foto' ? was.foto.text : fallbackValue;
      wordField.value = was.art === 'foto' ? (was.foto.wort ?? '') : (extra?.w ?? '');
      setSymbol(extra?.b ?? '');
      listenButton.hidden = false;
      el('[data-app-new-send-text]').textContent = t.speichern;
      el('[data-app-tile-delete]').hidden = was.art === 'neu';
    }
    leftover = null;
    recording.open(was.art === 'neu' || was.art === 'fest' ? null : recordingOf(was.uid), cleanSentence(sentenceField.value), was.art !== 'fest');
    updateImage();
    originalDraft = draft();
    showView('blatt');
    openDialog(sheet);
    shouldOpen = true;
    guard.arm();
    // Not into the text field (the keyboard would cover “Bild hinzufügen”) and not on “Abbrechen” (WebKit shows a ring there).
    el('[data-app-sheet-title]').focus();
  };
  const closeSheet = () => {
    shouldOpen = false;
    discardChoice();
    recording.cancel();
    closeAlarm();
    closeDialog(sheet);
  };

  /** What follows after closing when someone leaves the sheet via “Position ändern”. */
  let connection: (() => void) | null = null;
  const resume = () => {
    const then = connection;
    connection = null;
    // The `close` event comes later and would take the focus away from arrange mode.
    if (then) sheetTrigger = null;
    closeSheet();
    then?.();
  };
  const unsaved = () => Boolean(newImage || shrunk) || recording.changed() || draft() !== originalDraft;

  let shouldOpen = false;
  let atJa: (() => void) | null = null;
  let alarmBack: HTMLElement | null = null;
  const lockAlarm = lockAfterOpen(alarm, signal);
  const closeAlarm = () => {
    atJa = null;
    if (!alarm.open) return;
    if (alarm.close) alarm.close();
    else alarm.removeAttribute('open');
  };
  const question = (occasion: keyof typeof questions, ja: () => void) => {
    if (alarm.open) return;
    const [title, text, stay, route] = questions[occasion];
    el('[data-app-alarm-title]').textContent = title;
    el('[data-app-alarm-text]').textContent = text;
    el('[data-app-alarm-stay]').textContent = stay;
    const jaButton = el('[data-app-alarm-yes]');
    jaButton.textContent = route;
    // Never back into a text field: the keyboard would open there unasked.
    const from = document.activeElement;
    const fallback = sheet.open ? el('[data-app-sheet-title]') : root.querySelector<HTMLElement>('.app-title');
    alarmBack = from instanceof HTMLElement && (sheet.open ? sheet : root).contains(from) && !from.matches('input, textarea') ? from : fallback;
    atJa = ja;
    lockAlarm();
    openDialog(alarm);
    // With large text, the question is at the top, not the button.
    el('[data-app-alarm-stay]').focus({ preventScroll: true });
    alarm.scrollTop = 0;
  };
  /** Everything except the destructive action means: stay, change nothing. */
  const stay = () => {
    connection = null;
    closeAlarm();
    alarmBack?.focus({ preventScroll: true });
  };
  alarm.addEventListener(
    'cancel',
    (e) => {
      e.preventDefault();
      stay();
    },
    { signal },
  );
  // Some browsers close on the second “back” without a cancelable event.
  alarm.addEventListener('close', () => atJa && !alarm.open && stay(), { signal });

  /** Unsaved input is not lost through a mistaken tap. */
  const leaveSheet = (then: (() => void) | null = null) => {
    if (view === 'symbole' && !onlySymbols()) return showView('bild', el('[data-app-symbol-choice]'));
    if (view === 'aufnahme') {
      stop();
      recording.leave();
      return showView('blatt', recording.row);
    }
    if (view === 'symbole' || view === 'bild') return showView('blatt', imageButton());
    connection = then;
    if (!unsaved()) return resume();
    question(open.art === 'neu' ? 'neu' : 'aenderung', resume);
  };
  makeSheetClosable(sheet, () => leaveSheet(), signal);
  sheet.addEventListener(
    'cancel',
    (e) => {
      // An aborted file selection also reports `cancel`, which bubbles up to here.
      if (e.target !== sheet) return;
      e.preventDefault();
      leaveSheet();
    },
    { signal },
  );
  makeSheetClosable(hiddenSheet, () => closeDialog(hiddenSheet), signal);
  allDialogs.push(hiddenSheet);
  let shown = '';
  hiddenSheet.addEventListener(
    'close',
    () => {
      if (shown) highlight(shown);
      else replacementFocus()?.focus();
      shown = '';
    },
    { signal },
  );
  sheet.addEventListener(
    'close',
    () => {
      if (sheet.open) return;
      // Closed by the browser instead of by us: the draft is still there, so bring it back and ask.
      if (shouldOpen && unsaved()) {
        openDialog(sheet);
        return leaveSheet();
      }
      if (sheetTrigger?.isConnected) sheetTrigger.focus();
    },
    { signal },
  );

  const saveDefault = (sentence: string, word: string, image: string): string => {
    if (open.art !== 'fest') return '';
    if (open.hasSentence && !sentence) return t.emptyField;
    const orig = defaults.get(open.uid)!;
    const newWord = word || (open.hasSentence ? sentence : orig.wort);
    const entryNew: DefaultChange = {
      ...(newWord !== orig.wort && { w: newWord }),
      ...(open.hasSentence && sentence !== orig.satz && { s: sentence }),
      ...(image !== orig.bild && { b: image }),
    };
    const next = { ...tileChanges };
    if (Object.keys(entryNew).length > 0) next[open.uid] = entryNew;
    else delete next[open.uid];
    tileChanges = next;
    remember(STORAGE_KEYS.TILES, tileChanges);
    applyDefaultAn();
    lastStored = open.uid;
    return '';
  };

  const saveSentence = (sentence: string, word: string, image: string): string => {
    if (!sentence) return t.emptyField;
    const index = open.art === 'satz' ? sentences.indexOf(open.satz) : -1;
    if (index < 0) {
      if (sentences.includes(sentence)) return t.alreadyThere;
      if (sentences.length >= CUSTOM_MAX_COUNT) return fill(t.voll, { max: CUSTOM_MAX_COUNT });
    }
    const updated = index < 0 ? [...sentences, sentence] : replaceSentence(sentences, index, sentence);
    if (!updated) return t.alreadyThere;
    if (open.art === 'satz') {
      delete images[open.satz];
      saveSentences(updated);
      if (word || image) images = { ...images, [sentence]: { ...(word && { w: word }), ...(image && { b: image }) } };
      remember(STORAGE_KEYS.SENTENCE_IMAGES, images);
      drawSentences();
      replaceUid(open.uid, sentenceUid(sentence));
    } else {
      if (word || image) images = { ...images, [sentence]: { ...(word && { w: word }), ...(image && { b: image }) } };
      saveSentences(updated);
      if (open.art === 'foto') replaceUid(open.uid, sentenceUid(sentence));
      else {
        append(sentenceUid(sentence));
        trackUmami('sprechhilfe-satz-neu');
      }
      drawSentences();
    }
    lastStored = sentenceUid(sentence);
    return '';
  };

  /** Photo removed or replaced by a symbol: the photo tile becomes a sentence tile in its place. */
  const photoBecomesSentence = async (sentence: string, word: string, image: string): Promise<string> => {
    if (open.art !== 'foto') return '';
    if (!sentence) return t.emptyField;
    if (sentences.includes(sentence)) return t.alreadyThere;
    if (sentences.length >= CUSTOM_MAX_COUNT) return fill(t.voll, { max: CUSTOM_MAX_COUNT });
    const { foto: photo } = open;
    try {
      await deletePhoto(photo.id);
    } catch {
      return t.photoNotDeleted;
    }
    photos = photos.filter((f) => f.id !== photo.id);
    drawPhotos();
    return saveSentence(sentence, word, image);
  };

  const saveAsPhoto = async (text: string, word: string): Promise<string> => {
    const alt = open.art === 'foto' ? open.foto : null;
    const image = newImage ?? alt?.bild;
    if (!image) return '';
    if (!alt && photos.length >= PHOTO_MAX_COUNT) return fill(t.photosFull, { max: PHOTO_MAX_COUNT });
    const photo: Photo = { id: alt?.id ?? crypto.randomUUID(), bild: image, text: cleanPhotoText(text), erstellt: alt?.erstellt ?? Date.now(), ...(word && { wort: word }) };
    try {
      if (alt) await savePhoto(photo);
      else await newPhoto(photo);
      photos = await allPhotos();
    } catch {
      return (await refusesFiles()) ? t.privateTab : t.photoNotStored;
    }
    staysStored();
    if (open.art === 'neu') append(photoUid(photo.id));
    drawPhotos();
    if (open.art === 'satz') {
      const sentence = open.satz;
      saveSentences(sentences.filter((s) => s !== sentence));
      drawSentences();
      replaceUid(open.uid, photoUid(photo.id));
    }
    lastStored = photoUid(photo.id);
    return '';
  };

  /** Firefox and Safari can no longer read a blob from the database once its entry is deleted; “Rückgängig” needs it. */
  const inMemory = async (uid: string): Promise<Blob | null> => {
    try {
      const audio = await storedRecording(uid).catch(() => recordingOf(uid));
      return audio && new Blob([await audio.arrayBuffer()], { type: audio.type });
    } catch {
      // An unreadable recording must not keep the tile from being deleted.
      return null;
    }
  };
  /** If the browser refused to store the sentences, the old tile is back after a restart and still needs its recording. */
  const removeRecording = async (uid: string) => {
    if (typeof indexedDB !== 'undefined' && !denied.has(STORAGE_KEYS.SENTENCES)) await deleteRecording(uid).catch(() => undefined);
  };
  /** Left under the old identifier because moving it failed. */
  let leftover: string | null = null;
  /** The recording follows its tile, also when a new text or photo gives the tile a new identifier. */
  const keepRecording = async (from: string | null, to: string): Promise<void> => {
    // Untouched in this sheet: what is stored counts, another tab may have replaced it.
    const audio = recording.changed() || !from ? recording.current() : await storedRecording(from);
    if (audio) {
      await saveRecording(to, audio);
      staysStored();
    } else if (recording.changed()) await deleteRecording(to);
    // A recording left over from an earlier tile with the same text must not speak for this one.
    else await removeRecording(to);
    for (const uid of [from, leftover]) if (uid && uid !== to) await removeRecording(uid);
    leftover = null;
    recording.kept();
  };

  const removal = async () => {
    inventory.check();
    const before = withSequence(board());
    if (open.art === 'satz') {
      const { satz: sentence, uid } = open;
      const was: Back = { art: 'satz', satz: sentence, index: sentences.indexOf(sentence), bild: imageFrom(images, sentence), tafel: before, ton: typeof indexedDB === 'undefined' ? null : await inMemory(uid) };
      const slot = slotFrom(uid);
      removeUid(uid);
      saveSentences(sentences.filter((s) => s !== sentence));
      void removeRecording(uid);
      closeSheet();
      drawSentences();
      sheetTrigger = null;
      showBar(fill(t.deleted, { satz: sentence }), was);
      focusAmSlot(slot);
    } else if (open.art === 'foto') {
      const { foto: photo, uid } = open;
      // Firefox and Safari cannot re-save a picture from the database once its entry has been deleted.
      // If it cannot be read, deleting is still possible.
      const image = await photo.bild
        .arrayBuffer()
        .then((data) => new Blob([data], { type: photo.bild.type }))
        .catch(() => photo.bild);
      const was: Back = { art: 'foto', foto: { ...photo, bild: image }, tafel: before, ton: await inMemory(uid) };
      try {
        await deletePhoto(photo.id);
      } catch {
        show(error, t.photoNotDeleted);
        return;
      }
      const slot = slotFrom(uid);
      removeUid(uid);
      photos = photos.filter((f) => f.id !== photo.id);
      void removeRecording(uid);
      closeSheet();
      drawPhotos();
      const name = photo.wort || photo.text;
      sheetTrigger = null;
      showBar(name ? fill(t.deleted, { satz: name }) : t.photoDeleted, was);
      focusAmSlot(slot);
    }
  };

  const fadeOut = () => {
    if (open.art !== 'fest') return;
    const { uid } = open;
    const name = nameTile(uid);
    inventory.check();
    const slot = slotFrom(uid);
    placeOff([uid], true);
    sheetTrigger = null;
    closeSheet();
    showBar(fill(t.hiddenMessage, { satz: name }), { art: 'aus', uids: [uid] });
    focusAmSlot(slot);
  };

  const bundledShown = () => tiles().filter((k) => !k.eigen && !k.aus).map((k) => k.uid);
  /** The six tiles of a first visit in their first order, own tiles behind them. Nothing is lost: one tap brings the earlier page back. */
  const resetHome = (button: HTMLElement) => {
    inventory.check();
    const before = withSequence(board());
    saveBoard({ ...NEW_START, r: [...NEW_START.r, ...before.r.filter(isCustomUid)], aus: [...NEW_START.aus] });
    everything();
    order.draw();
    showBar(button.dataset.done ?? '', { art: 'start', tafel: before });
    el('[data-app-return-button]').focus({ preventScroll: true });
    bar.scrollIntoView?.({ block: 'nearest' });
  };

  const takeBack = async () => {
    const was = back;
    closeBar();
    if (!was) return;
    inventory.check();
    if (was.art === 'aus') {
      placeOff(was.uids, false);
      order.draw();
      focusTile(was.uids[0]!);
    } else if (was.art === 'start') {
      saveBoard(was.tafel);
      everything();
      order.draw();
      root.querySelector<HTMLElement>('.app-title')?.focus({ preventScroll: true });
    } else if (was.art === 'satz') {
      if (was.bild) images = { ...images, [was.satz]: was.bild };
      saveSentences(setAgainOn(sentences, was.satz, was.index));
      drawSentences();
      saveBoard(was.tafel);
      everything();
      focusTile(sentenceUid(was.satz));
      if (was.ton) void saveRecording(sentenceUid(was.satz), was.ton).catch(() => showBar(recording.notStored, null));
    } else {
      try {
        await savePhoto(was.foto);
        photos = await allPhotos();
        drawPhotos();
        saveBoard(was.tafel);
        everything();
        focusTile(photoUid(was.foto.id));
        if (was.ton) void saveRecording(photoUid(was.foto.id), was.ton).catch(() => showBar(recording.notStored, null));
      } catch {
        showBar(t.photoNotBack, null);
      }
    }
  };

  /** After hiding or deleting: the tile in the same place, otherwise the last one on the page, otherwise “Hinzufügen”. */
  const pageTiles = () => [...grid.querySelectorAll<HTMLElement>(':scope > li')].filter((li) => !li.hasAttribute('data-app-hidden') && !li.hasAttribute('data-app-off'));
  const slotFrom = (uid: string) => pageTiles().findIndex((li) => li.dataset.appId === uid);
  const focusAmSlot = (slot: number) =>
    queueMicrotask(() => {
      const rest = pageTiles();
      const target = rest.length > 0 ? rest[Math.min(Math.max(slot, 0), rest.length - 1)].querySelector<HTMLElement>('.app-tile') : replacementFocus();
      (target ?? replacementFocus())?.focus();
    });
  /** “Bearbeiten” in the large display: closes it and opens the sheet of the shown tile. */
  const edit = (uid: string) => {
    const li = grid.querySelector<HTMLElement>(`:scope > li[data-app-id="${CSS.escape(uid)}"]`);
    if (!li) return;
    const sentence = li.dataset.appOwn === 'satz' ? sentences.find((s) => sentenceUid(s) === uid) : undefined;
    const photo = li.dataset.appOwn === 'foto' ? photos.find((f) => photoUid(f.id) === uid) : undefined;
    if (large) closeDialog(large);
    focusTile(uid);
    if (sentence) openSheet({ art: 'satz', uid, satz: sentence });
    else if (photo) openSheet({ art: 'foto', uid, foto: photo });
    else if (defaults.has(uid)) openSheet({ art: 'fest', uid, hasSentence: defaults.get(uid)!.satz !== undefined });
  };

  root.addEventListener(
    'click',
    (e) => {
      const target = e.target as HTMLElement;
      const match = (s: string) => target.closest<HTMLElement>(s);
      const editButton = match('[data-app-large-edit]');
      if (editButton) return edit(editButton.dataset.appUid ?? '');
      if (match('[data-app-tile-new]')) return openSheet({ art: 'neu' });
      const toFirst = match('[data-app-reset-home]');
      if (toFirst) return resetHome(toFirst);
      if (match('[data-app-arrange-hidden]')) return openHidden();
      const on = match('[data-app-unhide]');
      if (on) {
        const buttons = () => [...list.querySelectorAll<HTMLElement>('[data-app-unhide]')];
        const index = buttons().indexOf(on);
        shown = on.dataset.appUnhide!;
        closeBar();
        placeOff([shown], false);
        order.draw();
        const rest = buttons();
        if (rest.length === 0) {
          closeDialog(hiddenSheet);
          // In arrange mode, the button that opened the sheet also disappears with the last entry.
          if (root.dataset.appMode === 'anordnen') root.querySelector<HTMLElement>('.app-title')?.focus({ preventScroll: true });
        }
        else rest[Math.min(index, rest.length - 1)].focus();
        return;
      }
      if (match('[data-app-hidden-close]')) return closeDialog(hiddenSheet);
      if (match('[data-app-image-add], [data-app-image-change]')) return openImageChoice();
      if (match('[data-app-symbol-choice]')) return openSymbols();
      if (match('[data-app-recording-open]')) {
        stop();
        return showView('aufnahme', recording.first());
      }
      if (match('[data-app-recording-confirm]')) {
        stop();
        return showView('blatt', recording.row);
      }
      if (match('[data-app-photo-camera-button]')) return kamera.click();
      const symbolButton = match('[data-app-symbol]');
      if (symbolButton && box.contains(symbolButton)) {
        discardChoice();
        newImage = null;
        imageRemoved = false;
        show(imageError, '');
        setSymbol(symbolButton.dataset.appSymbol ?? '');
        // The full sentence has a recording and also speaks without a device voice; the word alone does not.
        if (open.art !== 'fest' && (!sentenceField.value.trim() || sentenceField.value === filledText)) {
          filledWord = (symbolButton.dataset.word ?? '').replace(/\u00ad/g, '');
          sentenceField.value = filledText = symbolButton.dataset.phrase ?? filledWord;
        }
        updateImage();
        return showView('blatt', el('[data-app-image-change]'));
      }
      if (match('[data-app-image-remove]')) {
        discardChoice();
        newImage = null;
        imageRemoved = true;
        setSymbol('');
        show(imageError, '');
        updateImage();
        return imageButton().focus();
      }
      if (match('[data-app-sheet] [data-app-listen]')) {
        if (listenButton.getAttribute('aria-disabled') === 'true') return;
        // A second tap stops instead of speaking the sentence twice.
        if (soundRunning()) {
          if (stopMeant(e)) stop();
        } else if (!speaksCurrent()) {
          const said = cleanSentence(sentenceField.value) || cleanWord(wordField.value);
          const own = recording.url();
          if (own) speakRecording(said, own);
          else speak(said);
        }
        return;
      }
      if (match('[data-app-sheet-close]')) return leaveSheet();
      if (match('[data-app-position]') && open.art !== 'neu') {
        const { uid } = open;
        return leaveSheet(() => order.start(uid));
      }
      if (match('[data-app-alarm-stay]')) return stay();
      if (match('[data-app-alarm-yes]')) {
        const ja = atJa;
        closeAlarm();
        return ja?.();
      }
      if (match('[data-app-photo-new]')) return choice.click();
      if (match('[data-app-hide]')) return leaveSheet(fadeOut);
      if (match('[data-app-tile-delete]')) return question('loeschen', () => void removal());
      if (match('[data-app-return-button]')) return void takeBack();
      if (match('[data-app-return-close]')) return closeBar();
    },
    { signal },
  );

  form.addEventListener(
    'input',
    () => {
      show(error, '');
      checkButtons();
    },
    { signal },
  );

  /** `typing`: pasted while writing, the cursor stays in the text. */
  const takePhoto = (file: File, typing = false) => {
    discardChoice();
    const nr = choiceNr;
    show(imageError, '');
    show(error, '');
    photoLoads.hidden = false;
    // Back to the sheet while the photo is still being downscaled: one can see that something is happening.
    showView('blatt', typing ? null : imageButton());
    shrunk = (async () => {
      try {
        const image = await shrink(file);
        if (nr !== choiceNr) return false;
        newImage = image;
        imageRemoved = false;
        setSymbol('');
        // The sentence came with the symbol; it would not fit the photo of a person or a place.
        if (filledText && sentenceField.value === filledText) sentenceField.value = filledText = '';
        updateImage();
        if (!typing) el('[data-app-image-change]').focus();
        return true;
      } catch {
        if (nr === choiceNr) show(imageError, t.photoBroken);
        return false;
      } finally {
        if (nr === choiceNr) {
          shrunk = null;
          photoLoads.hidden = true;
          choice.value = '';
          kamera.value = '';
          checkButtons();
        }
      }
    })();
    checkButtons();
  };
  for (const field of [choice, kamera])
    field.addEventListener(
      'change',
      () => {
        const file = field.files?.[0];
        if (file) takePhoto(file);
      },
      { signal },
    );

  let saves = false;
  document.addEventListener(
    'paste',
    (e) => {
      if (!sheet.open || alarm.open || saves || onlySymbols() || (view !== 'blatt' && view !== 'bild')) return;
      const file = pastedImage(e);
      if (!file) return;
      e.preventDefault();
      takePhoto(file, document.activeElement === sentenceField || document.activeElement === wordField);
    },
    { signal },
  );
  form.addEventListener(
    'submit',
    async (e) => {
      e.preventDefault();
      // Saving a photo takes a while; a second tap would create it twice.
      if (saves) return;
      saves = true;
      try {
        // If the photo fails, the message is already there; saving without a photo would not be what the person wanted.
        if (shrunk && !(await shrunk)) return;
        const recorded = recording.busy();
        if (recorded && !(await recorded)) {
          show(error, recording.problem());
          return;
        }
        // Enter in the word field also submits; without content there is nothing to save and no message.
        if (nothingToSave()) return;
        inventory.check();
        const kind = open.art;
        const sentence = cleanSentence(sentenceField.value);
        const withImage = Boolean(newImage || currentImageFromForm() || storedPhoto());
        const word = cleanWord(wordField.value) || (kind !== 'fest' && withImage ? (filledText && sentenceField.value === filledText ? cleanWord(filledWord) : shortText()) : '');
        const message =
          open.art === 'fest'
            ? saveDefault(sentence, word, currentImageFromForm())
            : newImage || (storedPhoto() && !symbol)
              ? await saveAsPhoto(sentence, word)
              : open.art === 'foto'
                ? await photoBecomesSentence(sentence, word, currentImageFromForm())
                : saveSentence(sentence, word, currentImageFromForm());
        show(error, message);
        if (message) {
          haptics('warnung');
          return;
        }
        const from = open.art === 'satz' || open.art === 'foto' ? open.uid : null;
        if (kind !== 'fest' && typeof indexedDB !== 'undefined' && (recording.changed() || from !== lastStored)) {
          const expected = recording.current() !== null || recording.changed();
          const failed = await keepRecording(from, lastStored).then(() => false, () => expected);
          if (failed) {
            recording.notKept();
            if (from !== lastStored) leftover = from;
            // The tile is already on the board; from here on the sheet edits it, so that a second “Speichern” does not create another one.
            const uid = lastStored;
            const photo = photos.find((f) => photoUid(f.id) === uid);
            open = photo ? { art: 'foto', uid, foto: photo } : { art: 'satz', uid, satz: sentence };
            newImage = null;
            originalDraft = draft();
            everything();
            show(error, (await refusesFiles()) ? `${recording.tileOnly} ${t.privateTab}` : recording.notStored);
            haptics('warnung');
            return;
          }
        }
        haptics('erfolg');
        sheetTrigger = null;
        closeSheet();
        everything();
        if (kind === 'neu') showNew(lastStored);
        else focusTile(lastStored);
      } catch {
        show(error, t.saveLocked);
        haptics('warnung');
      } finally {
        saves = false;
      }
    },
    { signal },
  );

  root.querySelector('[data-app-start]')?.addEventListener(
    'click',
    (e) => {
      const button = (e.target as HTMLElement).closest<HTMLElement>('[data-app-photo]');
      if (!button) return;
      const i = Number(button.dataset.appPhoto);
      showLarge(photos[i].text || photos[i].wort || '', button, urls[i]);
    },
    { signal },
  );

  const loadNew = () => {
    sentences = loadCustom(read(STORAGE_KEYS.SENTENCES));
    images = loadSentenceImages(read(STORAGE_KEYS.SENTENCE_IMAGES));
    drawSentences();
    photosReady = loadPhotos();
    readRecordings();
  };
  // A backup loaded on another page: “back” brings the board with its old state.
  window.addEventListener('pageshow', (e) => e.persisted && readRecordings(), { signal });
  // Another tab may have recorded something meanwhile.
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && readRecordings(), { signal });
  root.addEventListener('app-mine-new', loadNew, { signal });
  const inventory = observeInventory(signal, () => {
    if (denied.size > 0) return;
    tileChanges = loadDefaultChanges();
    applyDefaultAn();
    loadNew();
    grid.dataset.appRemembered = JSON.stringify(loadOrder(read(STORAGE_KEYS.ORDER))[BOARD] ?? null);
  });

  signal.addEventListener('abort', () => {
    urls.forEach((u) => URL.revokeObjectURL(u));
    if (previewUrl) URL.revokeObjectURL(previewUrl);
  });

  drawSentences();
  // Drawing may have stored the board built from an older version; that is not a change from elsewhere.
  inventory.adopt();
  order.draw();
  photosReady = loadPhotos();
  readRecordings();
  drawHidden();
  const path = location.pathname;
  const followAddress = () => {
    // When navigating back to another page, location.pathname already changes before the page swap.
    const { hash } = location;
    if (location.pathname !== path || ![EDIT, ADD, HIDDEN].includes(hash)) return;
    history.replaceState(history.state, '', `${location.pathname}${location.search}`);
    if (hash === ADD) openSheet({ art: 'neu' });
    else if (hash === HIDDEN && hiddenItems().length > 0) openHidden();
  };
  followAddress();
  showNewFromWrite();
  window.addEventListener('hashchange', followAddress, { signal });
}
