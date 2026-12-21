// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { sageAn } from '../client/sprechhilfe-ansage';
import { versteckteAktualisierung } from '../client/sprechhilfe-aktualisieren';

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
});

describe('Sprechhilfe: announcements', () => {
  it('writes after an image into the region of the open dialog, otherwise of the page', () => {
    vi.stubGlobal('requestAnimationFrame', (f: () => void) => f());
    document.body.innerHTML = '<p data-sh-ansage></p><dialog><p data-sh-ansage></p></dialog>';
    const [seite, imDialog] = document.querySelectorAll('[data-sh-ansage]');
    sageAn('Geleert');
    expect(seite.textContent).toBe('Geleert');
    document.querySelector('dialog')!.open = true;
    sageAn('Keine Stimme');
    expect(imDialog.textContent).toBe('Keine Stimme');
  });
});

describe('Sprechhilfe: version line', () => {
  it('opens the dialog by keyboard, not by a short tap', () => {
    document.body.innerHTML = '<button data-sh-version></button><dialog><button data-sh-update-laden></button><p data-sh-update-meldung></p></dialog>';
    const dialog = document.querySelector('dialog')!;
    dialog.showModal = vi.fn();
    versteckteAktualisierung(dialog, new AbortController().signal);
    const knopf = document.querySelector('[data-sh-version]')!;
    knopf.dispatchEvent(new MouseEvent('click', { detail: 1 }));
    expect(dialog.showModal).not.toHaveBeenCalled();
    knopf.dispatchEvent(new MouseEvent('click', { detail: 0 }));
    expect(dialog.showModal).toHaveBeenCalledTimes(1);
  });
});
