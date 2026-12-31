import { DictationFailure, type DictationAdapter, type DictationError, type DictationEvent } from '../dictation';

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
}

const ERRORS: Record<string, DictationError> = {
  'no-speech': 'nothing',
  'not-allowed': 'denied',
  'audio-capture': 'busy',
  aborted: 'busy',
  'language-not-supported': 'language',
};

/**
 * Only browsers that promise recognition on the device (`processLocally`) and confirm the language for it. The mere presence of
 * `webkitSpeechRecognition` usually means a server. Language packs are not installed from here: browsers hide even existing
 * ones until a site asks to install them, so dictation is rarely offered in the browser for now.
 */
export function webDictation(target: Window & typeof globalThis = window): DictationAdapter {
  const names = target as unknown as { SpeechRecognition?: RecognitionClass; webkitSpeechRecognition?: RecognitionClass };
  const Service = names.SpeechRecognition ?? names.webkitSpeechRecognition;
  // Chromium without a speech service (crawlers, page tests) does not answer `available()`, the whole page crashes (Chromium 159).
  const headless = /HeadlessChrome/.test(target.navigator?.userAgent ?? '');
  const local = Boolean(Service && !headless && target.isSecureContext && 'processLocally' in Service.prototype && typeof Service.available === 'function');
  let running: { id: string; service: Recognition } | null = null;
  const of = (id: string) => (running?.id === id ? running.service : null);

  return {
    async availability(locale) {
      if (!local) return 'unavailable';
      const state = await Service!.available!({ langs: [locale], processLocally: true }).catch(() => 'unavailable');
      return state === 'available' ? 'available' : state === 'downloadable' || state === 'downloading' ? 'missing-language' : 'unavailable';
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
      service.onstart = () => notify({ sessionId, kind: 'started' });
      service.onresult = ({ results }) => {
        const parts = Array.from(results);
        const text = parts.map((r) => r[0]?.transcript.trim() ?? '').filter(Boolean).join(locale.startsWith('zh') ? '' : ' ');
        notify({ sessionId, kind: parts.every((r) => r.isFinal) ? 'final' : 'partial', text });
      };
      service.onerror = ({ error }) => notify({ sessionId, kind: 'error', code: ERRORS[error] ?? 'unavailable' });
      service.onend = () => {
        if (running?.service === service) running = null;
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
