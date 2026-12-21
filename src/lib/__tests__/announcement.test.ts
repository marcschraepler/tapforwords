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
});
