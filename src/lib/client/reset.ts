import { loadOrder, PHRASES, START, BOARD, BACK_OWN } from '../order';
import { removeOff } from '../board';
import { loadCustom } from '../sentences';
import { loadDefaultChanges } from './inventory';
import { allPhotos, deleteAllPhotos, type Photo } from './photos';
import { remove, read, write, STORAGE_KEYS } from './storage';
import { fill, quantities, pageTexts } from './texts';

/** A shaky double tap on the red entry point must not delete right away. */
const LOCK_MS = 800;

/** “Zurücksetzen”: delete the user's own content only after confirmation, only visible if there is something to delete. */
export function reset(root: HTMLElement, signal: AbortSignal): void {
  const box = root.querySelector<HTMLElement>('[data-sh-reset]');
  if (!box) return;
  const el = <T extends HTMLElement = HTMLElement>(s: string) => box.querySelector<T>(s)!;
  const choice = el('[data-sh-reset-wahl]');
  const question = el('[data-sh-reset-bestaetigen]');
  const message = el('[data-sh-reset-meldung]');
  const own = el<HTMLButtonElement>('[data-sh-reset-eigenes]');
  const inventory = el('[data-sh-reset-bestand]');
  const emptyText = el('[data-sh-reset-leer]');
  const { t, sprache: language } = pageTexts();
  let photos: Photo[] = [];
  let photosUnclear = false;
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
    const z = numbers();
    const card = read(STORAGE_KEYS.APP_CARD) !== null;
    const content = z.n > 0 || z.m > 0 || card;
    const rest = [STORAGE_KEYS.DRAFT, STORAGE_KEYS.DRAWING, STORAGE_KEYS.NEW_SENTENCE, STORAGE_KEYS.COMMUNICATION_CARD].some(hasRest);
    const empty = !content && !rest && !photosUnclear && Object.keys(loadDefaultChanges()).length === 0;
    own.hidden = empty;
    emptyText.hidden = !empty;
    own.disabled = empty;
    inventory.textContent = !content || photosUnclear ? '' : [fill(t.inventory, z), card ? t.inventoryCard : ''].filter(Boolean).join(' ');
  };

  const report = (text: string) => {
    el('[data-sh-reset-text]').textContent = text;
    message.hidden = false;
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
      el('[data-sh-reset-saetze]').textContent = String(z.n);
      el('[data-sh-reset-fotos]').textContent = photosUnclear ? '?' : String(z.m);
      message.hidden = true;
      choice.hidden = true;
      question.hidden = false;
      askedAt = Date.now();
      el('[data-sh-reset-titel]').focus();
    },
    { signal },
  );

  el('[data-sh-reset-behalten]').addEventListener(
    'click',
    () => {
      toChoice();
      own.focus();
    },
    { signal },
  );

  el('[data-sh-reset-loeschen]').addEventListener(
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
      let text = t.ownRoute;
      // Delete even with unreadable storage: the count 0 then does not mean that there is nothing.
      if (photos.length > 0 || typeof indexedDB !== 'undefined') await deleteAllPhotos().catch(() => (text = t.ownError));
      window.dispatchEvent(new Event('sh-alles-geloescht'));
      toChoice();
      await showInventory();
      report(text);
      message.focus();
    },
    { signal },
  );

  window.addEventListener('pageshow', (e) => e.persisted && void showInventory(), { signal });
  root.addEventListener('sh-meine-neu', () => void showInventory(), { signal });
  void showInventory();
}
