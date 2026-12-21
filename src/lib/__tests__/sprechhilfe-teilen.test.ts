// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { kannTextTeilen, kopiereText, teileText } from '../client/sprechhilfe-teilen';

const setze = (name: string, wert: unknown) => Object.defineProperty(navigator, name, { configurable: true, value: wert });

afterEach(() => {
  for (const name of ['share', 'canShare', 'clipboard']) Reflect.deleteProperty(navigator, name);
  vi.restoreAllMocks();
});

describe('Share text', () => {
  it('knows no sharing without share and rejects text if canShare rejects it', () => {
    expect(kannTextTeilen()).toBe(false);
    setze('share', async () => undefined);
    expect(kannTextTeilen()).toBe(true);
    setze('canShare', () => false);
    expect(kannTextTeilen()).toBe(false);
  });

  it('passes exactly the text and distinguishes abort and error', async () => {
    const aufrufe: unknown[] = [];
    setze('share', async (d: unknown) => void aufrufe.push(d));
    expect(await teileText('Hallo')).toBe('geteilt');
    expect(aufrufe).toEqual([{ text: 'Hallo' }]);
    setze('share', async () => { throw new DOMException('x', 'AbortError'); });
    expect(await teileText('Hallo')).toBe('abgebrochen');
    setze('share', async () => { throw new Error('x'); });
    expect(await teileText('Hallo')).toBe('fehler');
  });

  it('copies via the clipboard, otherwise via execCommand, and reports failure', async () => {
    const kopiert: string[] = [];
    setze('clipboard', { writeText: async (t: string) => void kopiert.push(t) });
    expect(await kopiereText('A')).toBe(true);
    expect(kopiert).toEqual(['A']);
    setze('clipboard', { writeText: async () => { throw new Error('no'); } });
    const exec = vi.fn(() => true);
    (document as unknown as { execCommand: () => boolean }).execCommand = exec;
    expect(await kopiereText('B')).toBe(true);
    expect(exec).toHaveBeenCalledOnce();
    expect(document.querySelector('textarea')).toBeNull();
    exec.mockReturnValue(false);
    expect(await kopiereText('C')).toBe(false);
  });
});
