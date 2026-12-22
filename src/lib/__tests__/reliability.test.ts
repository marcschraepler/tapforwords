// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SOUND_ERROR_EVENT, initVoice, speak, speaksCurrent, stop } from '../client/speak';
import { keepOffline, playAudio, stopAudio } from '../client/audio';
import { updateRuntime, cleanOrphans, remove } from '../client/download';
import { lockAfterOpen } from '../client/lock';
import { STORAGE_KEYS } from '../constants';

type FakeUtterance = { onend: () => void; onerror: (e?: { error: string }) => void; onstart?: () => void };

// The audio module keeps a single <audio> for all announcements; therefore use the same object in all tests.
const audio = {
  src: '',
  paused: true,
  ended: false,
  currentTime: 0,
  play: vi.fn(() => Promise.resolve()),
  pause: vi.fn(() => {
    audio.paused = true;
  }),
  onended: null as unknown,
  onerror: null as unknown,
};

function resetAudio() {
  Object.assign(audio, { src: '', paused: true, ended: false, currentTime: 0, onended: null, onerror: null });
  audio.play.mockClear();
  audio.pause.mockClear();
  vi.stubGlobal('Audio', function () {
    return audio;
  });
}

describe('Sprechhilfe: announcement that never happens', () => {
  let spoken: FakeUtterance[];
  let synth: { speaking: boolean; pending: boolean; getVoices: () => unknown[] };
  let error: ReturnType<typeof vi.fn<(e: Event) => void>>;
  let from: AbortController;

  beforeEach(() => {
    vi.useFakeTimers();
    spoken = [];
    const voice = { voiceURI: 'de-test', lang: 'de-DE', localService: true, name: 'Test', default: true };
    class New {
      onend = () => undefined;
      onerror = () => undefined;
      constructor(public text: string) {}
    }
    synth = Object.assign(
      { speaking: false, pending: false, paused: false },
      { getVoices: () => [voice], speak: (a: FakeUtterance) => spoken.push(a), cancel: vi.fn(), resume: vi.fn(), addEventListener: vi.fn() },
    );
    Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: New, configurable: true });
    vi.stubGlobal('SpeechSynthesisUtterance', New);
    document.documentElement.lang = 'de';
    from = new AbortController();
    error = vi.fn<(e: Event) => void>();
    document.addEventListener(SOUND_ERROR_EVENT, error, { signal: from.signal });
    initVoice(from.signal, () => undefined);
  });

  afterEach(() => {
    stop();
    from.abort();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('releases „Stoppen“ and reports the error when nothing starts to be heard', () => {
    speak('Hilfe');
    vi.advanceTimersByTime(6000);
    expect(speaksCurrent()).toBe(true);
    vi.advanceTimersByTime(5000);
    expect(speaksCurrent()).toBe(false);
    expect(error).toHaveBeenCalledTimes(1);
  });

  it('releases „Stoppen“ without an error message when the end is not reported', () => {
    speak('Hilfe');
    synth.speaking = true;
    vi.advanceTimersByTime(20000);
    expect(speaksCurrent()).toBe(true);
    synth.speaking = false;
    vi.advanceTimersByTime(6000);
    expect(speaksCurrent()).toBe(false);
    expect(error).not.toHaveBeenCalled();
  });

  it('waits for a device voice that is still loading instead of reporting an error', () => {
    speak('Hilfe');
    synth.pending = true;
    vi.advanceTimersByTime(30000);
    expect(speaksCurrent()).toBe(true);
    synth.pending = false;
    synth.speaking = true;
    vi.advanceTimersByTime(1000);
    synth.speaking = false;
    vi.advanceTimersByTime(6000);
    expect(speaksCurrent()).toBe(false);
    expect(error).not.toHaveBeenCalled();
  });

  it('does not count as silence in the background', () => {
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    speak('Hilfe');
    vi.advanceTimersByTime(60000);
    expect(speaksCurrent()).toBe(true);
    hidden.mockRestore();
    vi.advanceTimersByTime(11000);
    expect(error).toHaveBeenCalledTimes(1);
  });

  it('reports a voice error, but not a cancellation by the person', () => {
    speak('Hilfe');
    spoken[0].onerror({ error: 'interrupted' });
    expect(error).not.toHaveBeenCalled();
    speak('Hilfe');
    spoken[1].onerror({ error: 'synthesis-failed' });
    expect(error).toHaveBeenCalledTimes(1);
  });

  it('falls back to the bundled recording when the device voice aborts silently', () => {
    resetAudio();
    document.body.innerHTML = `<script type="application/json" id="app-audio">${JSON.stringify({ sprache: 'de', w: { Hilfe: 'hilfe123' }, m: {}, laden: {} })}</script>`;
    speak('Hilfe');
    expect(spoken).toHaveLength(1);
    spoken[0].onend();
    expect(audio.src).toBe('/sprechhilfe-audio/de/w/hilfe123.m4a');
    expect(audio.play).toHaveBeenCalledTimes(1);
    expect(error).not.toHaveBeenCalled();
    // For the next phrase of the same silent device voice, speak via the recording directly.
    stop();
    speak('Hilfe');
    expect(spoken).toHaveLength(1);
    expect(audio.play).toHaveBeenCalledTimes(2);
    document.body.innerHTML = '';
  });

  it('uses the only recording there is when the matching voice type has none (Portuguese)', () => {
    resetAudio();
    document.body.innerHTML = `<script type="application/json" id="app-audio">${JSON.stringify({ sprache: 'de', w: {}, m: { Hilfe: 'hilfe456' }, laden: {} })}</script>`;
    speak('Hilfe');
    spoken[0].onend();
    expect(audio.src).toBe('/sprechhilfe-audio/de/m/hilfe456.m4a');
    expect(error).not.toHaveBeenCalled();
    document.body.innerHTML = '';
  });

  const customVoiceWithRecording = () => {
    resetAudio();
    localStorage.setItem(STORAGE_KEYS.VOICE, 'sprechhilfe:w');
    document.body.innerHTML = `<script type="application/json" id="app-texts">{"language":"de"}</script><script type="application/json" id="app-audio">${JSON.stringify({ sprache: 'de', w: { Hilfe: 'hilfe123' }, m: {}, laden: {} })}</script>`;
  };

  it('speaks with the device voice when the recording has not started after 3 s', () => {
    customVoiceWithRecording();
    speak('Hilfe');
    expect(audio.src).toBe('/sprechhilfe-audio/de/w/hilfe123.m4a');
    vi.advanceTimersByTime(2500);
    expect(spoken).toHaveLength(0);
    vi.advanceTimersByTime(500);
    expect(spoken).toHaveLength(1);
    expect(error).not.toHaveBeenCalled();
    localStorage.clear();
    document.body.innerHTML = '';
  });

  it('without a device voice waits 8 s for the recording before reporting the error', () => {
    customVoiceWithRecording();
    synth.getVoices = () => [];
    speak('Hilfe');
    vi.advanceTimersByTime(7500);
    expect(error).not.toHaveBeenCalled();
    vi.advanceTimersByTime(500);
    expect(error).toHaveBeenCalledTimes(1);
    localStorage.clear();
    document.body.innerHTML = '';
  });

  it('waits briefly after stoppe() of a running announcement before the next one starts', () => {
    speak('Hilfe');
    expect(spoken).toHaveLength(1);
    synth.speaking = true;
    stop();
    synth.speaking = false;
    speak('Danke');
    expect(spoken).toHaveLength(1);
    vi.advanceTimersByTime(80);
    expect(spoken).toHaveLength(2);
  });
});

describe('Sprechhilfe: bundled recording without feedback', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    resetAudio();
  });
  afterEach(() => {
    stopAudio();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('reports an error when the recording never starts (stalled network)', () => {
    const done = vi.fn();
    const error = vi.fn();
    playAudio('/x.m4a', 1, done, error);
    vi.advanceTimersByTime(9000);
    expect(error).toHaveBeenCalledTimes(1);
    expect(done).not.toHaveBeenCalled();
  });

  it('counts as finished when the system halts it without reporting „ended“', () => {
    const done = vi.fn();
    const error = vi.fn();
    playAudio('/x.m4a', 1, done, error);
    Object.assign(audio, { paused: false, currentTime: 0.4 });
    vi.advanceTimersByTime(20000);
    expect(done).not.toHaveBeenCalled();
    audio.paused = true;
    vi.advanceTimersByTime(6000);
    expect(done).toHaveBeenCalledTimes(1);
    expect(error).not.toHaveBeenCalled();
  });

  it('reports nothing more after „Stoppen“', () => {
    const done = vi.fn();
    const error = vi.fn();
    playAudio('/x.m4a', 1, done, error);
    stopAudio();
    vi.advanceTimersByTime(20000);
    expect(done).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
  });
});

describe('Sprechhilfe: Schutz vor ungewollten Eingaben', () => {
  const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');

  describe('Lock after opening the large view', () => {
    let from: AbortController;
    let dialog: HTMLElement;
    let button: HTMLButtonElement;
    let hit: ReturnType<typeof vi.fn<() => void>>;
    beforeEach(() => {
      vi.useFakeTimers();
      from = new AbortController();
      dialog = document.createElement('div');
      button = document.createElement('button');
      dialog.append(button);
      document.body.append(dialog);
      hit = vi.fn<() => void>();
      button.addEventListener('click', hit);
      lockAfterOpen(dialog, from.signal)();
    });
    afterEach(() => {
      from.abort();
      dialog.remove();
      vi.useRealTimers();
    });
    const tip = (detail: number) => button.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail }));

    it('swallows a finger tap in the first 500 ms', () => {
      tip(1);
      expect(hit).not.toHaveBeenCalled();
      vi.advanceTimersByTime(500);
      tip(1);
      expect(hit).toHaveBeenCalledTimes(1);
    });
    it('lets keyboard, switch control and screen reader (detail 0) through at once', () => {
      tip(0);
      expect(hit).toHaveBeenCalledTimes(1);
    });
    it('locks nothing as long as the dialog was never opened', () => {
      from.abort();
      from = new AbortController();
      lockAfterOpen(dialog, from.signal);
      tip(1);
      expect(hit).toHaveBeenCalledTimes(1);
    });
  });

  it('the full screen focuses the surface, not the way back', () => {
    const frame = read('src/components/AppLayout.astro');
    expect(frame).toContain('<div class="app-large-inner" tabindex="-1" autofocus>');
    expect(frame).not.toMatch(/data-app-close autofocus/);
  });
  it('a photo is not saved twice', () => {
    expect(read('src/lib/client/home.ts')).toContain('if (saves) return;');
  });
  it('a speed change restarts the running sample instead of only ending it', () => {
    expect(read('src/lib/client/mine.ts')).toMatch(/showChoice\(\);\s*\/\/[^\n]*\s*stop\(\);/);
  });
});

describe('Sprechhilfe: Cache-Hygiene & Drosselung', () => {
  function mockCaches(initial: Record<string, string[]> = {}) {
    const store = new Map<string, Map<string, Response>>();
    for (const [name, paths] of Object.entries(initial)) {
      store.set(name, new Map(paths.map((p) => [`https://tapforwords.app${p}`, new Response('ok')])));
    }
    const open = async (name: string) => {
      if (!store.has(name)) store.set(name, new Map());
      const map = store.get(name)!;
      return {
        keys: async () => [...map.keys()].map((url) => ({ url }) as Request),
        match: async (req: RequestInfo | URL) => {
          const url = new URL(typeof req === 'string' ? req : req instanceof URL ? req.href : req.url, 'https://tapforwords.app').href;
          return map.get(url);
        },
        put: async (req: RequestInfo | URL, res: Response) => {
          const url = new URL(typeof req === 'string' ? req : req instanceof URL ? req.href : req.url, 'https://tapforwords.app').href;
          map.set(url, res);
        },
        add: async (req: RequestInfo | URL) => {
          const url = new URL(typeof req === 'string' ? req : req instanceof URL ? req.href : req.url, 'https://tapforwords.app').href;
          map.set(url, new Response('ok'));
        },
        delete: async (req: RequestInfo | URL) => {
          const url = new URL(typeof req === 'string' ? req : req instanceof URL ? req.href : req.url, 'https://tapforwords.app').href;
          return map.delete(url);
        },
      };
    };
    vi.stubGlobal('caches', {
      open,
      keys: async () => [...store.keys()],
      delete: async (name: string) => store.delete(name),
    });
    return store;
  }

  afterEach(() => {
    vi.unstubAllGlobals();
    document.body.innerHTML = '';
  });

  it('aktualisiereLaufzeit removes outdated hashes and loads missing ones into sh-stimmen-laufzeit', async () => {
    const store = mockCaches({ 'sh-stimmen-laufzeit': ['/assets/veraltet.wasm'] });
    const fetchMock = vi.fn(async () => new Response('wasm'));
    vi.stubGlobal('fetch', fetchMock);
    await updateRuntime();
    const runtime = store.get('sh-stimmen-laufzeit')!;
    expect(runtime.has('https://tapforwords.app/assets/veraltet.wasm')).toBe(false);
    expect(runtime.size).toBe(3);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('aktualisiereLaufzeit keeps the old runtime when loading fails', async () => {
    const store = mockCaches({ 'sh-stimmen-laufzeit': ['/assets/veraltet.wasm'] });
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 503 })));
    await expect(updateRuntime()).rejects.toThrow();
    expect(store.get('sh-stimmen-laufzeit')!.has('https://tapforwords.app/assets/veraltet.wasm')).toBe(true);
  });

  it('entferne deletes sh-stimmen-laufzeit only once no voice of another language is loaded', async () => {
    const store = mockCaches({
      'sh-stimmen-de': ['/sprechhilfe-stimmen/de-w/fertig', '/sprechhilfe-stimmen/de-w/teil-0.bin'],
      'sh-stimmen-en': ['/sprechhilfe-stimmen/en-w/fertig'],
      'sh-stimmen-laufzeit': ['/assets/ort.wasm'],
    });
    await remove('de', 'w');
    expect(store.has('sh-stimmen-laufzeit')).toBe(true);
    await remove('en', 'w');
    expect(store.has('sh-stimmen-laufzeit')).toBe(false);
  });

  it('haltOffline deduplicates hashes and loads at most 4 files at once', async () => {
    const w: Record<string, string> = { dup1: 'h0', dup2: 'h0' };
    for (let i = 1; i <= 9; i++) w[`satz-${i}`] = `h${i}`;
    document.body.innerHTML = `<script type="application/json" id="app-audio">${JSON.stringify({ sprache: 'de', w, m: {}, laden: {} })}</script>`;
    let active = 0;
    let maxActive = 0;
    let calls = 0;
    vi.stubGlobal('caches', {
      open: async () => ({
        match: async () => undefined,
        add: async () => {
          active++;
          maxActive = Math.max(maxActive, active);
          calls++;
          await new Promise((r) => setTimeout(r, 5));
          active--;
        },
      }),
    });
    await keepOffline('w');
    expect(calls).toBe(10);
    expect(maxActive).toBeLessThanOrEqual(4);
  });

  it('bereinigeWaisen deletes incomplete voice folders without the fertig marker', async () => {
    const store = mockCaches({
      'sh-stimmen-de': [
        '/sprechhilfe-stimmen/de-w/index.json',
        '/sprechhilfe-stimmen/de-w/teil-0.bin',
        '/sprechhilfe-stimmen/de-m/index.json',
        '/sprechhilfe-stimmen/de-m/fertig',
      ],
    });
    await cleanOrphans('de');
    const de = store.get('sh-stimmen-de')!;
    expect(de.has('https://tapforwords.app/sprechhilfe-stimmen/de-w/index.json')).toBe(false);
    expect(de.has('https://tapforwords.app/sprechhilfe-stimmen/de-w/teil-0.bin')).toBe(false);
    expect(de.has('https://tapforwords.app/sprechhilfe-stimmen/de-m/fertig')).toBe(true);
  });
});
