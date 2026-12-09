// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { haptik, haptikAktiv, setzeHaptikAktiv } from '../client/haptik';
import { halteWachSolangeOffen } from '../client/sprechhilfe-wakelock';

describe('haptik', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal('navigator', { vibrate: vi.fn(() => true) });
    window.matchMedia = vi.fn().mockReturnValue({ matches: false }) as unknown as typeof window.matchMedia;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('ist standardmäßig aktiv und respektiert den Nutzerschalter', () => {
    expect(haptikAktiv()).toBe(true);
    haptik('leicht');
    expect(navigator.vibrate).toHaveBeenCalledWith(10);

    setzeHaptikAktiv(false);
    expect(haptikAktiv()).toBe(false);
    (navigator.vibrate as ReturnType<typeof vi.fn>).mockClear();
    haptik('erfolg');
    expect(navigator.vibrate).not.toHaveBeenCalled();

    setzeHaptikAktiv(true);
    expect(haptikAktiv()).toBe(true);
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
