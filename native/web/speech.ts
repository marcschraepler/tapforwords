/**
 * The Android WebView has no `speechSynthesis`. This substitute provides the part of the web interface
 * that the app uses, on top of the device's speech output (`SpeechPlugin`).
 */
export interface SpeechPlugin {
  voices(): Promise<{ ready: boolean; voices: { id: string; language: string; quality: number }[] }>;
  speak(job: { id: string; text: string; voice?: string; language: string; tempo: number }): Promise<void>;
  stop(): Promise<void>;
  addListener(name: 'speech' | 'ready', f: (data: { id: string; kind: 'begin' | 'end' | 'error' | 'stopped' }) => void): unknown;
}

/** Some services report nothing: without these limits “Stoppen” would stay stuck. */
const START_DEADLINE = 8_000;
const endDeadline = (text: string, tempo: number) => Math.max(15_000, (text.length * 250) / tempo);

class FakeUtterance {
  lang = '';
  voice: SpeechSynthesisVoice | null = null;
  rate = 1;
  onstart: (() => void) | null = null;
  onend: (() => void) | null = null;
  onerror: ((e: { error: string }) => void) | null = null;
  constructor(public text: string) {}
}

export function speechOutput(plugin: SpeechPlugin, target: Window = window): void {
  let voices: SpeechSynthesisVoice[] = [];
  let running: { id: string; a: FakeUtterance } | null = null;
  let deadline: ReturnType<typeof setTimeout> | undefined;
  let number = 0;
  const prefix = Math.random().toString(36).slice(2, 8);
  const stop = () => void plugin.stop().catch(() => {});

  const end = () => {
    clearTimeout(deadline);
    running = null;
    synth.speaking = false;
    synth.pending = false;
  };

  const synth = Object.assign(new EventTarget(), {
    speaking: false,
    pending: false,
    paused: false,
    getVoices: () => voices,
    resume: () => {},
    cancel: () => {
      end();
      stop();
    },
    speak: (a: FakeUtterance) => {
      end();
      const id = `${prefix}-${++number}`;
      running = { id, a };
      synth.pending = true;
      const fail = () => {
        if (running?.id !== id) return;
        end();
        a.onerror?.({ error: 'synthesis-failed' });
      };
      deadline = setTimeout(() => {
        stop();
        fail();
      }, START_DEADLINE);
      plugin.speak({ id, text: a.text, language: a.voice?.lang ?? a.lang, tempo: a.rate, ...(a.voice && { voice: a.voice.voiceURI }) }).catch(fail);
    },
  });

  plugin.addListener('speech', ({ id, kind }) => {
    if (running?.id !== id) return;
    const { a } = running;
    if (kind === 'begin') {
      clearTimeout(deadline);
      synth.pending = false;
      synth.speaking = true;
      deadline = setTimeout(() => {
        end();
        stop();
        a.onend?.();
      }, endDeadline(a.text, a.rate));
      a.onstart?.();
      return;
    }
    end();
    if (kind === 'end') a.onend?.();
    else a.onerror?.({ error: kind === 'error' ? 'synthesis-failed' : 'interrupted' });
  });

  const load = () =>
    void plugin.voices().then(
      ({ voices: raw }) => {
        const page = target.document.documentElement?.lang || 'de';
        const languageName = (code: string) => new Intl.DisplayNames([page], { type: 'language' }).of(code.split('-')[0]!) ?? code;
        const count = new Map<string, number>();
        for (const s of raw) count.set(languageName(s.language), (count.get(languageName(s.language)) ?? 0) + 1);
        const previous = new Map<string, number>();
        voices = raw.map((s) => {
          const name = languageName(s.language);
          previous.set(name, (previous.get(name) ?? 0) + 1);
          return { voiceURI: s.id, lang: s.language, localService: true, default: false, name: count.get(name)! > 1 ? `${name} ${previous.get(name)}` : name };
        });
        synth.dispatchEvent(new Event('voiceschanged'));
      },
      () => {},
    );
  plugin.addListener('ready', load);
  load();
  target.document.addEventListener('visibilitychange', () => target.document.visibilityState === 'visible' && load());

  Object.defineProperty(target, 'speechSynthesis', { configurable: true, value: synth });
  Object.defineProperty(target, 'SpeechSynthesisUtterance', { configurable: true, value: FakeUtterance });
}
