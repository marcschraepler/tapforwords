/**
 * The Android WebView has no `speechSynthesis`. This substitute provides the part of the web interface
 * that Sprechhilfe uses, on top of the device's speech output (`SprachausgabePlugin`).
 */
export interface LanguagePlugin {
  stimmen(): Promise<{ bereit: boolean; stimmen: { id: string; sprache: string; quality: number }[] }>;
  sprechen(job: { id: string; text: string; stimme?: string; sprache: string; tempo: number }): Promise<void>;
  stoppen(): Promise<void>;
  addListener(name: 'sprache' | 'bereit', f: (data: { id: string; art: 'beginn' | 'ende' | 'fehler' | 'gestoppt' }) => void): unknown;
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

export function speechOutput(plugin: LanguagePlugin, target: Window = window): void {
  let voices: SpeechSynthesisVoice[] = [];
  let running: { id: string; a: FakeUtterance } | null = null;
  let deadline: ReturnType<typeof setTimeout> | undefined;
  let number = 0;
  const prefix = Math.random().toString(36).slice(2, 8);
  const stop = () => void plugin.stoppen().catch(() => {});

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
      plugin.sprechen({ id, text: a.text, sprache: a.voice?.lang ?? a.lang, tempo: a.rate, ...(a.voice && { stimme: a.voice.voiceURI }) }).catch(fail);
    },
  });

  plugin.addListener('sprache', ({ id, art: kind }) => {
    if (running?.id !== id) return;
    const { a } = running;
    if (kind === 'beginn') {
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
    if (kind === 'ende') a.onend?.();
    else a.onerror?.({ error: kind === 'fehler' ? 'synthesis-failed' : 'interrupted' });
  });

  const load = () =>
    void plugin.stimmen().then(
      ({ stimmen: raw }) => {
        const page = target.document.documentElement?.lang || 'de';
        const languageName = (code: string) => new Intl.DisplayNames([page], { type: 'language' }).of(code.split('-')[0]!) ?? code;
        const count = new Map<string, number>();
        for (const s of raw) count.set(languageName(s.sprache), (count.get(languageName(s.sprache)) ?? 0) + 1);
        const previous = new Map<string, number>();
        voices = raw.map((s) => {
          const name = languageName(s.sprache);
          previous.set(name, (previous.get(name) ?? 0) + 1);
          return { voiceURI: s.id, lang: s.sprache, localService: true, default: false, name: count.get(name)! > 1 ? `${name} ${previous.get(name)}` : name };
        });
        synth.dispatchEvent(new Event('voiceschanged'));
      },
      () => {},
    );
  plugin.addListener('bereit', load);
  load();
  target.document.addEventListener('visibilitychange', () => target.document.visibilityState === 'visible' && load());

  Object.defineProperty(target, 'speechSynthesis', { configurable: true, value: synth });
  Object.defineProperty(target, 'SpeechSynthesisUtterance', { configurable: true, value: FakeUtterance });
}
