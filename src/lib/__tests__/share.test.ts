// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { canShareText, copyText, partsText } from '../client/share';

const set = (name: string, value: unknown) => Object.defineProperty(navigator, name, { configurable: true, value: value });

afterEach(() => {
  for (const name of ['share', 'canShare', 'clipboard']) Reflect.deleteProperty(navigator, name);
  vi.restoreAllMocks();
});

describe('Share text', () => {
  it('knows no sharing without share and rejects text if canShare rejects it', () => {
    expect(canShareText()).toBe(false);
    set('share', async () => undefined);
    expect(canShareText()).toBe(true);
    set('canShare', () => false);
    expect(canShareText()).toBe(false);
  });

  it('passes exactly the text and distinguishes abort and error', async () => {
    const calls: unknown[] = [];
    set('share', async (d: unknown) => void calls.push(d));
    expect(await partsText('Hallo')).toBe('geteilt');
    expect(calls).toEqual([{ text: 'Hallo' }]);
    set('share', async () => { throw new DOMException('x', 'AbortError'); });
    expect(await partsText('Hallo')).toBe('abgebrochen');
    set('share', async () => { throw new Error('x'); });
    expect(await partsText('Hallo')).toBe('fehler');
  });

  it('copies via the clipboard, otherwise via execCommand, and reports failure', async () => {
    const copied: string[] = [];
    set('clipboard', { writeText: async (t: string) => void copied.push(t) });
    expect(await copyText('A')).toBe(true);
    expect(copied).toEqual(['A']);
    set('clipboard', { writeText: async () => { throw new Error('no'); } });
    const exec = vi.fn(() => true);
    (document as unknown as { execCommand: () => boolean }).execCommand = exec;
    expect(await copyText('B')).toBe(true);
    expect(exec).toHaveBeenCalledOnce();
    expect(document.querySelector('textarea')).toBeNull();
    exec.mockReturnValue(false);
    expect(await copyText('C')).toBe(false);
  });
});
