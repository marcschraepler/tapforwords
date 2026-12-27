import { hasContact, withoutContact } from '../card';
import { cardInLanguage, cardLanguage, cardLanguageChoice, customCard, hasOwnText, onOtherChange, sheets } from './card';
import { announce } from './announcement';
import { STRAY_TAP_MS } from './stray-tap';
import { inApp, iphone, partsOrLoad } from './files';
import { languageTag } from '../bases';
import { appAddress } from './address';

/** Longer than the slowest picture takes; after that something is missing, and waiting on without a word helps nobody. */
const LIMIT_MS = 12_000;

/** “Save & share”: the picture is made ahead of the tap, because share menus only open right after one. */
export function cardSave(root: HTMLElement, signal: AbortSignal): void {
  const box = root.querySelector<HTMLElement>('[data-app-card-save]');
  if (!box) return;
  const part = <T extends HTMLElement>(name: string) => box.querySelector<T>(`[data-app-card-image-${name}]`)!;
  const source = part('source');
  const status = part('status');
  const error = part('error');
  const sheetError = part('sheet-error');
  const sheetStatus = part('sheet-status');
  const preview = part<HTMLImageElement>('preview');
  const contactRow = part('contact');
  const contact = contactRow.querySelector('input')!;
  const dialog = box.querySelector('dialog')!;
  const go = [...box.querySelectorAll<HTMLButtonElement>('[data-app-card-image-go]')];
  let ready: Promise<File> | null = null;
  let finished: File | null = null;
  let run = 0;
  let address = '';
  let busy = false;
  let openings = 0;

  const androidApp = inApp() && !iphone();

  const showPreview = (file: File | null) => {
    if (address) URL.revokeObjectURL(address);
    address = file ? URL.createObjectURL(file) : '';
    preview.hidden = !file;
    if (file) preview.src = address;
    else preview.removeAttribute('src');
  };

  const prepare = (reveal = false) => {
    const mine = ++run;
    finished = null;
    // “The picture is ready” is no longer true.
    for (const line of [status, sheetStatus]) if (line.textContent === box.dataset.again) line.textContent = '';
    const stored = customCard();
    contactRow.hidden = !hasContact(stored);
    if (contactRow.hidden) contact.checked = false;
    const language = cardLanguage();
    preview.alt = cardInLanguage(source, language, contact.checked ? stored : withoutContact(stored)).spoken;
    preview.lang = languageTag(language);
    source.querySelector('.sk-image-address')!.textContent = appAddress(language);
    showPreview(null);
    const file = import('./card-image').then(({ cardImage }) => cardImage(source, box.dataset.file || 'aphasia-card.png'));
    ready = file;
    file.then(
      (f) => {
        if (mine !== run || signal.aborted) return;
        finished = f;
        showPreview(f);
        if (sheetStatus.textContent === sheetStatus.dataset.text) sheetStatus.textContent = '';
        // Name and phone number stand at the end, below the edge: whoever ticks them must see them.
        if (reveal) preview.addEventListener('load', () => preview.scrollIntoView({ block: 'end' }), { once: true, signal });
      },
      () => undefined,
    );
  };

  const hand = async (mode: string, problem: HTMLElement) => {
    if (busy) return;
    busy = true;
    status.textContent = sheetStatus.textContent = '';
    problem.hidden = true;
    const fromSheet = dialog.open;
    const opening = openings;
    const line = fromSheet ? sheetStatus : status;
    let pause = STRAY_TAP_MS;
    try {
      const waited = !finished;
      if (waited) line.textContent = line.dataset.text ?? '';
      let current: Promise<File>;
      let file: File;
      // Unticking the phone number or another language during the wait makes a new picture; the old one must not go out.
      do {
        current = ready ?? (prepare(), ready!);
        file = await Promise.race([current, new Promise<never>((_, fail) => setTimeout(() => fail(new Error('too slow')), LIMIT_MS))]);
      } while (current !== ready);
      line.textContent = '';
      // Closing the preview while it was still being made means no.
      if (signal.aborted || (fromSheet && (!dialog.open || opening !== openings))) return;
      // The browser opens its share menu only shortly after a tap; after a long wait it would refuse.
      if (waited && mode === 'share' && !inApp() && navigator.userActivation?.isActive === false) {
        line.textContent = box.dataset.again ?? '';
        pause = 0;
        return;
      }
      const done = await partsOrLoad(file, mode === 'share' || undefined, mode === 'share');
      if (dialog.open && done) dialog.close();
      // The share menu does not tell what was done with the picture; the saving dialog of the Android app does.
      if (inApp() ? done && androidApp && mode === 'save' : done === 'saved') status.textContent = (inApp() ? box.dataset.saved : mode === 'share' ? box.dataset.fallback : box.dataset.started) ?? '';
    } catch {
      line.textContent = '';
      ready = null;
      problem.hidden = false;
      if (problem === sheetError) announce(problem.textContent ?? '');
    } finally {
      // An uncertain second tap must not save the picture twice.
      setTimeout(() => (busy = false), problem.hidden ? pause : 0);
    }
  };

  sheets(box, signal, (button) => {
    openings++;
    const mode = button.dataset.appCardImage ?? 'save';
    const card = customCard();
    if (!hasOwnText(card) && !hasContact(card)) {
      void hand(mode, error);
      return false;
    }
    status.textContent = sheetStatus.textContent = '';
    error.hidden = sheetError.hidden = true;
    // Asked anew each time: agreeing once must not add the phone number to the next picture.
    if (contact.checked) {
      contact.checked = false;
      prepare();
    } else if (!ready) prepare();
    go.forEach((b) => (b.hidden = b.dataset.appCardImageGo !== mode));
    return true;
  });
  go.forEach((b) => b.addEventListener('click', () => void hand(b.dataset.appCardImageGo!, sheetError), { signal }));
  contact.addEventListener('change', () => prepare(contact.checked), { signal });
  cardLanguageChoice(root, signal, () => prepare());
  window.addEventListener(
    'pageshow',
    (e) => {
      if (!e.persisted) return;
      contact.checked = false;
      if (dialog.open) dialog.close();
    },
    { signal },
  );
  onOtherChange(() => prepare(), signal);
  signal.addEventListener('abort', () => address && URL.revokeObjectURL(address));
  prepare();
}
