// @vitest-environment jsdom
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { appContent } from '../app';
import { PUBLIC_TEXTS } from '../public-texts';

vi.mock('../client/turnstile', () => ({ botProtection: () => async () => {} }));

const page = (path: string) => resolve(process.cwd(), `dist/de/${path}index.html`);
const f = appContent('de');

const load = async (path: string) => {
  const dok = new DOMParser().parseFromString(readFileSync(page(path), 'utf8'), 'text/html');
  document.body.innerHTML = dok.body.innerHTML;
  vi.resetModules();
  await import('../client/app');
};
const notice = () => document.querySelector<HTMLElement>('.app-column-try');
const root = () => document.querySelector<HTMLElement>('[data-app-root]')!;
const next = () => document.querySelector<HTMLElement>('[data-app-page="1"]')!.click();

describe.skipIf(!existsSync(page('')))('Desktop hint', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    history.replaceState(null, '', '/de/');
  });
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('keeps the same hint on every page of the board', async () => {
    await load('');
    expect(notice()!.textContent).toBe(PUBLIC_TEXTS.de.home.instruction);
    next();
    expect(notice()!.textContent).toBe(PUBLIC_TEXTS.de.home.instruction);
  });

  it('hides the hint in arrange mode without giving up space', async () => {
    history.replaceState(null, '', '/de/#kacheln-anordnen');
    await load('');
    await vi.waitFor(() => expect(root().dataset.appMode).toBe('anordnen'));
    expect(notice()!.hasAttribute('data-empty')).toBe(true);
  });

  it.each([['write/', f.desktop.tryOutWrite], ['draw/', f.desktop.tryOutDraw]])('shows its own hint on %s', async (path, text) => {
    await load(path);
    expect(notice()!.textContent).toBe(text);
  });

  it('leaves it out beside the card, whose description already says the same', async () => {
    await load('my-card/');
    expect(notice()).toBeNull();
  });

  it('keeps the space empty in the help', async () => {
    await load('help/');
    expect(notice()!.hasAttribute('data-empty')).toBe(true);
  });
});
