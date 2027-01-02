import { loadOrder, PHRASES, START, BOARD, BACK_OWN } from '../order';
import { removeOff } from '../board';
import { loadCustom } from '../sentences';
import { loadDefaultChanges } from './inventory';
import { allPhotos, deleteAllPhotos, type Photo } from './photos';
import { deleteDraftPhotos, hasUnsavedDraft } from './drawing-draft';
import { allRecordings, deleteAllRecordings } from './recordings';
import { remove, read, write, STORAGE_KEYS } from './storage';
import { isCustomUid } from '../board';
import { ownTopics, withoutOwn } from '../topics';
import { storedTopics, updateTopics } from './topic-store';
import { fill, quantities, pageTexts } from './texts';

/** A shaky double tap on the red entry point must not delete right away. */
const LOCK_MS = 800;

/** “Zurücksetzen”: delete the user's own content only after confirmation, only visible if there is something to delete. */
export function reset(root: HTMLElement, signal: AbortSignal): void {
  const box = root.querySelector<HTMLElement>('[data-app-reset]');
  if (!box) return;
  const el = <T extends HTMLElement = HTMLElement>(s: string) => box.querySelector<T>(s)!;
  const choice = el('[data-app-reset-choice]');
  const question = el('[data-app-reset-confirm]');
  const message = el('[data-app-reset-message]');
  const own = el<HTMLButtonElement>('[data-app-reset-custom]');
  const inventory = el('[data-app-reset-inventory]');
  const emptyText = el('[data-app-reset-empty]');
  const { t, language } = pageTexts();
  let photos: Photo[] = [];
  let photosUnclear = false;
  let recordings = 0;
  let askedAt = 0;

  const numbers = () => {
    const n = loadCustom(read(STORAGE_KEYS.SENTENCES)).length;
    const m = photos.length;
    return { n, m, ...quantities(t, n, m, language) };
  };

  /** Leftovers without their own display: a text in progress or the card of an earlier version. */
  const hasRest = (k: string) => {
    try {
      return Boolean(read(k) || sessionStorage.getItem(k));
    } catch {
      return false;
    }
  };

  const showInventory = async () => {
    photosUnclear = false;
    photos = await allPhotos().catch(() => {
      photosUnclear = typeof indexedDB !== 'undefined';
      return [];
    });
    recordings = await allRecordings().then((all) => all.length, () => 0);
    const z = numbers();
    const card = read(STORAGE_KEYS.APP_CARD) !== null;
    const topics = ownTopics(storedTopics()).length > 0;
    const content = z.n > 0 || z.m > 0 || recordings > 0 || card;
    const rest = [STORAGE_KEYS.DRAFT, STORAGE_KEYS.DRAWING, STORAGE_KEYS.NEW_SENTENCE, STORAGE_KEYS.COMMUNICATION_CARD, STORAGE_KEYS.SUGGESTIONS].some(hasRest) || hasUnsavedDraft();
    const empty = !content && !topics && !rest && !photosUnclear && Object.keys(loadDefaultChanges()).length === 0;
    own.hidden = empty;
    emptyText.hidden = !empty;
    el('[data-app-reset-intro]').hidden = empty;
    own.disabled = empty;
    inventory.textContent = !content || photosUnclear ? '' : [fill(t.inventory, z), card ? t.inventoryCard : ''].filter(Boolean).join(' ');
  };

  const report = (text: string) => {
    el('[data-app-reset-text]').textContent = text;
    message.hidden = false;
    emptyText.hidden = true;
    message.scrollIntoView?.({ block: 'nearest' });
  };

  const toChoice = () => {
    question.hidden = true;
    choice.hidden = false;
  };

  own.addEventListener(
    'click',
    () => {
      const z = numbers();
      el('[data-app-reset-sentences]').textContent = String(z.n);
      el('[data-app-reset-photos]').textContent = photosUnclear ? '?' : String(z.m);
      const row = box.querySelector<HTMLElement>('[data-app-reset-recordings-row]');
      if (row) row.hidden = recordings === 0;
      const count = box.querySelector('[data-app-reset-recordings]');
      if (count) count.textContent = String(recordings);
      const topics = ownTopics(storedTopics()).length;
      const topicsRow = box.querySelector<HTMLElement>('[data-app-reset-topics-row]');
      if (topicsRow) topicsRow.hidden = topics === 0;
      const topicsCount = box.querySelector('[data-app-reset-topics]');
      if (topicsCount) topicsCount.textContent = String(topics);
      message.hidden = true;
      choice.hidden = true;
      question.hidden = false;
      askedAt = Date.now();
      el('[data-app-reset-title]').focus();
    },
    { signal },
  );

  el('[data-app-reset-keep]').addEventListener(
    'click',
    () => {
      toChoice();
      own.focus();
    },
    { signal },
  );

  el('[data-app-reset-delete]').addEventListener(
    'click',
    async () => {
      if (Date.now() - askedAt < LOCK_MS) return;
      BACK_OWN.forEach((k) => {
        remove(k);
        try {
          sessionStorage.removeItem(k);
        } catch {
          /* without session storage there is no draft */
        }
      });
      const order = loadOrder(read(STORAGE_KEYS.ORDER));
      const own = (k: string) => /^[sf]:/.test(k);
      let changed = false;
      for (const page of [START, PHRASES, BOARD]) {
        if (!order[page]) continue;
        order[page] = removeOff(order[page], own);
        changed = true;
      }
      if (changed) write(STORAGE_KEYS.ORDER, JSON.stringify(order));
      // Which topics are shown is a setting and stays; own topics and own tiles in the others go.
      updateTopics((c) => withoutOwn(c, isCustomUid));
      let text = t.ownRoute;
      // First: from here on, a photo still being saved can no longer come back.
      if (typeof indexedDB !== 'undefined') await deleteDraftPhotos().catch(() => (text = t.ownError));
      // Delete even with unreadable storage: the count 0 then does not mean that there is nothing.
      if (photos.length > 0 || typeof indexedDB !== 'undefined') await deleteAllPhotos().catch(() => (text = t.ownError));
      if (typeof indexedDB !== 'undefined') await deleteAllRecordings().catch(() => (text = t.ownError));
      window.dispatchEvent(new Event('app-all-deleted'));
      toChoice();
      await showInventory();
      report(text);
      message.focus();
    },
    { signal },
  );

  window.addEventListener('pageshow', (e) => e.persisted && void showInventory(), { signal });
  root.addEventListener('app-mine-new', () => void showInventory(), { signal });
  void showInventory();
}
