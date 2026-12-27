import { hasContact, withoutContact } from '../card';
import { cardInLanguage, cardLanguage, cardLanguageChoice, customCard, hasOwnText, onOtherChange, sheets } from './card';
import { announce } from './announcement';
import { STRAY_TAP_MS } from './stray-tap';
import { inApp, iphone, partsOrLoad } from './files';
import { languageTag } from '../bases';
import { appAddress } from './address';

/** “Save & share”: the picture is made ahead of the tap, because share menus only open right after one. */
export function cardSave(root: HTMLElement, signal: AbortSignal): void {
  const box = root.querySelector<HTMLElement>('[data-app-card-save]');
  if (!box) return;
  const part = <T extends HTMLElement>(name: string) => box.querySelector<T>(`[data-app-card-image-${name}]`)!;
  const source = part('source');
  const status = part('status');
  const error = part('error');
  const sheetError = part('sheet-error');
  const preview = part<HTMLImageElement>('preview');
  const contactRow = part('contact');
  const contact = contactRow.querySelector('input')!;
  const dialog = box.querySelector('dialog')!;
  const go = [...box.querySelectorAll<HTMLButtonElement>('[data-app-card-image-go]')];
  let ready: Promise<File> | null = null;
  let run = 0;
  let address = '';
  let busy = false;

  // The Android app has only the dialog for saving files (native/web/bridge.ts): a second button would promise more.
  const androidApp = inApp() && !iphone();
  if (androidApp) box.querySelector('[data-app-card-image="share"]')!.closest('li')!.hidden = true;

  const showPreview = (file: File | null) => {
    if (address) URL.revokeObjectURL(address);
    address = file ? URL.createObjectURL(file) : '';
    preview.hidden = !file;
    if (file) preview.src = address;
    else preview.removeAttribute('src');
  };

  const prepare = (reveal = false) => {
    const mine = ++run;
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
        showPreview(f);
        // Name and phone number stand at the end, below the edge: whoever ticks them must see them.
        if (reveal) preview.addEventListener('load', () => preview.scrollIntoView({ block: 'end' }), { once: true, signal });
      },
      () => undefined,
    );
  };

  const hand = async (mode: string, problem: HTMLElement) => {
    if (busy) return;
    busy = true;
    status.textContent = '';
    problem.hidden = true;
    try {
      const file = await (ready ?? (prepare(), ready!));
      const done = await partsOrLoad(file, mode === 'share' || undefined);
      if (dialog.open && done) dialog.close();
      // The share menu does not tell what was done with the picture; the saving dialog of the Android app does.
      if (inApp() ? done && androidApp : done === 'saved') status.textContent = (mode === 'share' && !inApp() ? box.dataset.fallback : box.dataset.saved) ?? '';
    } catch {
      ready = null;
      problem.hidden = false;
      if (problem === sheetError) announce(problem.textContent ?? '');
    } finally {
      // An uncertain second tap must not save the picture twice.
      setTimeout(() => (busy = false), problem.hidden ? STRAY_TAP_MS : 0);
    }
  };

  sheets(box, signal, (button) => {
    const mode = button.dataset.appCardImage ?? 'save';
    const card = customCard();
    if (!hasOwnText(card) && !hasContact(card)) {
      void hand(mode, error);
      return false;
    }
    status.textContent = '';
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
  onOtherChange(() => prepare(), signal);
  signal.addEventListener('abort', () => address && URL.revokeObjectURL(address));
  prepare();
}
