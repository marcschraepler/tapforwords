// @vitest-environment jsdom
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { STORAGE_KEYS } from '../constants';
import { sprechhilfe } from '../sprechhilfe';

vi.mock('../client/turnstile', () => ({ botSchutz: () => async () => {} }));

const seite = (pfad: string) => resolve(process.cwd(), `dist/de/${pfad}index.html`);
const f = sprechhilfe('de');

const lade = async (pfad: string) => {
  const dok = new DOMParser().parseFromString(readFileSync(seite(pfad), 'utf8'), 'text/html');
  document.body.innerHTML = dok.body.innerHTML;
  vi.resetModules();
  await import('../client/sprechhilfe');
};
const hinweis = () => document.querySelector<HTMLElement>('.sh-spalte-ausprobieren');
const root = () => document.querySelector<HTMLElement>('[data-sprechhilfe]')!;
const naechste = () => document.querySelector<HTMLElement>('[data-sh-seite="1"]')!.click();

describe.skipIf(!existsSync(seite('')))('Desktop hint', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    history.replaceState(null, '', '/de/');
  });
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('shows the Durst hint on page 1 of the board and the general one on page 2', async () => {
    await lade('');
    expect(hinweis()!.textContent).toBe(f.desktop.ausprobieren);
    naechste();
    expect(hinweis()!.textContent).toBe(f.desktop.ausprobierenAllgemein);
  });

  it('shows the general hint if Durst is hidden or changed', async () => {
    localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_KACHELN, JSON.stringify({ durst: { w: 'Trinken' } }));
    await lade('');
    expect(hinweis()!.textContent).toBe(f.desktop.ausprobierenAllgemein);
  });

  it('hides the hint in arrange mode without giving up space', async () => {
    history.replaceState(null, '', '/de/#kacheln-anordnen');
    await lade('');
    await vi.waitFor(() => expect(root().dataset.shModus).toBe('anordnen'));
    expect(hinweis()!.hasAttribute('data-leer')).toBe(true);
  });

  it.each([['write/', f.desktop.ausprobierenSchreiben], ['draw/', f.desktop.ausprobierenZeichnen]])('shows its own hint on %s', async (pfad, text) => {
    await lade(pfad);
    expect(hinweis()!.textContent).toBe(text);
  });

  it('has no hint in the help', async () => {
    await lade('help/');
    expect(hinweis()).toBeNull();
  });
});
