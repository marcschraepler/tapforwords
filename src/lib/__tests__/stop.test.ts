// @vitest-environment jsdom
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SPEAK_EVENT, initVoice, speak, speaksCurrent, stop, soundRunning } from '../client/speak';
import { appContent, LANGUAGES } from '../app';

/**
 * Every announcement can be interrupted with a click (Marc, 06.12.2026): in full screen, “Nochmal sagen”
 * becomes “Stopp” during speech, especially for the long sentence “Ich habe eine Aphasie …”.
 */
describe('Sprechhilfe: stop text in every language', () => {
  it.each(LANGUAGES)('%s has Stop, different from “Noch einmal vorlesen”', (language) => {
    const t = appContent(language).frame;
    expect(t.stopp.trim().length).toBeGreaterThan(0);
    expect(t.stopp).not.toBe(t.replayed);
  });

  describe.skipIf(!existsSync(resolve(process.cwd(), 'dist/index.html')))('in the built full screen', () => {
    it.each(LANGUAGES)('the button carries stop and again text including the symbol (%s)', (language) => {
      const f = appContent(language);
      const dok = new DOMParser().parseFromString(readFileSync(resolve(process.cwd(), `dist${f.pfade.tafel}index.html`), 'utf8'), 'text/html');
      const button = dok.querySelector('.app-large [data-app-replay]')!;
      expect(button.getAttribute('data-stop')).toBe('false');
      expect(button.querySelector('span.app-n-say')?.textContent).toBe(f.frame.replayed);
      expect(button.querySelector('span.app-n-stop')?.textContent).toBe(f.frame.stopp);
      expect(button.querySelectorAll('svg.app-n-say, svg.app-n-stop, .app-n-say, .app-n-stop').length).toBeGreaterThanOrEqual(4);
    });
  });
});

describe('Sprechhilfe: speech and stop', () => {
  type FakeUtterance = { text: string; onend: () => void; onerror: () => void };
  let spoken: FakeUtterance[];
  let cancel: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    spoken = [];
    cancel = vi.fn();
    const voice = { voiceURI: 'de-test', lang: 'de-DE', localService: true, name: 'Test', default: true } as SpeechSynthesisVoice;
    class Utterance {
      text: string;
      lang = '';
      voice: SpeechSynthesisVoice | null = null;
      rate = 1;
      onend: () => void = () => undefined;
      onerror: () => void = () => undefined;
      constructor(text: string) {
        this.text = text;
      }
    }
    vi.stubGlobal('SpeechSynthesisUtterance', Utterance);
    vi.stubGlobal('speechSynthesis', {
      speaking: false,
      pending: false,
      paused: false,
      getVoices: () => [voice],
      speak: (a: FakeUtterance) => spoken.push(a),
      cancel,
      resume: vi.fn(),
      addEventListener: vi.fn(),
    });
    Object.defineProperty(window, 'speechSynthesis', { value: globalThis.speechSynthesis, configurable: true });
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: Utterance, configurable: true });
    document.documentElement.lang = 'de';
    initVoice(new AbortController().signal, () => undefined);
  });

  afterEach(() => {
    stop();
    vi.unstubAllGlobals();
  });

  it('reports the start and end of speech and knows the sentence being spoken', () => {
    const messages = vi.fn();
    const from = new AbortController();
    document.addEventListener(SPEAK_EVENT, messages, { signal: from.signal });
    expect(speaksCurrent()).toBe(false);
    speak('Ich habe eine Aphasie.');
    expect(speaksCurrent()).toBe(true);
    expect(speaksCurrent('Ich habe eine Aphasie.')).toBe(true);
    expect(speaksCurrent('Etwas anderes')).toBe(false);
    spoken[0].onend();
    expect(speaksCurrent()).toBe(false);
    expect(messages).toHaveBeenCalledTimes(2);
    from.abort();
  });

  it('Stop aborts, reports it and ignores the late end of the aborted utterance', () => {
    speak('Ich habe eine Aphasie. Mir fehlen Worte, nicht der Verstand.');
    const alt = spoken[0];
    stop();
    expect(cancel).toHaveBeenCalled();
    expect(speaksCurrent()).toBe(false);
    speak('Neuer Satz');
    alt.onend();
    expect(speaksCurrent('Neuer Satz')).toBe(true);
  });

  it('“Stopp” only applies once the sound is actually playing, and never after stop or end', () => {
    speak('Hilfe');
    expect(speaksCurrent()).toBe(true);
    expect(soundRunning()).toBe(false);
    (spoken[0] as FakeUtterance & { onstart: () => void }).onstart();
    expect(soundRunning()).toBe(true);
    spoken[0].onend();
    expect(soundRunning()).toBe(false);
    speak('Noch einmal');
    stop();
    (spoken[1] as FakeUtterance & { onstart: () => void }).onstart();
    expect(soundRunning()).toBe(false);
    expect(speaksCurrent()).toBe(false);
  });

  it('a voice error releases the button again', () => {
    speak('Hilfe');
    spoken[0].onerror();
    expect(speaksCurrent()).toBe(false);
  });
});

describe('Sprechhilfe: stop wired up in the script', () => {
  const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');
  it('full screen stops instead of restarting, page change and closing stop', () => {
    const script = read('src/lib/client/app.ts');
    expect(script).toMatch(/soundRunning\(\)\) \{[^}]*stop\(\);/);
    expect(script).toContain("signal.addEventListener('abort', stop)");
    expect(script).toContain("'pagehide', stop");
    expect(script).toMatch(/'close',\s*\(\) => \{\s*stop\(\);/);
  });
  it('voice test and sequence stop on another tap', () => {
    expect(read('src/lib/client/mine.ts')).toMatch(/speaksCurrent\(test\)\) \{\s*stop\(\);/);
  });
});
