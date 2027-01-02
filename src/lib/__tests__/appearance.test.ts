// @vitest-environment jsdom
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { appearanceChoice, readAppearance, readOption, setAppearance, setOption } from '../client/appearance';
import { STORAGE_KEYS } from '../constants';
import { appContent, LANGUAGES } from '../app';
import { APPEARANCE_SCRIPT, APPEARANCES, BAR_DARK, checkAppearance, DISPLAY_OPTION_NAMES, DISPLAY_OPTIONS } from '../appearance';
import { APPEARANCE_TEXTS } from '../appearance-texts';
import { BACK_SETTINGS } from '../order';
import { buildBackup, readBackup } from '../backup';
import { offlinePages } from '../worker';
import { cleanPath } from '../umami-track';

const KEY = STORAGE_KEYS.APPEARANCE;
const file = (path: string) => resolve(process.cwd(), `dist${path}index.html`);
const css = readFileSync(resolve(process.cwd(), 'src/styles/global.css'), 'utf8');

/** Simulated media queries: `system` is the dark device, `rechner` the phone frame on the screen. */
const medien = { system: false, rechner: false };
const listener: (() => void)[] = [];
let from: AbortController;

function start(app = true): void {
  document.head.innerHTML = `<meta name="theme-color" content="#F2F2F7"><meta name="color-scheme" content="only light">${app ? '<script data-app-appearance-script type="text/plain"></script>' : ''}`;
  new Function(APPEARANCE_SCRIPT)();
}
const dark = () => document.documentElement.classList.contains('dark');
const meta = (name: string) => document.querySelector<HTMLMetaElement>(`meta[name="${name}"]`)!.content;

beforeEach(() => {
  from = new AbortController();
  // The script binds to window and document; without the signal the listeners would leak into later tests.
  for (const target of [window, document]) {
    const real = target.addEventListener.bind(target) as (a: string, f: EventListener, o?: AddEventListenerOptions) => void;
    vi.spyOn(target, 'addEventListener').mockImplementation(((a: string, f: EventListener, o?: AddEventListenerOptions) => real(a, f, { signal: from.signal, ...o })) as never);
  }
  Object.assign(medien, { system: false, rechner: false });
  listener.length = 0;
  vi.stubGlobal('matchMedia', (q: string) => ({
    get matches() {
      return q.includes('prefers-color-scheme') ? medien.system : medien.rechner;
    },
    addEventListener: (_: string, f: () => void) => listener.push(f),
  }));
});
afterEach(() => {
  from.abort();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
  delete window.appAppearance;
  document.documentElement.className = '';
  document.head.innerHTML = '';
  document.body.innerHTML = '';
});

describe('Appearance: values and default', () => {
  it('knows three values and otherwise falls back to light', () => {
    for (const raw of [null, undefined, '', 'dark', 1, {}]) expect(checkAppearance(raw)).toBe('system');
    expect(APPEARANCES.map(checkAppearance)).toEqual(['hell', 'dunkel', 'system']);
  });

  it.each([null, '', 'dark', 'system'])('follows a dark device with saved value %s', (value) => {
    medien.system = true;
    if (value !== null) localStorage.setItem(KEY, value);
    start();
    expect(dark()).toBe(true);
    expect([meta('theme-color'), meta('color-scheme')]).toEqual([BAR_DARK, 'dark']);
  });

  it('stays light on a dark device when light was chosen', () => {
    medien.system = true;
    localStorage.setItem(KEY, 'hell');
    start();
    expect(dark()).toBe(false);
    expect([meta('theme-color'), meta('color-scheme')]).toEqual(['#F2F2F7', 'only light']);
  });

  it('with dark also colors the browser bar and system fields, independent of the device', () => {
    localStorage.setItem(KEY, 'dunkel');
    start();
    expect(dark()).toBe(true);
    expect([meta('theme-color'), meta('color-scheme')]).toEqual([BAR_DARK, 'dark']);
    expect(css).toContain(`--tfw-canvas: ${BAR_DARK};`);
  });

  it('also darkens the website around the phone frame on a computer', () => {
    medien.rechner = true;
    localStorage.setItem(KEY, 'dunkel');
    start();
    expect(dark()).toBe(true);
    expect([meta('theme-color'), meta('color-scheme')]).toEqual([BAR_DARK, 'dark']);
  });

  it('stays light without readable storage', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError');
    });
    expect(() => start()).not.toThrow();
    expect(dark()).toBe(false);
  });
});

describe('Appearance: switching', () => {
  it('follows the device immediately with “Wie mein Gerät”, not with a fixed choice', () => {
    setAppearance('system');
    start();
    const device = (an: boolean) => {
      medien.system = an;
      listener.forEach((f) => f());
    };
    device(true);
    expect(dark()).toBe(true);
    setAppearance('hell');
    expect(dark()).toBe(false);
    setAppearance('dunkel');
    device(false);
    expect(dark()).toBe(true);
    expect(meta('theme-color')).toBe(BAR_DARK);
    setAppearance('hell');
    expect(meta('theme-color')).toBe('#F2F2F7');
  });

  it('takes over a change from another tab', () => {
    start();
    localStorage.setItem(KEY, 'dunkel');
    window.dispatchEvent(new StorageEvent('storage', { key: KEY }));
    expect(dark()).toBe(true);
  });

  it('on page change makes the new app page dark before the swap, but not a page without the script', () => {
    localStorage.setItem(KEY, 'dunkel');
    start();
    const toggle = (head: string) => {
      const updated = new DOMParser().parseFromString(`<html><head>${head}</head></html>`, 'text/html');
      document.dispatchEvent(Object.assign(new Event('astro:before-swap'), { newDocument: updated }));
      return updated.documentElement.classList.contains('dark');
    };
    expect(toggle('<script data-app-appearance-script></script>')).toBe(true);
    expect(toggle('')).toBe(false);
  });
});

describe('Appearance: saving and selection', () => {
  it('saves the choice, removes it for system and leaves other data untouched', () => {
    localStorage.setItem(STORAGE_KEYS.TILE_SIZE, 'gross');
    start();
    expect(setAppearance('hell')).toBe(true);
    expect(localStorage.getItem(KEY)).toBe('hell');
    expect(setAppearance('system')).toBe(true);
    expect(localStorage.getItem(KEY)).toBeNull();
    expect(localStorage.getItem(STORAGE_KEYS.TILE_SIZE)).toBe('gross');
    expect(BACK_SETTINGS).toContain(KEY);
  });

  it('applies until reload if the browser refuses to save', () => {
    start();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    expect(setAppearance('dunkel')).toBe(false);
    expect(readAppearance()).toBe('dunkel');
    expect(dark()).toBe(true);
    expect(setAppearance('system')).toBe(true);
    expect(dark()).toBe(false);
  });

  it.skipIf(!existsSync(file('/de/help/appearance/')))('a tap takes effect immediately, sets the checkmark and stays on the page', () => {
    start();
    const dok = new DOMParser().parseFromString(readFileSync(file('/de/help/appearance/'), 'utf8'), 'text/html');
    const root = document.importNode(dok.querySelector<HTMLElement>('[data-app-root]')!, true);
    document.body.append(root);
    appearanceChoice(root, from.signal);
    const radios = [...root.querySelectorAll<HTMLElement>('[role="radio"]')];
    const chosen = () => radios.filter((r) => r.getAttribute('aria-checked') === 'true').map((r) => r.textContent!.trim());
    expect(radios.map((r) => r.textContent!.trim())).toEqual(['Hell', 'Dunkel', 'Wie mein Gerät']);
    expect(chosen()).toEqual(['Wie mein Gerät']);
    const before = location.href;
    radios[1]!.click();
    expect(chosen()).toEqual(['Dunkel']);
    expect(dark()).toBe(true);
    expect(location.href).toBe(before);
    expect(root.querySelector('.app-back')!.getAttribute('href')).toBe('/de/help/');
  });
});

describe('Larger text and high contrast', () => {
  const classes = () => DISPLAY_OPTION_NAMES.filter((name) => document.documentElement.classList.contains(DISPLAY_OPTIONS[name].css));

  it('are off without a stored value or with a foreign one', () => {
    localStorage.setItem(STORAGE_KEYS.LARGER_TEXT, 'true');
    start();
    expect(classes()).toEqual([]);
  });

  it.each(['hell', 'dunkel', 'system'] as const)('combine freely with %s and change nothing about it', (appearance) => {
    medien.system = true;
    start();
    setAppearance(appearance);
    const before = dark();
    for (const on of [['largerText'], ['highContrast'], ['largerText', 'highContrast'], []] as const) {
      for (const name of DISPLAY_OPTION_NAMES) expect(setOption(name, (on as readonly string[]).includes(name))).toBe(true);
      expect(classes()).toEqual(on);
      expect([dark(), readAppearance()]).toEqual([before, appearance]);
    }
    expect([STORAGE_KEYS.LARGER_TEXT, STORAGE_KEYS.HIGH_CONTRAST].map((k) => localStorage.getItem(k))).toEqual([null, null]);
  });

  it('follow another tab and apply before a page change is shown', () => {
    start();
    localStorage.setItem(STORAGE_KEYS.HIGH_CONTRAST, 'an');
    window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEYS.HIGH_CONTRAST }));
    expect(classes()).toEqual(['highContrast']);
    const updated = new DOMParser().parseFromString('<html><head><script data-app-appearance-script></script></head></html>', 'text/html');
    document.dispatchEvent(Object.assign(new Event('astro:before-swap'), { newDocument: updated }));
    expect(updated.documentElement.classList.contains(DISPLAY_OPTIONS.highContrast.css)).toBe(true);
  });

  it('apply until reload if the browser refuses to save', () => {
    start();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    expect(setOption('largerText', true)).toBe(false);
    expect([readOption('largerText'), classes()]).toEqual([true, ['largerText']]);
    expect(setOption('largerText', false)).toBe(true);
    expect(classes()).toEqual([]);
  });

  it('count as settings: deleting own content keeps them', () => {
    for (const name of DISPLAY_OPTION_NAMES) expect(BACK_SETTINGS).toContain(DISPLAY_OPTIONS[name].key);
  });

  it('are in the backup only when switched on, and a file never switches them off', () => {
    const save = (...on: ('largerText' | 'highContrast')[]) => JSON.stringify(buildBackup(['Hallo.'], [], {}, new Date(), undefined, {}, undefined, 'standard', 'system', {}, {}, undefined, on));
    expect(readBackup(save())).not.toHaveProperty('anzeige');
    expect(readBackup(save('highContrast'))!.anzeige).toEqual(['highContrast']);
    expect(readBackup(save('largerText', 'highContrast'))!.anzeige).toEqual(['largerText', 'highContrast']);
    expect(readBackup(JSON.stringify({ ...JSON.parse(save()), grosseSchrift: 'ja', hoherKontrast: 1 }))).not.toHaveProperty('anzeige');
  });

  it('have their own names in every language', () => {
    for (const s of LANGUAGES) {
      const t = APPEARANCE_TEXTS[s];
      expect(new Set([t.titel, t.hell, t.dunkel, t.system, t.largerText, t.highContrast]).size, s).toBe(6);
      if (s !== 'en') expect([t.largerText, t.highContrast], s).not.toEqual([APPEARANCE_TEXTS.en.largerText, APPEARANCE_TEXTS.en.highContrast]);
    }
  });
});

describe('Appearance: backup', () => {
  const save = (d?: 'hell' | 'dunkel' | 'system') => buildBackup(['Hallo.'], [], {}, new Date(), undefined, {}, undefined, 'standard', d);
  it('writes the choice only if it is not system, and reads it back', () => {
    expect(save()).not.toHaveProperty('darstellung');
    expect(save('system')).not.toHaveProperty('darstellung');
    for (const d of ['dunkel', 'hell'] as const) expect(readBackup(JSON.stringify(save(d)))!.darstellung).toBe(d);
  });

  it('keeps reading older and faulty backups', () => {
    for (const appearance of [undefined, 'system', 'schwarz', 1]) {
      const content = readBackup(JSON.stringify({ ...save(), darstellung: appearance }))!;
      expect(content.saetze).toEqual(['Hallo.']);
      expect(content).not.toHaveProperty('darstellung');
    }
  });
});

describe('Appearance: pages', () => {
  it('has its own texts in every language and is in the offline cache', () => {
    for (const s of LANGUAGES) {
      const t = APPEARANCE_TEXTS[s];
      expect(new Set([t.titel, t.hell, t.dunkel, t.system]).size, s).toBe(4);
      if (s !== 'en') expect([t.titel, t.hell, t.dunkel, t.system], s).not.toContain(APPEARANCE_TEXTS.en.titel);
      expect(offlinePages(s)).toContain(appContent(s).pfade.darstellung);
    }
    expect(cleanPath('/de/help/appearance/')).toBe('/de/help/appearance/');
  });

  it.skipIf(!existsSync(file('/de/')))('is in the head of every app page, not on the website', () => {
    for (const path of ['/', '/de/', '/de/write/', '/pl/help/appearance/', '/de/my-card/print/']) expect(readFileSync(file(path), 'utf8'), path).toContain('data-app-appearance-script');
    for (const path of ['/about/', '/de/background/', '/contact/', '/privacy/', '/de/legal-notice/']) expect(readFileSync(file(path), 'utf8'), path).toContain('data-app-appearance-script');
  });
});

/** Relative luminance according to WCAG 2.2. */
const light = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
const contrast = (a: string, b: string) => (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05);

describe.each([
  ['hell', css.slice(css.indexOf(':root {'), css.indexOf('.dark .app {'))],
  ['dunkel', css.slice(css.indexOf('html.dark {'))],
])('Darstellung: Kontrast %s', (mode, block) => {
  const w = (name: string) => block.match(new RegExp(`--tfw-${name}:\\s*(#[0-9A-Fa-f]{6})`))![1]!;
  const text: [string, string][] = [
    ...['canvas', 'surface', 'surface-secondary'].flatMap((g): [string, string][] => [['ink', g], ['muted', g], ['primary', g], ['primary-active', g], ['danger-ink', g]]),
    ['ink', 'soft-blue'], ['primary-active', 'soft-blue'], ['success-ink', 'success-bg'], ['danger-ink', 'danger-bg'],
  ];
  it.each(text)('text %s on %s reaches 4.5:1', (a, b) => expect(contrast(w(a), w(b))).toBeGreaterThanOrEqual(4.5));
  it.each(['fill', 'fill-active', 'card-header'])('white text on %s reaches 4.5:1', (a) => expect(contrast('#FFFFFF', w(a))).toBeGreaterThanOrEqual(4.5));
  it('the focus ring reaches 3:1 on every surface', () => {
    for (const g of ['canvas', 'surface', 'surface-secondary', 'soft-blue']) expect(contrast(w('focus'), w(g)), g).toBeGreaterThanOrEqual(3);
  });
  it('button outlines reach 3:1', () => {
    for (const g of ['canvas', 'surface']) expect(contrast(w('control-border-button'), w(g)), g).toBeGreaterThanOrEqual(3);
  });
  it.runIf(mode === 'dunkel')('borders and switches reach 3:1', () => {
    for (const r of ['control-border', 'control-border-strong', 'chevron', 'switch-on', 'switch-off']) for (const g of ['canvas', 'surface']) expect(contrast(w(r), w(g)), `${r} on ${g}`).toBeGreaterThanOrEqual(3);
    for (const s of ['switch-on', 'switch-off']) expect(contrast('#FFFFFF', w(s)), s).toBeGreaterThanOrEqual(3);
  });
});

describe.each([
  ['light', [':root {', 'html.app-high-contrast {']],
  ['dark', [':root {', 'html.dark {', 'html.app-high-contrast {', 'html.dark.app-high-contrast {']],
] as const)('High contrast: %s', (_, blocks) => {
  // In the order of the cascade: the last block that names a token wins.
  const w = (name: string) => blocks.map((b) => css.slice(css.indexOf(b), css.indexOf('}', css.indexOf(b))).match(new RegExp(`--tfw-${name}:\\s*(#[0-9A-Fa-f]{6})`))?.[1]).filter(Boolean).at(-1)!;
  const grounds = ['canvas', 'surface', 'surface-secondary'];
  it('text reaches 7:1 on every surface', () => {
    for (const g of grounds) for (const a of ['ink', 'muted', 'primary', 'primary-active', 'danger-ink', 'success-ink']) expect(contrast(w(a), w(g)), `${a} on ${g}`).toBeGreaterThanOrEqual(7);
    for (const [a, g] of [['ink', 'soft-blue'], ['primary-active', 'soft-blue'], ['success-ink', 'success-bg'], ['danger-ink', 'danger-bg']] as const) expect(contrast(w(a), w(g)), `${a} on ${g}`).toBeGreaterThanOrEqual(7);
    for (const g of ['fill', 'fill-active', 'card-header']) expect(contrast('#FFFFFF', w(g)), g).toBeGreaterThanOrEqual(7);
  });
  it('lines, arrows, switches and the focus ring reach 3:1', () => {
    for (const g of ['canvas', 'surface']) for (const a of ['divider', 'control-border', 'control-border-strong', 'control-border-button', 'chevron', 'switch-on', 'switch-off', 'focus']) expect(contrast(w(a), w(g)), `${a} on ${g}`).toBeGreaterThanOrEqual(3);
    for (const s of ['switch-on', 'switch-off']) expect(contrast('#FFFFFF', w(s)), s).toBeGreaterThanOrEqual(3);
  });
});
