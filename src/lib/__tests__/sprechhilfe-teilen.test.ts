// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { kannTextTeilen, kopiereText, teileText } from '../client/sprechhilfe-teilen';

const setze = (name: string, wert: unknown) => Object.defineProperty(navigator, name, { configurable: true, value: wert });

afterEach(() => {
  for (const name of ['share', 'canShare', 'clipboard']) Reflect.deleteProperty(navigator, name);
  vi.restoreAllMocks();
});

describe('Text teilen', () => {
  it('kennt kein Teilen ohne share und lehnt Text ab, wenn canShare ihn ablehnt', () => {
    expect(kannTextTeilen()).toBe(false);
    setze('share', async () => undefined);
    expect(kannTextTeilen()).toBe(true);
    setze('canShare', () => false);
    expect(kannTextTeilen()).toBe(false);
  });

  it('übergibt genau den Text und unterscheidet Abbruch und Fehler', async () => {
    const aufrufe: unknown[] = [];
    setze('share', async (d: unknown) => void aufrufe.push(d));
    expect(await teileText('Hallo')).toBe('geteilt');
    expect(aufrufe).toEqual([{ text: 'Hallo' }]);
    setze('share', async () => { throw new DOMException('x', 'AbortError'); });
    expect(await teileText('Hallo')).toBe('abgebrochen');
    setze('share', async () => { throw new Error('x'); });
    expect(await teileText('Hallo')).toBe('fehler');
  });

  it('kopiert über die Zwischenablage, sonst über execCommand, und meldet das Scheitern', async () => {
    const kopiert: string[] = [];
    setze('clipboard', { writeText: async (t: string) => void kopiert.push(t) });
    expect(await kopiereText('A')).toBe(true);
    expect(kopiert).toEqual(['A']);
    setze('clipboard', { writeText: async () => { throw new Error('nein'); } });
    const exec = vi.fn(() => true);
    (document as unknown as { execCommand: () => boolean }).execCommand = exec;
    expect(await kopiereText('B')).toBe(true);
    expect(exec).toHaveBeenCalledOnce();
    expect(document.querySelector('textarea')).toBeNull();
    exec.mockReturnValue(false);
    expect(await kopiereText('C')).toBe(false);
  });
});
