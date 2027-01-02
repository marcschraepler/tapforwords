import { checkAppearance, DISPLAY_OPTION_NAMES, DISPLAY_OPTIONS, OPTION_ON, type Appearance, type DisplayOption } from '../appearance';
import { remove, read, write, STORAGE_KEYS } from './storage';
import { mark } from './choice';

/** From `APPEARANCE_SCRIPT`; `wahl` and `options` bridge a browser that refuses to save. */
declare global {
  interface Window {
    appAppearance?: {
      wahl: Appearance | null;
      options: Partial<Record<DisplayOption, boolean>>;
      read: () => Appearance;
      readOption: (name: DisplayOption) => boolean;
      apply: () => void;
    };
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

const storedOption = (name: DisplayOption): boolean => read(DISPLAY_OPTIONS[name].key) === OPTION_ON;
export const readOption = (name: DisplayOption): boolean => window.appAppearance?.readOption(name) ?? storedOption(name);

/** Takes effect immediately; `false` if the browser refuses to save. */
export function setOption(name: DisplayOption, on: boolean): boolean {
  if (on) write(DISPLAY_OPTIONS[name].key, OPTION_ON);
  else remove(DISPLAY_OPTIONS[name].key);
  const stored = storedOption(name) === on;
  if (window.appAppearance) {
    if (stored) delete window.appAppearance.options[name];
    else window.appAppearance.options[name] = on;
    window.appAppearance.apply();
  }
  return stored;
}

function displayOptions(root: HTMLElement, signal: AbortSignal): void {
  for (const name of DISPLAY_OPTION_NAMES) {
    const button = root.querySelector<HTMLElement>(`[data-app-display-option="${name}"]`);
    if (!button) continue;
    const show = () => button.setAttribute('aria-checked', String(readOption(name)));
    show();
    document.addEventListener('app-appearance', show, { signal });
    button.addEventListener('click', () => (setOption(name, !readOption(name)), show()), { signal });
  }
}

export function appearanceChoice(root: HTMLElement, signal: AbortSignal): void {
  displayOptions(root, signal);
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
