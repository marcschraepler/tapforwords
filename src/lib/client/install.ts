import { trackUmami } from '../umami-track';
import { voicesDevice, installRoute } from '../install';
import { pageTexts } from './texts';

interface InstallOffer extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

/**
 * Chrome offers installation once, often before this module loads. The script in the frame's head catches it
 * beforehand, so that no bar pops up on the first visit (Marc, 05.12.2026); it is offered only via the button.
 */
let offer: InstallOffer | null = (window as Window & { appInstallOffer?: InstallOffer }).appInstallOffer ?? null;
let installed = false;
const observer = new Set<() => void>();
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  offer = e as InstallOffer;
  observer.forEach((f) => f());
});
window.addEventListener('appinstalled', () => {
  trackUmami('sprechhilfe-installiert');
  offer = null;
  installed = true;
  observer.forEach((f) => f());
});

async function install(): Promise<boolean> {
  const now = offer;
  if (!now) return false;
  offer = null;
  observer.forEach((f) => f());
  try {
    await now.prompt();
    const choice = await now.userChoice.catch(() => undefined);
    trackUmami('sprechhilfe-install-knopf', { ergebnis: choice?.outcome ?? 'unbekannt' });
    return true;
  } catch {
    return false;
  }
}

export function installHelp(root: HTMLElement, signal: AbortSignal, asApp: () => boolean): void {
  const boxes = [...root.querySelectorAll<HTMLElement>('[data-app-install]')];
  const onlyBrowser = [...root.querySelectorAll<HTMLElement>('[data-app-only-browser]')];
  if (boxes.length === 0 && onlyBrowser.length === 0) return;
  // Settings: on the computer both ways are there as text, in the app only the sentence that it is already installed.
  const replacement = root.querySelector<HTMLElement>('[data-app-install-fallback]');
  const done = root.querySelector<HTMLElement>('[data-app-install-done]');
  const touchMac = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  // An iPhone has no menu on the icon of a web app.
  const icon = root.querySelector<HTMLElement>('[data-app-install-icon]');
  if (icon) icon.hidden = voicesDevice(navigator.userAgent, touchMac) === 'iphone';
  const { t } = pageTexts();

  const show = () => {
    const route = installed
      ? null
      : installRoute(navigator.userAgent, {
          asApp: asApp(),
          offer: offer !== null,
          touchMac,
        });
    const isAlreadyStored = installed || asApp();
    if (replacement) replacement.hidden = route !== null || isAlreadyStored;
    if (done) done.hidden = !isAlreadyStored;
    for (const el of onlyBrowser) el.hidden = isAlreadyStored;
    for (const box of boxes) {
      box.hidden = route === null;
      box.querySelectorAll<HTMLElement>('[data-app-install-path]').forEach((el) => (el.hidden = el.dataset.appInstallPath !== route));
    }
  };
  observer.add(show);
  signal.addEventListener('abort', () => observer.delete(show));
  show();
  for (const box of boxes) {
    box.addEventListener(
      'click',
      async (e) => {
        const target = e.target as HTMLElement;
        if (target.closest('[data-app-install-button]') && offer) {
          await install();
          show();
          return;
        }
        if (target.closest('[data-app-install-copy]')) {
          const message = box.querySelector<HTMLElement>('[data-app-install-message]');
          const address = box.querySelector<HTMLElement>('[data-app-install-address]')?.dataset.appInstallAddress ?? location.href;
          try {
            await navigator.clipboard.writeText(address);
            if (message) {
              message.textContent = t.addressCopied;
              message.hidden = false;
            }
          } catch {
            box.querySelector<HTMLElement>('[data-app-install-address]')?.focus();
          }
          return;
        }
      },
      { signal },
    );
  }
}

