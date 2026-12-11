// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { haptik, haptikAktiv } from '../client/haptik';
import { STORAGE_KEYS } from '../constants';
import { halteWachSolangeOffen } from '../client/sprechhilfe-wakelock';
import { walkthrough } from '../client/sprechhilfe-walkthrough';

describe('haptik', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal('navigator', { vibrate: vi.fn(() => true) });
    window.matchMedia = vi.fn().mockReturnValue({ matches: false }) as unknown as typeof window.matchMedia;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('ist standardmäßig aktiv und respektiert ein früher gespeichertes „aus“', () => {
    expect(haptikAktiv()).toBe(true);
    haptik('leicht');
    expect(navigator.vibrate).toHaveBeenCalledWith(10);

    localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_HAPTIK, 'aus');
    expect(haptikAktiv()).toBe(false);
    (navigator.vibrate as ReturnType<typeof vi.fn>).mockClear();
    haptik('erfolg');
    expect(navigator.vibrate).not.toHaveBeenCalled();
  });

  it('respektiert prefers-reduced-motion: reduce', () => {
    window.matchMedia = vi.fn().mockReturnValue({ matches: true }) as unknown as typeof window.matchMedia;
    expect(haptikAktiv()).toBe(false);
    haptik('mittel');
    expect(navigator.vibrate).not.toHaveBeenCalled();
  });
});

describe('sprechhilfe-wakelock', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    document.body.innerHTML = '';
  });

  it('fordert Wake Lock beim Öffnen an und gibt ihn beim Schließen frei', async () => {
    const release = vi.fn().mockResolvedValue(undefined);
    const request = vi.fn().mockResolvedValue({ release, addEventListener: vi.fn() });

    vi.stubGlobal('navigator', { wakeLock: { request } });
    Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true });

    const dialog = document.createElement('dialog');
    document.body.append(dialog);
    const controller = new AbortController();
    halteWachSolangeOffen(dialog, controller.signal);

    dialog.setAttribute('open', '');
    await Promise.resolve();
    await Promise.resolve();
    expect(request).toHaveBeenCalledWith('screen');

    dialog.removeAttribute('open');
    dialog.dispatchEvent(new Event('close'));
    await Promise.resolve();
    expect(release).toHaveBeenCalled();

    controller.abort();
  });
});

describe('sprechhilfe-walkthrough', () => {
  beforeEach(() => {
    localStorage.clear();
    window.matchMedia = vi.fn().mockReturnValue({ matches: false }) as unknown as typeof window.matchMedia;
  });

  afterEach(() => {
    document.body.innerHTML = '';
    vi.unstubAllGlobals();
  });

  it('durchläuft alle 3 Schritte und merkt den Abschluss dauerhaft', () => {
    document.body.innerHTML = `
      <div data-sprechhilfe>
        <aside data-sh-walkthrough data-sh-wt-ende="Fertig" hidden>
          <strong data-sh-wt-titel>Titel</strong>
          <span data-sh-wt-text>Schritt 1</span>
          <button type="button" data-sh-wt-zu>x</button>
        </aside>
        <div data-sh-start>
          <ul><li data-sh-id="durst"><button class="sh-kachel">Durst</button></li></ul>
        </div>
        <dialog data-sh-gross>
          <p data-sh-wt-gross hidden>Schritt 2</p>
        </dialog>
      </div>
    `;
    const root = document.querySelector<HTMLElement>('[data-sprechhilfe]')!;
    const dialog = root.querySelector<HTMLDialogElement>('[data-sh-gross]')!;
    const karte = root.querySelector<HTMLElement>('[data-sh-walkthrough]')!;
    const kachel = root.querySelector<HTMLElement>('.sh-kachel')!;
    const grossText = root.querySelector<HTMLElement>('[data-sh-wt-gross]')!;
    const controller = new AbortController();

    const weiter = walkthrough(root, dialog, controller.signal);
    expect(karte.hidden).toBe(false);
    expect(kachel.classList.contains('sh-kachel-einladung')).toBe(true);

    weiter();
    expect(localStorage.getItem('navigator-sprechhilfe-erstinfo')).not.toBeNull();
    expect(kachel.classList.contains('sh-kachel-einladung')).toBe(false);
    expect(grossText.hidden).toBe(false);

    dialog.dispatchEvent(new Event('close'));
    expect(grossText.hidden).toBe(true);
    expect(root.querySelector('[data-sh-wt-text]')?.textContent).toBe('Fertig');
    expect(localStorage.getItem('navigator-sprechhilfe-erstinfo')).toBe('gesehen');

    controller.abort();
  });

  it('startet auch in der installierten App', () => {
    document.body.innerHTML = `<div data-sprechhilfe><aside data-sh-walkthrough hidden></aside></div>`;
    const root = document.querySelector<HTMLElement>('[data-sprechhilfe]')!;
    const controller = new AbortController();
    localStorage.clear();
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q === '(display-mode: standalone)' }));
    walkthrough(root, null, controller.signal);
    expect(root.querySelector<HTMLElement>('[data-sh-walkthrough]')!.hidden).toBe(false);
    controller.abort();
    vi.unstubAllGlobals();
  });
});
