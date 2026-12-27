// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { announce } from '../client/announcement';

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
