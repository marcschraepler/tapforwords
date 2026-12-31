import { DictationFailure, transcriptOf, type DictationAdapter, type DictationAvailability, type DictationError, type DictationEvent } from '../dictation';
import type { Language } from '../bases';

type Report = { sessionId: string; kind: DictationEvent['kind']; text?: string; settles?: boolean; code?: string };

/** `DictationPlugin.swift` and `DictationPlugin.java`. Both refuse to start where the device cannot recognise by itself. */
export interface DictationPlugin {
  availability(d: { locale: string }): Promise<{ state?: string }>;
  start(d: { sessionId: string; locale: string }): Promise<void>;
  stop(d: { sessionId: string }): Promise<void>;
  cancel(d: { sessionId: string }): Promise<void>;
  addListener(name: 'dictation', f: (report: Report) => void): unknown;
}

declare global {
  interface Window {
    /** Set by `native/web/bridge.ts`, which runs before the scripts of the page. */
    tfwDictation?: DictationAdapter;
  }
}

const STATES: readonly string[] = ['available', 'missing-language', 'permission-denied'] satisfies DictationAvailability[];
const CODES: readonly string[] = ['nothing', 'denied', 'busy', 'language'] satisfies DictationError[];
const codeOf = (code: string | undefined): DictationError => (code && CODES.includes(code) ? (code as DictationError) : 'unavailable');
/** Some speech services of Android never answer. */
const PATIENCE = 4000;

export function nativeDictation(plugin: DictationPlugin): DictationAdapter {
  let running: { id: string; notify: (e: DictationEvent) => void; transcript: ReturnType<typeof transcriptOf> } | null = null;
  let listens = false;
  const listen = () => {
    if (listens) return;
    listens = true;
    plugin.addListener('dictation', ({ sessionId, kind, text, settles, code }) => {
      if (running?.id !== sessionId) return;
      const { notify, transcript } = running;
      if (kind === 'partial' || kind === 'final') return notify({ sessionId, kind, text: transcript(text ?? '', kind, settles) });
      if (kind === 'error') return notify({ sessionId, kind, code: codeOf(code) });
      notify({ sessionId, kind });
    });
  };
  return {
    async availability(locale) {
      const late = new Promise<{ state?: string }>((done) => setTimeout(done, PATIENCE, {}));
      const { state } = await Promise.race([plugin.availability({ locale }), late]).catch(() => ({ state: undefined }));
      return state && STATES.includes(state) ? (state as DictationAvailability) : 'unavailable';
    },
    async start({ sessionId, locale }, notify) {
      listen();
      running = { id: sessionId, notify, transcript: transcriptOf(locale.split('-')[0] as Language) };
      try {
        await plugin.start({ sessionId, locale });
      } catch (error) {
        if (running?.id === sessionId) running = null;
        throw new DictationFailure(codeOf((error as Error | null)?.message));
      }
    },
    stop: (sessionId) => plugin.stop({ sessionId }),
    async cancel(sessionId) {
      if (running?.id === sessionId) running = null;
      await plugin.cancel({ sessionId });
    },
  };
}
