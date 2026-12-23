import { checkAppearance, type Appearance } from '../appearance';
import { remove, read, write, STORAGE_KEYS } from './storage';
import { mark } from './choice';

/** From `APPEARANCE_SCRIPT`; `wahl` bridges a browser that refuses to save. */
declare global {
  interface Window {
    appAppearance?: { wahl: Appearance | null; read: () => Appearance; apply: () => void };
  }
}

export const readAppearance = (): Appearance => window.appAppearance?.read() ?? checkAppearance(read(STORAGE_KEYS.APPEARANCE));

/** Takes effect immediately; `false` if the browser refuses to save. */
export function setAppearance(choice: Appearance): boolean {
  if (choice === 'system') remove(STORAGE_KEYS.APPEARANCE);
  else write(STORAGE_KEYS.APPEARANCE, choice);
  const stored = checkAppearance(read(STORAGE_KEYS.APPEARANCE)) === choice;
  if (window.appAppearance) {
    window.appAppearance.wahl = stored ? null : choice;
    window.appAppearance.apply();
  }
  return stored;
}

export function appearanceChoice(root: HTMLElement, signal: AbortSignal): void {
  const group = root.querySelector<HTMLElement>('[data-app-appearance-choice]');
  if (!group) return;
  const buttons = [...group.querySelectorAll<HTMLElement>('[data-app-appearance]')];
  const show = () => mark(buttons, (k) => k.dataset.appAppearance === readAppearance());
  show();
  document.addEventListener('app-appearance', show, { signal });
  group.addEventListener(
    'click',
    (e) => {
      const button = (e.target as HTMLElement).closest<HTMLElement>('[data-app-appearance]');
      if (!button) return;
      setAppearance(checkAppearance(button.dataset.appAppearance));
      show();
    },
    { signal },
  );
}
