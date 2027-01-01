import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { asInstalled, forApp, POLICY, versionsNumber } from '../../../scripts/lib/native.mjs';
import { scaledQuery } from '../../../native/web/font-size';
import { isWebsite } from '../../../native/web/pages';
import { speechOutput, type SpeechPlugin } from '../../../native/web/speech';

describe('Post-processing for the native app', () => {
  const html =
    '<head><link rel="preconnect" href="https://stats.msvg.eu"><link rel="manifest" href="/manifest.webmanifest">' +
    '<style>@media (display-mode: standalone){a{}}</style></head>' +
    '<script type="application/json" id="app-audio">{"stimmen":{},"laden":{"w":{"mb":60}}}</script>';

  it('puts the bridge first and removes statistics, manifest and voices for later download', () => {
    const app = forApp(html);
    expect(app.startsWith(`<head>${POLICY}<script src="/bridge.js"></script>`)).toBe(true);
    expect(app).not.toContain('stats.msvg.eu');
    expect(app).not.toContain('manifest');
    expect(app).toContain('"laden":{}}');
  });

  it('applies the layouts of the installed app', () => {
    expect(asInstalled('@media ( display-mode : standalone ){}')).toBe('@media (min-width:0px){}');
  });

  it('turns the limits for narrow screens into pixels of the system text size', () => {
    expect(scaledQuery('screen and (max-width: 13.5em)', 200)).toBe('screen and (max-width: 432px)');
    expect(scaledQuery('screen and (width <= 17em)', 150)).toBe('screen and (width <= 408px)');
    expect(scaledQuery('(max-width: 48rem) and (min-width: 35em)', 200)).toBe('(max-width: 48rem) and (min-width: 35em)');
  });

  it('derives an ascending build number from the version', () => {
    expect(versionsNumber('1.1.1')).toBe(1010100);
    expect(versionsNumber('1.1.1', '7')).toBe(1010107);
    expect(versionsNumber('1.2.0')).toBe(1020000);
    expect(versionsNumber('10.0.0')).toBe(10000000);
    expect(versionsNumber('2.0.0-beta.1')).toBe(2000000);
    expect(() => versionsNumber('1.1.1', '100')).toThrow();
    expect(() => versionsNumber('1.1.1', 'x')).toThrow();
  });

  it('separates website pages from the pages of the app', () => {
    for (const path of ['/privacy/', '/de/contact/', '/pl/help/feedback/', '/help/contact/', '/de/help/contact/']) expect(isWebsite(path)).toBe(true);
    for (const path of ['/', '/de/', '/help/licences/', '/write/']) expect(isWebsite(path)).toBe(false);
  });
});

describe('Speech output replacement for Android', () => {
  type Message = { id: string; kind: 'begin' | 'end' | 'error' | 'stopped' };
  const start = async (speak: () => Promise<void> = async () => {}) => {
    const listener: Record<string, (d: Message) => void> = {};
    let voices = [
      { id: 'a', language: 'de-DE', quality: 400 },
      { id: 'b', language: 'de-DE', quality: 300 },
    ];
    const target = { document: { addEventListener: () => {}, visibilityState: 'visible', documentElement: { lang: 'de' } } } as unknown as Window;
    const plugin = {
      speak: vi.fn<SpeechPlugin['speak']>(speak),
      stop: vi.fn(async () => {}),
      voices: async () => ({ ready: true, voices: voices }),
      addListener: (name: string, f: (d: Message) => void) => (listener[name] = f),
    };
    speechOutput(plugin, target);
    await vi.advanceTimersByTimeAsync(0);
    const w = target as unknown as { speechSynthesis: SpeechSynthesis; SpeechSynthesisUtterance: typeof SpeechSynthesisUtterance };
    const synth = w.speechSynthesis;
    const announcement = (text = 'Hallo') => {
      const a = new w.SpeechSynthesisUtterance(text);
      Object.assign(a, { onstart: vi.fn(), onend: vi.fn(), onerror: vi.fn() });
      synth.speak(a);
      return a;
    };
    const report = (kind: Message['kind'], nr = -1) => listener.speech!({ id: plugin.speak.mock.calls.at(nr)![0].id, kind });
    const newVoices = (list: typeof voices) => {
      voices = list;
      listener.ready!({} as Message);
    };
    return { plugin, synth, announcement, report, newVoices };
  };

  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('reports start and end only when the service reports them', async () => {
    const { plugin, synth, announcement, report } = await start();
    const a = announcement();
    await vi.advanceTimersByTimeAsync(100);
    expect([synth.pending, synth.speaking]).toEqual([true, false]);
    expect(a.onstart).not.toHaveBeenCalled();
    report('begin');
    expect([synth.pending, synth.speaking]).toEqual([false, true]);
    expect(a.onstart).toHaveBeenCalledOnce();
    report('end');
    expect(synth.speaking).toBe(false);
    expect(a.onend).toHaveBeenCalledOnce();
    expect(plugin.stop).not.toHaveBeenCalled();
  });

  it('reports an error when the service refuses', async () => {
    const { synth, announcement } = await start(async () => Promise.reject(new Error('no voice')));
    const a = announcement();
    await vi.advanceTimersByTimeAsync(0);
    expect(a.onerror).toHaveBeenCalledWith({ error: 'synthesis-failed' });
    expect([synth.pending, synth.speaking]).toEqual([false, false]);
  });

  it('gives up after 8 s without a start', async () => {
    const { plugin, announcement } = await start();
    const a = announcement();
    await vi.advanceTimersByTimeAsync(8000);
    expect(a.onerror).toHaveBeenCalledOnce();
    expect(plugin.stop).toHaveBeenCalledOnce();
  });

  it('ends an announcement without a reported end', async () => {
    const { synth, announcement, report } = await start();
    const a = announcement();
    report('begin');
    await vi.advanceTimersByTimeAsync(15_000);
    expect(a.onend).toHaveBeenCalledOnce();
    expect(synth.speaking).toBe(false);
  });

  it('ignores old messages after cancelling and replacing', async () => {
    const { synth, announcement, report } = await start();
    const a = announcement();
    synth.cancel();
    report('end');
    expect(a.onend).not.toHaveBeenCalled();
    const b = announcement('zwei');
    const c = announcement('drei');
    report('end', 1);
    expect(b.onend).not.toHaveBeenCalled();
    report('stopped');
    expect(c.onerror).toHaveBeenCalledWith({ error: 'interrupted' });
  });

  it('names voices uniquely, adopts the choice and reloads', async () => {
    const { plugin, synth, newVoices } = await start();
    expect(synth.getVoices().map((s) => [s.voiceURI, s.name])).toEqual([
      ['a', 'Deutsch 1'],
      ['b', 'Deutsch 2'],
    ]);
    newVoices([{ id: 'c', language: 'fr-FR', quality: 400 }]);
    await vi.advanceTimersByTimeAsync(0);
    const u = { text: 'x', rate: 0.8, voice: synth.getVoices()[0] } as SpeechSynthesisUtterance;
    synth.speak(u);
    expect(plugin.speak).toHaveBeenLastCalledWith(expect.objectContaining({ voice: 'c', language: 'fr-FR', tempo: 0.8 }));
  });
});
