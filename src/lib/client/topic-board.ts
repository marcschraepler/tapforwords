/**
 * Personal topics while communicating: the list under “More words” and the one board page that shows any topic from what
 * is stored on this device. Tiles, pages, large display and answers are those of every other board; here it is only decided
 * which tiles stand on it. The address names the topic by its ID after `#`, which browsers never send to a server.
 */
import { allTopics, isBoardId, isOwnTopicId, isPersonal, isTemplateId, shownTiles, topicOf, type Topic } from '../topics';
import { imageFrom, loadCustom, loadSentenceImages } from '../sentences';
import { photoUid, sentenceUid } from '../order';
import { perPage } from '../tile-size';
import { loadDefaultChanges } from './inventory';
import { imageNameFromHref, photoTile, sentenceTile, showChange, showTopicPicture } from './own-tiles';
import { allPhotos, type Photo } from './photos';
import { loadRecordings } from './recordings';
import { observeInventory, read, STORAGE_KEYS } from './storage';
import { storedTopics } from './topic-store';
import { pageTexts } from './texts';

/** “Zurück” from writing, drawing and the settings only knows the path; this keeps which topic was open. */
const OPEN = 'sh-thema';
let openTopic = '';

export function topicFromAddress(): string {
  let id = '';
  try {
    id = decodeURIComponent(location.hash.slice(1));
  } catch {
    /* a damaged address counts like none */
  }
  if (isTemplateId(id) || isOwnTopicId(id)) {
    openTopic = id;
    try {
      sessionStorage.setItem(OPEN, id);
    } catch {
      /* the variable is enough until the page is loaded anew */
    }
    return id;
  }
  try {
    return sessionStorage.getItem(OPEN) ?? openTopic;
  } catch {
    return openTopic;
  }
}

/** Without a readable database nobody knows whether a photo is still there; its topic stays then. */
const mayBeThere = (sentences: readonly string[]) => {
  const own = new Set(sentences.map(sentenceUid));
  return (uid: string) => !uid.startsWith('s:') || own.has(uid);
};

/** “More words”: exactly the chosen topics in the chosen order. A standard topic keeps its public page as long as that shows the same tiles, words and pictures. */
export function topicList(root: ParentNode): void {
  const list = root.querySelector<HTMLElement>('[data-app-topics]');
  const extra = list?.parentElement?.querySelector<HTMLTemplateElement>('template[data-app-topics-more]');
  if (!list || !extra) return;
  const config = storedTopics();
  const there = mayBeThere(loadCustom(read(STORAGE_KEYS.SENTENCES)));
  const changedTiles = Object.keys(loadDefaultChanges());
  const row = (t: Topic) => {
    const li =
      list.querySelector<HTMLElement>(`:scope > [data-app-topic="${t.id}"]`) ??
      (extra.content.querySelector(`[data-app-topic="${t.own ? 'own' : t.id}"]`)?.cloneNode(true) as HTMLElement | undefined);
    const link = li?.querySelector('a');
    if (!li || !link) return [];
    li.dataset.appTopic = t.id;
    link.dataset.public ??= link.getAttribute('href')!;
    link.setAttribute('href', isBoardId(t.id) && !isPersonal(t, changedTiles) ? link.dataset.public : `${list.dataset.mine}#${t.id}`);
    if (t.own) {
      link.querySelector('.app-entry-inner > span')!.textContent = t.name || list.dataset.unnamed!;
      showTopicPicture(link.querySelector('.app-image')!, t.symbol!, t.photo);
    }
    return [li];
  };
  const rows = allTopics(config).filter((t) => t.visible && shownTiles(t, there).length > 0).flatMap(row);
  // Rows of hidden topics leave the document: the way back must not put the focus on one.
  const same = rows.length === list.children.length && rows.every((li, i) => li === list.children[i]);
  if (!same) {
    // Kept for later: another window may show the topic again.
    for (const li of [...list.children] as HTMLElement[]) if (!rows.includes(li) && isBoardId(li.dataset.appTopic!)) extra.content.append(li);
    list.replaceChildren(...rows);
  }
  list.hidden = rows.length === 0;
  const none = list.parentElement!.querySelector<HTMLElement>('[data-app-no-topics]');
  if (none) none.hidden = rows.length > 0;
  list.removeAttribute('data-app-waiting');
}

/** The delivered tiles of the page; those that are not shown wait here instead of in the document. */
const delivered = new WeakMap<HTMLElement, Map<string, { li: HTMLElement; original: { wort: string; satz?: string; bild: string } }>>();

function library(grid: HTMLElement) {
  let known = delivered.get(grid);
  if (!known) {
    known = new Map(
      ([...grid.children] as HTMLElement[]).map((li) => [
        li.dataset.appId!,
        {
          li,
          original: {
            wort: li.querySelector('.app-word')?.textContent?.trim() ?? '',
            satz: li.querySelector<HTMLElement>('.app-tile')?.dataset.sentence,
            bild: imageNameFromHref(li.querySelector('.app-image image')?.getAttribute('href') ?? ''),
          },
        },
      ]),
    );
    delivered.set(grid, known);
  }
  return known;
}

/** Draws the open topic; `photos` is missing until the database has answered. */
function drawBoard(root: ParentNode, photos?: { all: Photo[]; urls: string[] }): void {
  const board = root.querySelector<HTMLElement>('[data-app-topic-board]');
  const grid = board?.querySelector<HTMLElement>('[data-app-tiles]');
  const title = root.querySelector<HTMLElement>('[data-app-topic-title]');
  if (!board || !grid || !title) return;
  const id = topicFromAddress();
  const config = storedTopics();
  const known = isTemplateId(id) || config.topics.some((t) => t.id === id);
  const topic = known ? topicOf(config, id) : undefined;
  const names = JSON.parse(board.dataset.names ?? '{}') as Record<string, string>;
  title.textContent = (topic && (topic.own ? topic.name || board.dataset.unnamed : names[id])) || title.dataset.none!;
  title.removeAttribute('data-app-waiting');
  if (topic) board.closest<HTMLElement>('[data-app-root]')!.dataset.appTopic = id;

  const { t } = pageTexts();
  const changes = loadDefaultChanges();
  const sentences = loadCustom(read(STORAGE_KEYS.SENTENCES));
  const images = loadSentenceImages(read(STORAGE_KEYS.SENTENCE_IMAGES));
  const fixed = library(grid);
  const custom = (uid: string, area: string, tile: HTMLElement) => {
    const li = document.createElement('li');
    li.dataset.appId = uid;
    li.dataset.appArea = area;
    li.append(tile);
    return li;
  };
  const build = (uid: string): HTMLElement | null => {
    const entry = fixed.get(uid);
    if (entry) {
      showChange(entry.li, entry.original, changes[uid]);
      entry.li.removeAttribute('data-app-hidden');
      return entry.li;
    }
    const sentence = sentences.find((s) => sentenceUid(s) === uid);
    if (sentence !== undefined) return custom(uid, 'eigene', sentenceTile(sentence, imageFrom(images, sentence)));
    const i = photos?.all.findIndex((f) => photoUid(f.id) === uid) ?? -1;
    return i < 0 ? null : custom(uid, 'foto', photoTile(photos!.all[i], i, photos!.urls[i], t));
  };
  const tiles = (topic ? shownTiles(topic) : []).map(build).filter((li) => li !== null);
  const per = perPage(grid.dataset.appSize);
  // Only the first page until the paging takes over, like on every board.
  if (!grid.hasAttribute('data-app-pagenumber')) tiles.forEach((li, i) => li.toggleAttribute('data-app-off', i >= per));
  grid.replaceChildren(...tiles);
  const loading = !photos && Boolean(topic && shownTiles(topic).some((k) => k.startsWith('f:')));
  board.querySelector<HTMLElement>('[data-app-topic-empty]')!.hidden = tiles.length > 0 || loading;
}

/** Before the pages and the way back are set up: both count the tiles. */
export function topicPages(root: HTMLElement, signal: AbortSignal, showLarge: (sentence: string, from: HTMLElement, image?: string) => void): void {
  if (root.querySelector('[data-app-topics]')) {
    topicList(root);
    const draw = () => topicList(root);
    observeInventory(signal, draw, [STORAGE_KEYS.TOPICS, STORAGE_KEYS.SENTENCES, STORAGE_KEYS.TILES]);
    window.addEventListener('pageshow', (e) => e.persisted && draw(), { signal });
  }
  const board = root.querySelector<HTMLElement>('[data-app-topic-board]');
  if (!board) return;
  let photos: { all: Photo[]; urls: string[] } | undefined;
  drawBoard(root);
  const release = () => photos?.urls.forEach((u) => URL.revokeObjectURL(u));
  const load = async () => {
    void loadRecordings().catch(() => undefined);
    const all = await allPhotos().catch(() => []);
    if (signal.aborted) return;
    release();
    photos = { all, urls: all.map((f) => URL.createObjectURL(f.bild)) };
    drawBoard(root, photos);
  };
  void load();
  signal.addEventListener('abort', release);
  observeInventory(signal, () => void load(), [STORAGE_KEYS.TOPICS, STORAGE_KEYS.SENTENCES, STORAGE_KEYS.SENTENCE_IMAGES, STORAGE_KEYS.TILES]);
  window.addEventListener('hashchange', () => location.reload(), { signal });
  window.addEventListener('pageshow', (e) => e.persisted && void load(), { signal });
  board.addEventListener(
    'click',
    (e) => {
      const button = (e.target as HTMLElement).closest<HTMLElement>('[data-app-photo]');
      if (!button || !photos) return;
      const i = Number(button.dataset.appPhoto);
      showLarge(photos.all[i].text || photos.all[i].wort || '', button, photos.urls[i]);
    },
    { signal },
  );
}

// Before the page transition takes its picture: otherwise the delivered page would flash up.
if (typeof document !== 'undefined')
  document.addEventListener('astro:after-swap', () => {
    topicList(document);
    drawBoard(document);
  });
