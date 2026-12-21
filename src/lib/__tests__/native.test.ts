import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { asInstalled, forApp, POLICY, versionsNumber } from '../../../scripts/lib/native.mjs';
import { isWebsite } from '../../../native/web/pages';
import { speechOutput, type LanguagePlugin } from '../../../native/web/speech';

describe('Post-processing for the native app', () => {
  const html =
    '<head><link rel="preconnect" href="https://stats.msvg.eu"><link rel="manifest" href="/manifest.webmanifest">' +
    '<style>@media (display-mode: standalone){a{}}</style></head>' +
    '<script type="application/json" id="sh-audio">{"stimmen":{},"laden":{"w":{"mb":60}}}</script>';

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
    for (const path of ['/privacy/', '/de/contact/', '/pl/help/feedback/']) expect(isWebsite(path)).toBe(true);
    for (const path of ['/', '/de/', '/help/licences/', '/write/']) expect(isWebsite(path)).toBe(false);
  });
});

describe('Speech output replacement for Android', () => {
  type Message = { id: string; art: 'beginn' | 'ende' | 'fehler' | 'gestoppt' };
  const start = async (speak: () => Promise<void> = async () => {}) => {
    const listener: Record<string, (d: Message) => void> = {};
    let voices = [
      { id: 'a', sprache: 'de-DE', quality: 400 },
      { id: 'b', sprache: 'de-DE', quality: 300 },
    ];
    const target = { document: { addEventListener: () => {}, visibilityState: 'visible', documentElement: { lang: 'de' } } } as unknown as Window;
    const plugin = {
      sprechen: vi.fn<LanguagePlugin['sprechen']>(speak),
      stoppen: vi.fn(async () => {}),
      stimmen: async () => ({ bereit: true, stimmen: voices }),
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
    const report = (kind: Message['art'], nr = -1) => listener.sprache!({ id: plugin.sprechen.mock.calls.at(nr)![0].id, art: kind });
    const newVoices = (list: typeof voices) => {
      voices = list;
      listener.bereit!({} as Message);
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
    report('beginn');
    expect([synth.pending, synth.speaking]).toEqual([false, true]);
    expect(a.onstart).toHaveBeenCalledOnce();
    report('ende');
    expect(synth.speaking).toBe(false);
    expect(a.onend).toHaveBeenCalledOnce();
    expect(plugin.stoppen).not.toHaveBeenCalled();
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
    expect(plugin.stoppen).toHaveBeenCalledOnce();
  });

  it('ends an announcement without a reported end', async () => {
    const { synth, announcement, report } = await start();
    const a = announcement();
    report('beginn');
    await vi.advanceTimersByTimeAsync(15_000);
    expect(a.onend).toHaveBeenCalledOnce();
    expect(synth.speaking).toBe(false);
  });

  it('ignores old messages after cancelling and replacing', async () => {
    const { synth, announcement, report } = await start();
    const a = announcement();
    synth.cancel();
    report('ende');
    expect(a.onend).not.toHaveBeenCalled();
    const b = announcement('zwei');
    const c = announcement('drei');
    report('ende', 1);
    expect(b.onend).not.toHaveBeenCalled();
    report('gestoppt');
    expect(c.onerror).toHaveBeenCalledWith({ error: 'interrupted' });
  });

  it('names voices uniquely, adopts the choice and reloads', async () => {
    const { plugin, synth, newVoices } = await start();
    expect(synth.getVoices().map((s) => [s.voiceURI, s.name])).toEqual([
      ['a', 'Deutsch 1'],
      ['b', 'Deutsch 2'],
    ]);
    newVoices([{ id: 'c', sprache: 'fr-FR', quality: 400 }]);
    await vi.advanceTimersByTimeAsync(0);
    const u = { text: 'x', rate: 0.8, voice: synth.getVoices()[0] } as SpeechSynthesisUtterance;
    synth.speak(u);
    expect(plugin.sprechen).toHaveBeenLastCalledWith(expect.objectContaining({ stimme: 'c', sprache: 'fr-FR', tempo: 0.8 }));
  });
});
