// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { haptik, haptikAktiv } from '../client/haptik';
import { STORAGE_KEYS } from '../constants';
import { halteWachSolangeOffen } from '../client/sprechhilfe-wakelock';

describe('haptics', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal('navigator', { vibrate: vi.fn(() => true) });
    window.matchMedia = vi.fn().mockReturnValue({ matches: false }) as unknown as typeof window.matchMedia;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('is active by default and respects a previously stored "aus"', () => {
    expect(haptikAktiv()).toBe(true);
    haptik('leicht');
    expect(navigator.vibrate).toHaveBeenCalledWith(10);

    localStorage.setItem(STORAGE_KEYS.SPRECHHILFE_HAPTIK, 'aus');
    expect(haptikAktiv()).toBe(false);
    (navigator.vibrate as ReturnType<typeof vi.fn>).mockClear();
    haptik('erfolg');
    expect(navigator.vibrate).not.toHaveBeenCalled();
  });

  it('respects prefers-reduced-motion: reduce', () => {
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

  it('requests a wake lock on open and releases it on close', async () => {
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
