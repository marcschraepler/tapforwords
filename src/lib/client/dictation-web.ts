import { DictationFailure, type DictationAdapter, type DictationError, type DictationEvent } from '../dictation';
import { microphoneLevel } from './microphone-level';

/** The part of the Web Speech API that is used here; the types of TypeScript do not know local recognition yet. */
interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  processLocally: boolean;
  onstart: (() => void) | null;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
interface RecognitionClass {
  new (): Recognition;
  prototype: Recognition;
  available?(options: { langs: string[]; processLocally: boolean }): Promise<string>;
  install?(options: { langs: string[]; processLocally: boolean }): Promise<boolean>;
}

const ERRORS: Record<string, DictationError> = {
  'no-speech': 'nothing',
  'not-allowed': 'denied',
  'audio-capture': 'busy',
  aborted: 'busy',
  'language-not-supported': 'language',
};

/** What only a person at the page causes. Not `scroll`: programs that take pictures of pages scroll too. */
const SIGNS = ['pointermove', 'pointerdown', 'touchstart', 'keydown', 'wheel'] as const;

/**
 * Resolves once a person has used the page. Chromium without a speech service crashes the whole page on `available()`
 * (Chromium 159, the headless shell), and such browsers load pages for search engines and link previews under any name.
 * They do not move a pointer or press a key, so the question waits for that. The control appears a moment later for it.
 */
const personAt = (target: Window & typeof globalThis): Promise<void> =>
  new Promise((done) => {
    if ((target.navigator as Navigator | undefined)?.userActivation?.hasBeenActive) return done();
    const waiting = new AbortController();
    const seen = (e: Event) => {
      if (!e.isTrusted) return;
      waiting.abort();
      done();
    };
    for (const name of SIGNS) target.addEventListener(name, seen, { capture: true, passive: true, signal: waiting.signal });
  });

/**
 * Only browsers that promise recognition on the device (`processLocally`) and confirm the language for it. The mere presence of
 * `webkitSpeechRecognition` usually means a server. Browsers report even an existing language pack as “downloadable” until the
 * site has asked for it once, so the first tap always goes through `install`.
 */
export function webDictation(target: Window & typeof globalThis = window): DictationAdapter {
  const names = target as unknown as { SpeechRecognition?: RecognitionClass; webkitSpeechRecognition?: RecognitionClass };
  const Service = names.SpeechRecognition ?? names.webkitSpeechRecognition;
  // The browser tests use the page like a person, so `personAt` does not cover them: their browser says what it is.
  const headless = /HeadlessChrome/.test(target.navigator?.userAgent ?? '');
  const local = Boolean(Service && !headless && target.isSecureContext && 'processLocally' in Service.prototype && typeof Service.available === 'function');
  let running: { id: string; service: Recognition } | null = null;
  const of = (id: string) => (running?.id === id ? running.service : null);
  let person: Promise<void> | null = null;

  return {
    async availability(locale) {
      if (!local) return 'unavailable';
      await (person ??= personAt(target));
      const state = await Service!.available!({ langs: [locale], processLocally: true }).catch(() => 'unavailable');
      if (state === 'available') return 'available';
      if (state !== 'downloadable' && state !== 'downloading') return 'unavailable';
      // A pack takes about 200 MB: not over a mobile connection or against the wish to save data.
      const { connection } = (target.navigator ?? {}) as { connection?: { saveData?: boolean; type?: string } };
      return Service!.install && !connection?.saveData && connection?.type !== 'cellular' ? 'installable' : 'missing-language';
    },
    async install(locale) {
      return (await Service?.install?.({ langs: [locale], processLocally: true }).catch(() => false)) === true;
    },
    async start({ sessionId, locale }, notify: (e: DictationEvent) => void) {
      if (!local) throw new DictationFailure('unavailable');
      const service = new Service!();
      service.processLocally = true;
      if (service.processLocally !== true) throw new DictationFailure('unavailable');
      service.lang = locale;
      // A pause must not end the session; the person decides when it is over.
      service.continuous = true;
      service.interimResults = true;
      let level: ReturnType<typeof microphoneLevel> | null = null;
      let heard = false;
      service.onstart = () => {
        level = microphoneLevel(target);
        notify({ sessionId, kind: 'started' });
      };
      service.onresult = ({ results }) => {
        const parts = Array.from(results);
        const text = parts.map((r) => r[0]?.transcript.trim() ?? '').filter(Boolean).join(locale.startsWith('zh') ? '' : ' ');
        heard ||= Boolean(text);
        notify({ sessionId, kind: parts.every((r) => r.isFinal) ? 'final' : 'partial', text });
      };
      service.onerror = ({ error }) => {
        const code = ERRORS[error] ?? 'unavailable';
        notify({ sessionId, kind: 'error', code: code === 'nothing' && !heard && level?.silent() ? 'silent' : code });
      };
      service.onend = () => {
        if (running?.service === service) running = null;
        // Chrome ends without starting and without an error when its speech service is gone (seen in Chrome 159).
        if (!level) notify({ sessionId, kind: 'error', code: 'unavailable' });
        else if (!heard && level.silent()) notify({ sessionId, kind: 'error', code: 'silent' });
        level?.close();
        notify({ sessionId, kind: 'ended' });
      };
      running = { id: sessionId, service };
      try {
        service.start();
      } catch {
        running = null;
        throw new DictationFailure('busy');
      }
    },
    async stop(id) {
      of(id)?.stop();
    },
    async cancel(id) {
      const service = of(id);
      running = service ? null : running;
      service?.abort();
    },
  };
}
