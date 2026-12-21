// @vitest-environment jsdom
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { STORAGE_KEYS } from '../constants';
import { appContent } from '../app';

vi.mock('../client/turnstile', () => ({ botProtection: () => async () => {} }));

const page = (path: string) => resolve(process.cwd(), `dist/de/${path}index.html`);
const f = appContent('de');

const load = async (path: string) => {
  const dok = new DOMParser().parseFromString(readFileSync(page(path), 'utf8'), 'text/html');
  document.body.innerHTML = dok.body.innerHTML;
  vi.resetModules();
  await import('../client/app');
};
const notice = () => document.querySelector<HTMLElement>('.sh-spalte-ausprobieren');
const root = () => document.querySelector<HTMLElement>('[data-sprechhilfe]')!;
const next = () => document.querySelector<HTMLElement>('[data-sh-seite="1"]')!.click();

describe.skipIf(!existsSync(page('')))('Desktop hint', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    history.replaceState(null, '', '/de/');
  });
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('shows the Durst hint on page 1 of the board and the general one on page 2', async () => {
    await load('');
    expect(notice()!.textContent).toBe(f.desktop.tryOut);
    next();
    expect(notice()!.textContent).toBe(f.desktop.tryOutGeneral);
  });

  it('shows the general hint if Durst is hidden or changed', async () => {
    localStorage.setItem(STORAGE_KEYS.TILES, JSON.stringify({ durst: { w: 'Trinken' } }));
    await load('');
    expect(notice()!.textContent).toBe(f.desktop.tryOutGeneral);
  });

  it('hides the hint in arrange mode without giving up space', async () => {
    history.replaceState(null, '', '/de/#kacheln-anordnen');
    await load('');
    await vi.waitFor(() => expect(root().dataset.shModus).toBe('anordnen'));
    expect(notice()!.hasAttribute('data-leer')).toBe(true);
  });

  it.each([['write/', f.desktop.tryOutWrite], ['draw/', f.desktop.tryOutDraw]])('shows its own hint on %s', async (path, text) => {
    await load(path);
    expect(notice()!.textContent).toBe(text);
  });

  it('has no hint in the help', async () => {
    await load('help/');
    expect(notice()).toBeNull();
  });
});
