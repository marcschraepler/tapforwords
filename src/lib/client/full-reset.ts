import { INSTALL_KEY } from '../partner-context';
import { APP_BASES } from '../bases';
import { appTargetForLanguages } from '../language';
import { deleteDraftPhotos } from './drawing-draft';
import { NATIVE } from '../native';
import { NEW_START_STORED } from '../new-device';
import { deleteAllPhotos } from './photos';
import { deleteAllRecordings } from './recordings';
import { STORAGE_KEYS } from './storage';
import { latestRelease } from './update';

const LOCK_MS = 800;

/** The native app adds the deletion of its recovery copy, which would otherwise bring everything back. */
export type FullResetEvent = CustomEvent<{ waits: Promise<unknown>[] }>;

/** Files first: if one of them fails, texts and settings are still there and the person can try again. */
async function deleteEverything(): Promise<void> {
  if (typeof indexedDB !== 'undefined') {
    await deleteDraftPhotos();
    await deleteAllPhotos();
    await deleteAllRecordings();
  }
  const waits: Promise<unknown>[] = [];
  window.dispatchEvent(new CustomEvent('app-full-reset', { detail: { waits } }));
  await Promise.all(waits);
  // A worker left in any language would make this device count as a known one (new-device.ts).
  const workers = (await navigator.serviceWorker?.getRegistrations?.()) ?? [];
  await Promise.all(workers.map((w) => w.unregister()));
  if (typeof caches !== 'undefined') await Promise.all((await caches.keys()).map((name) => caches.delete(name)));
  document.cookie = 'sh_lang=; Path=/; Max-Age=0; SameSite=Lax';
  sessionStorage.clear();
  // First the six tiles, then everything else goes. Without an order for even a moment, another open window
  // answers the change by storing the 18 tiles of a known device again.
  localStorage.setItem(STORAGE_KEYS.ORDER, NEW_START_STORED);
  // Without this note, the start address of an app on the home screen of an iPhone would bring the partner back (partner-context.ts).
  const kept: string[] = import.meta.env.PUBLIC_TFW_NATIVE === '1' ? [STORAGE_KEYS.ORDER] : [STORAGE_KEYS.ORDER, INSTALL_KEY];
  for (const key of Object.keys(localStorage)) if (!kept.includes(key)) localStorage.removeItem(key);
}

/** “App komplett zurücksetzen”: afterwards the app starts like on the first visit, in the language of the device. */
export function fullReset(root: HTMLElement, signal: AbortSignal, leave: (path: string) => void = (path) => location.replace(path)): void {
  const box = root.querySelector<HTMLElement>('[data-app-reset]');
  const entry = box?.querySelector<HTMLButtonElement>('[data-app-full]');
  if (!box || !entry) return;
  const el = <T extends HTMLElement = HTMLElement>(s: string) => box.querySelector<T>(s)!;
  const choice = el('[data-app-reset-choice]');
  const question = el('[data-app-full-confirm]');
  const message = el('[data-app-full-message]');
  const confirm = el<HTMLButtonElement>('[data-app-full-delete]');
  const keep = el<HTMLButtonElement>('[data-app-full-keep]');
  let askedAt = 0;
  let running = false;

  const toChoice = () => {
    question.hidden = true;
    choice.hidden = false;
  };
  const report = (text: string) => {
    toChoice();
    message.textContent = text;
    message.hidden = false;
    message.focus();
  };

  entry.addEventListener(
    'click',
    () => {
      message.hidden = true;
      choice.hidden = true;
      question.hidden = false;
      askedAt = Date.now();
      el('[data-app-full-title]').focus();
    },
    { signal },
  );

  keep.addEventListener(
    'click',
    () => {
      if (running) return;
      toChoice();
      entry.focus();
    },
    { signal },
  );

  confirm.addEventListener(
    'click',
    async () => {
      if (running || Date.now() - askedAt < LOCK_MS) return;
      running = true;
      question.setAttribute('aria-busy', 'true');
      try {
        // The offline copy goes too: without a network the app could not start again.
        if (!NATIVE && !(await latestRelease().then(() => true, () => false))) return report(message.dataset.offline!);
        await deleteEverything();
        leave(APP_BASES[appTargetForLanguages(navigator.languages)]);
      } catch {
        report(message.dataset.failed!);
      } finally {
        running = false;
        question.removeAttribute('aria-busy');
      }
    },
    { signal },
  );
}
