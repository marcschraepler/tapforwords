import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { LANGUAGES } from '../bases';
import { cutTo, dictationLocales, insertion, transcriptOf } from '../dictation';
import { DICTATION_TEXTS } from '../dictation-texts';
import { nativeDictation, type DictationPlugin } from '../client/dictation-native';
import { webDictation } from '../client/dictation-web';

describe('dictation: texts and languages', () => {
  it('has every message in all 13 languages', () => {
    const keys = Object.keys(DICTATION_TEXTS.de).sort();
    for (const l of LANGUAGES) {
      expect(Object.keys(DICTATION_TEXTS[l]).sort(), l).toEqual(keys);
      expect(Object.values(DICTATION_TEXTS[l]).every((x) => x.trim().length > 0), l).toBe(true);
    }
  });

  it('only ever uses the language of the app; a variant of the device comes first', () => {
    for (const l of LANGUAGES) expect(dictationLocales(l, ['de-AT', 'en-GB', 'pt-BR', 'zh-TW']).every((x) => x.startsWith(`${l}-`)), l).toBe(true);
    expect(dictationLocales('en', ['de-DE', 'en-GB'])[0]).toBe('en-GB');
    expect(dictationLocales('pt')[0]).toBe('pt-PT');
    expect(dictationLocales('de', ['en-US'])).toEqual(['de-DE']);
  });
});

describe('dictation: inserting', () => {
  const put = (value: string, start: number, end: number, said: string, max?: number, language: 'de' | 'zh' = 'de') => {
    const { text, cut } = insertion(value, start, end, said, language, max);
    return { value: value.slice(0, start) + text + value.slice(end), cut };
  };

  it('keeps what stands before and after and sets spaces only where they are missing', () => {
    expect(put('', 0, 0, ' Wasser ').value).toBe('Wasser');
    expect(put('Ich brauche', 11, 11, 'Wasser').value).toBe('Ich brauche Wasser');
    expect(put('Ich brauche ', 12, 12, 'Wasser').value).toBe('Ich brauche Wasser');
    expect(put('Ich Wasser', 3, 3, 'brauche').value).toBe('Ich brauche Wasser');
    expect(put('Ich brauche Tee.', 12, 15, 'Wasser').value).toBe('Ich brauche Wasser.');
    expect(put('(', 1, 1, 'Wasser').value).toBe('(Wasser');
  });

  it('puts no spaces into Chinese', () => {
    expect(put('我要', 2, 2, '水', undefined, 'zh').value).toBe('我要水');
  });

  it('never deletes existing text to gain room, and cuts at a whole character', () => {
    expect(put('Ich brauche', 11, 11, 'Wasser bitte', 18)).toEqual({ value: 'Ich brauche Wasser', cut: true });
    expect(put('voll', 4, 4, 'mehr', 4)).toEqual({ value: 'voll', cut: true });
    expect(put('voll', 4, 4, 'mehr', 5)).toEqual({ value: 'voll', cut: true });
    expect(cutTo('ab👨‍👩‍👧', 5, 'de')).toBe('ab');
    expect(cutTo('e\u0301e\u0301', 3, 'de')).toBe('e\u0301');
    expect(put('x', 1, 1, '👍', 3)).toEqual({ value: 'x', cut: true });
  });

  it('nothing said changes nothing', () => {
    expect(insertion('Tee', 0, 3, '  ', 'de')).toEqual({ text: '', cut: false });
  });
});

describe('dictation: transcript', () => {
  it('replaces interim results instead of adding them up', () => {
    const t = transcriptOf('de');
    expect(t('Ich', 'partial')).toBe('Ich');
    expect(t('Ich brauche', 'partial')).toBe('Ich brauche');
    expect(t('Ich brauche Wasser', 'final')).toBe('Ich brauche Wasser');
  });

  it('keeps the part before a pause, also if the final report repeats it or is empty', () => {
    const t = transcriptOf('de');
    t('Ich brauche', 'partial', true);
    expect(t('Wasser', 'partial')).toBe('Ich brauche Wasser');
    expect(t('Wasser', 'partial', true)).toBe('Ich brauche Wasser');
    expect(t('Wasser', 'final')).toBe('Ich brauche Wasser');
    expect(t('', 'final')).toBe('Ich brauche Wasser');
  });

  it('keeps repeated words, because the person said them', () => {
    const t = transcriptOf('de');
    t('Tee', 'partial', true);
    expect(t('Tee', 'partial')).toBe('Tee Tee');
  });
});

describe('dictation in the browser', () => {
  const windowWith = (state: string | undefined, prototype: object = { processLocally: false }, used = true) => {
    const made: Record<string, unknown>[] = [];
    class Service {
      constructor() {
        made.push(this as unknown as Record<string, unknown>);
      }
      start = vi.fn();
      stop = vi.fn();
      abort = vi.fn();
      static available = state === undefined ? undefined : vi.fn(async () => state);
      static install = vi.fn();
    }
    Object.assign(Service.prototype, prototype);
    const listeners: Record<string, (e: { isTrusted: boolean }) => void> = {};
    const w = {
      webkitSpeechRecognition: Service,
      isSecureContext: true,
      navigator: { userActivation: { hasBeenActive: used } },
      addEventListener: (name: string, f: (e: { isTrusted: boolean }) => void, options: { signal: AbortSignal }) => {
        listeners[name] = f;
        options.signal.addEventListener('abort', () => delete listeners[name]);
      },
    };
    return { made, Service, listeners, w: w as unknown as Window & typeof globalThis };
  };

  it('is offered only if the browser confirms the language on the device, or can fetch it, and installs nothing by itself', async () => {
    for (const [state, expected] of [['available', 'available'], ['downloadable', 'installable'], ['downloading', 'installable'], ['unavailable', 'unavailable']] as const) {
      const { w, Service } = windowWith(state);
      expect(await webDictation(w).availability('de-DE')).toBe(expected);
      expect(Service.available).toHaveBeenCalledWith(expect.objectContaining({ langs: ['de-DE'], processLocally: true }));
      expect(Service.install).not.toHaveBeenCalled();
    }
  });

  it('does not offer 200 MB over a mobile connection or with data saving on', async () => {
    for (const connection of [{ saveData: true }, { type: 'cellular' }]) {
      const { w } = windowWith('downloadable');
      Object.assign(w, { navigator: { userAgent: '', connection, userActivation: { hasBeenActive: true } } });
      expect(await webDictation(w).availability('de-DE')).toBe('missing-language');
    }
  });

  it('fetches the language for the device only and reports a failure as such', async () => {
    const { w, Service } = windowWith('downloadable');
    Service.install.mockResolvedValueOnce(true).mockResolvedValueOnce(false).mockRejectedValueOnce(new Error('x'));
    const answers = [];
    for (let i = 0; i < 3; i++) answers.push(await webDictation(w).install!('de-DE'));
    expect(answers).toEqual([true, false, false]);
    expect(Service.install).toHaveBeenCalledWith({ langs: ['de-DE'], processLocally: true });
  });

  it('never starts a recogniser that may use a server', async () => {
    for (const { w, made } of [windowWith(undefined), windowWith('available', {})]) {
      expect(await webDictation(w).availability('de-DE')).toBe('unavailable');
      await expect(webDictation(w).start({ sessionId: 'a', locale: 'de-DE' }, () => undefined)).rejects.toMatchObject({ code: 'unavailable' });
      expect(made).toHaveLength(0);
    }
    const { w, made } = windowWith('available');
    await webDictation(w).start({ sessionId: 'a', locale: 'de-DE' }, () => undefined);
    expect(made[0]!.processLocally).toBe(true);
    expect(made[0]!.start).toHaveBeenCalledOnce();
  });

  it('tells a microphone without any sound from speech that was not understood', async () => {
    vi.useFakeTimers();
    const stopped = vi.fn();
    const session = async (level: number, end: 'end' | 'no-speech', { ms = 2000, allowed = true } = {}) => {
      const { w, made } = windowWith('available');
      class AudioContext {
        state = 'running';
        createAnalyser = () => ({ fftSize: 4, getFloatTimeDomainData: (a: Float32Array) => void a.fill(-level) });
        createMediaStreamSource = () => ({ connect: () => undefined });
        close = async () => undefined;
      }
      const getUserMedia = async () => (allowed ? { getTracks: () => [{ stop: stopped }] } : Promise.reject(new Error('x')));
      Object.assign(w, { navigator: { userAgent: '', mediaDevices: { getUserMedia } }, AudioContext });
      const events: { kind: string; code?: string }[] = [];
      await webDictation(w).start({ sessionId: 'a', locale: 'de-DE' }, (e) => events.push(e));
      const service = made[0] as unknown as { onstart(): void; onerror(e: object): void; onend(): void };
      service.onstart();
      await vi.advanceTimersByTimeAsync(ms);
      if (end === 'no-speech') service.onerror({ error: end });
      service.onend();
      return events.find((e) => e.kind === 'error')?.code;
    };
    expect(await session(0, 'end')).toBe('silent');
    expect(await session(0, 'no-speech')).toBe('silent');
    expect(stopped).toHaveBeenCalledTimes(2);
    // A quiet room, too short a time or no measurement: nothing is claimed about the microphone.
    expect(await session(0.0005, 'end')).toBeUndefined();
    expect(await session(0.0005, 'no-speech')).toBe('nothing');
    expect(await session(0, 'end', { ms: 200 })).toBeUndefined();
    expect(await session(0, 'end', { allowed: false })).toBeUndefined();
    vi.useRealTimers();
  });

  it('does not call it “not understood” when the browser never began to listen', async () => {
    const { w, made } = windowWith('available');
    const events: unknown[] = [];
    await webDictation(w).start({ sessionId: 'a', locale: 'de-DE' }, (e) => events.push(e));
    (made[0] as unknown as { onend(): void }).onend();
    expect(events[0]).toEqual({ sessionId: 'a', kind: 'error', code: 'unavailable' });
  });

  it('never asks a headless browser, whose page would crash', async () => {
    const { w, Service } = windowWith('available');
    Object.assign(w, { navigator: { userAgent: 'Mozilla/5.0 HeadlessChrome/159.0.0.0' } });
    expect(await webDictation(w).availability('de-DE')).toBe('unavailable');
    expect(Service.available).not.toHaveBeenCalled();
  });

  it('asks only once a person has used the page: a page that is only loaded is never asked', async () => {
    const { w, Service, listeners } = windowWith('available', undefined, false);
    let answer = '';
    void webDictation(w).availability('de-DE').then((a) => (answer = a));
    await new Promise((r) => setTimeout(r, 20));
    expect(Service.available).not.toHaveBeenCalled();
    expect(Object.keys(listeners).sort()).toEqual(['keydown', 'pointerdown', 'pointermove', 'touchstart', 'wheel']);
    // A script of the page is not a person.
    listeners.pointermove!({ isTrusted: false });
    await new Promise((r) => setTimeout(r, 20));
    expect(Service.available).not.toHaveBeenCalled();
    listeners.pointermove!({ isTrusted: true });
    await expect.poll(() => answer).toBe('available');
    expect(Service.available).toHaveBeenCalledTimes(1);
    expect(listeners).toEqual({});
  });

  it('reports the whole transcript each time', async () => {
    const { w, made } = windowWith('available');
    const events: unknown[] = [];
    await webDictation(w).start({ sessionId: 'a', locale: 'de-DE' }, (e) => events.push(e));
    const part = (transcript: string, isFinal: boolean) => Object.assign([{ transcript }], { isFinal });
    (made[0]!.onresult as (e: object) => void)({ results: [part('Ich brauche', true), part(' Wasser', false)] });
    expect(events).toEqual([{ sessionId: 'a', kind: 'partial', text: 'Ich brauche Wasser' }]);
  });
});

describe('dictation in the apps', () => {
  const plugin = (over: Partial<DictationPlugin> = {}) => {
    let send: (r: object) => void = () => undefined;
    const p = {
      availability: vi.fn(async () => ({ state: 'available' })),
      start: vi.fn(async () => undefined),
      stop: vi.fn(async () => undefined),
      cancel: vi.fn(async () => undefined),
      addListener: vi.fn((_: string, f: (r: never) => void) => void (send = f as never)),
      ...over,
    };
    return { p: p as unknown as DictationPlugin, send: (r: object) => send(r) };
  };

  it('treats an unknown answer, an error and silence as unavailable', async () => {
    vi.useFakeTimers();
    expect(await nativeDictation(plugin({ availability: async () => ({ state: 'remote' }) }).p).availability('de-DE')).toBe('unavailable');
    expect(await nativeDictation(plugin({ availability: async () => Promise.reject(new Error('x')) }).p).availability('de-DE')).toBe('unavailable');
    const silent = nativeDictation(plugin({ availability: () => new Promise(() => undefined) }).p).availability('de-DE');
    await vi.advanceTimersByTimeAsync(5000);
    expect(await silent).toBe('unavailable');
    vi.useRealTimers();
  });

  it('drops reports of an earlier session and translates errors', async () => {
    const { p, send } = plugin();
    const a = nativeDictation(p);
    const events: unknown[] = [];
    await a.start({ sessionId: 'a', locale: 'de-DE' }, (e) => events.push(e));
    await a.cancel('a');
    await a.start({ sessionId: 'b', locale: 'de-DE' }, (e) => events.push(e));
    send({ sessionId: 'a', kind: 'final', text: 'alt' });
    send({ sessionId: 'b', kind: 'error', code: 'kAFAssistantErrorDomain' });
    expect(events).toEqual([{ sessionId: 'b', kind: 'error', code: 'unavailable' }]);
    const refused = nativeDictation(plugin({ start: async () => Promise.reject(new Error('denied')) }).p);
    await expect(refused.start({ sessionId: 'c', locale: 'de-DE' }, () => undefined)).rejects.toMatchObject({ code: 'denied' });
  });

  it('the native code has no way to a server', () => {
    const swift = readFileSync('ios/App/App/DictationPlugin.swift', 'utf8');
    const java = readFileSync('android/app/src/main/java/app/tapforwords/DictationPlugin.java', 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '');
    expect(swift).toContain('requiresOnDeviceRecognition = true');
    expect(swift).toContain('guard recognizer.supportsOnDeviceRecognition else { return call.reject("language") }');
    expect(java).toContain('createOnDeviceSpeechRecognizer');
    expect(java).not.toMatch(/createSpeechRecognizer|triggerModelDownload/);
  });
});
