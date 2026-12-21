import { checkAppearance, type Appearance } from '../appearance';
import { remove, read, write, STORAGE_KEYS } from './storage';
import { mark } from './choice';

/** From `APPEARANCE_SCRIPT`; `wahl` bridges a browser that refuses to save. */
declare global {
  interface Window {
    shDarstellung?: { wahl: Appearance | null; read: () => Appearance; apply: () => void };
  }
}

export const readAppearance = (): Appearance => window.shDarstellung?.read() ?? checkAppearance(read(STORAGE_KEYS.APPEARANCE));

/** Takes effect immediately; `false` if the browser refuses to save. */
export function setAppearance(choice: Appearance): boolean {
  if (choice === 'hell') remove(STORAGE_KEYS.APPEARANCE);
  else write(STORAGE_KEYS.APPEARANCE, choice);
  const stored = checkAppearance(read(STORAGE_KEYS.APPEARANCE)) === choice;
  if (window.shDarstellung) {
    window.shDarstellung.wahl = stored ? null : choice;
    window.shDarstellung.apply();
  }
  return stored;
}

export function appearanceChoice(root: HTMLElement, signal: AbortSignal): void {
  const group = root.querySelector<HTMLElement>('[data-sh-darstellung-wahl]');
  if (!group) return;
  const buttons = [...group.querySelectorAll<HTMLElement>('[data-sh-darstellung]')];
  const show = () => mark(buttons, (k) => k.dataset.shDarstellung === readAppearance());
  show();
  document.addEventListener('sh-darstellung', show, { signal });
  group.addEventListener(
    'click',
    (e) => {
      const button = (e.target as HTMLElement).closest<HTMLElement>('[data-sh-darstellung]');
      if (!button) return;
      setAppearance(checkAppearance(button.dataset.shDarstellung));
      show();
    },
    { signal },
  );
}
