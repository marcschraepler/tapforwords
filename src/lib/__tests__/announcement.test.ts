// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { announce } from '../client/announcement';
import { hiddenUpdate } from '../client/update';

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
});

describe('Sprechhilfe: announcements', () => {
  it('writes after an image into the region of the open dialog, otherwise of the page', () => {
    vi.stubGlobal('requestAnimationFrame', (f: () => void) => f());
    document.body.innerHTML = '<p data-app-announcement></p><dialog><p data-app-announcement></p></dialog>';
    const [page, imDialog] = document.querySelectorAll('[data-app-announcement]');
    announce('Geleert');
    expect(page.textContent).toBe('Geleert');
    document.querySelector('dialog')!.open = true;
    announce('Keine Stimme');
    expect(imDialog.textContent).toBe('Keine Stimme');
  });
});

describe('Sprechhilfe: version line', () => {
  it('opens the dialog by keyboard, not by a short tap', () => {
    document.body.innerHTML = '<button data-app-version></button><dialog><button data-app-update-load></button><p data-app-update-message></p></dialog>';
    const dialog = document.querySelector('dialog')!;
    dialog.showModal = vi.fn();
    hiddenUpdate(dialog, new AbortController().signal);
    const button = document.querySelector('[data-app-version]')!;
    button.dispatchEvent(new MouseEvent('click', { detail: 1 }));
    expect(dialog.showModal).not.toHaveBeenCalled();
    button.dispatchEvent(new MouseEvent('click', { detail: 0 }));
    expect(dialog.showModal).toHaveBeenCalledTimes(1);
  });

  const LATEST = { build: 'b2', version: '1.1.0' };
  const page = (build: string, version: string) => {
    document.body.innerHTML = `<button data-app-version></button><dialog data-build="${build}" data-version="${version}" data-base="/fr/" data-running="running" data-current="current" data-updated="updated, before {alt}" data-not-updated="not yet {neu}" data-offline="offline" data-error="error" data-close="Close"><p data-app-update-message></p><button data-app-update-load></button><button data-app-update-close>Cancel</button></dialog>`;
    const dialog = document.querySelector('dialog')!;
    dialog.showModal = vi.fn(() => void (dialog.open = true));
    const newLoad = vi.fn();
    hiddenUpdate(dialog, new AbortController().signal, newLoad);
    return { dialog, newLoad, load: dialog.querySelector<HTMLButtonElement>('[data-app-update-load]')!, message: () => dialog.querySelector('[data-app-update-message]')!.textContent };
  };
  const press = async (build: string, version: string) => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(LATEST))));
    const p = page(build, version);
    p.dialog.showModal();
    p.load.click();
    await vi.waitFor(() => expect(p.message() !== 'running' || p.newLoad.mock.calls.length > 0).toBe(true));
    return p;
  };

  it('says after reloading which version was replaced, and only once', async () => {
    expect((await press('b1', '1.0.0')).newLoad).toHaveBeenCalledTimes(1);
    const after = page('b2', '1.1.0');
    expect(after.dialog.open).toBe(true);
    expect(after.message()).toBe('updated, before 1.0.0 (b1)');
    expect(after.load.hidden).toBe(true);
    expect(after.dialog.querySelector('[data-app-update-close]')!.textContent).toBe('Close');
    expect(page('b2', '1.1.0').dialog.open).toBe(false);
  });

  it('admits when the old version is still running after reloading', async () => {
    await press('b1', '1.0.0');
    const after = page('b1', '1.0.0');
    expect(after.message()).toBe('not yet 1.1.0 (b2)');
    expect(after.load.hidden).toBe(false);
  });

  it('shows a newer version at the version line and opens on a short tap then', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(LATEST))));
    for (const [build, newer] of [['b1', true], ['b2', false]] as const) {
      document.body.innerHTML = `<button data-app-version><span data-app-version-new hidden></span></button><dialog data-build="${build}" data-available="new: {neu}"><p data-app-update-message></p><button data-app-update-load></button></dialog>`;
      const dialog = document.querySelector('dialog')!;
      dialog.showModal = vi.fn();
      hiddenUpdate(dialog, new AbortController().signal);
      const hint = document.querySelector<HTMLElement>('[data-app-version-new]')!;
      await vi.waitFor(() => expect(hint.textContent).toBe('new: 1.1.0'));
      expect(hint.hidden).toBe(!newer);
      document.querySelector('[data-app-version]')!.dispatchEvent(new MouseEvent('click', { detail: 1 }));
      expect(dialog.showModal).toHaveBeenCalledTimes(newer ? 1 : 0);
    }
  });

  it('says when nothing newer exists', async () => {
    const p = await press('b2', '1.1.0');
    expect(p.newLoad).not.toHaveBeenCalled();
    expect(p.message()).toBe('current');
  });
});
