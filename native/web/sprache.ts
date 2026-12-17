/**
 * Die Android-WebView hat kein `speechSynthesis`. Dieser Ersatz bietet den Teil der Web-Schnittstelle,
 * den die Sprechhilfe nutzt, auf der Sprachausgabe des Geräts.
 */
import type { TextToSpeechPlugin } from '@capacitor-community/text-to-speech';

type Plugin = Pick<TextToSpeechPlugin, 'speak' | 'stop' | 'getSupportedVoices'>;

class Aeusserung {
  lang = '';
  voice: SpeechSynthesisVoice | null = null;
  rate = 1;
  onstart: (() => void) | null = null;
  onend: (() => void) | null = null;
  onerror: ((e: { error: string }) => void) | null = null;
  constructor(public text: string) {}
}

export function sprachausgabe(plugin: Plugin, ziel: Window = window): void {
  let stimmen: SpeechSynthesisVoice[] = [];
  let auftrag = 0;

  const synth = Object.assign(new EventTarget(), {
    speaking: false,
    pending: false,
    paused: false,
    getVoices: () => stimmen,
    resume: () => {},
    cancel: () => {
      auftrag++;
      synth.speaking = false;
      void plugin.stop().catch(() => {});
    },
    speak: (a: Aeusserung) => {
      const mein = ++auftrag;
      synth.speaking = true;
      // Das Plugin meldet keinen Beginn.
      setTimeout(() => mein === auftrag && a.onstart?.(), 0);
      const nummer = a.voice ? stimmen.findIndex((s) => s.voiceURI === a.voice!.voiceURI) : -1;
      plugin
        .speak({ text: a.text, lang: a.voice?.lang ?? a.lang, rate: a.rate, ...(nummer >= 0 && { voice: nummer }), queueStrategy: 0 })
        .then(
          () => {
            if (mein !== auftrag) return;
            synth.speaking = false;
            a.onend?.();
          },
          () => {
            if (mein !== auftrag) return;
            synth.speaking = false;
            a.onerror?.({ error: 'synthesis-failed' });
          },
        );
    },
  });

  // Die Stimmen sind erst da, wenn der Dienst des Geräts gestartet ist.
  const lade = (versuch = 0) =>
    void plugin.getSupportedVoices().then(
      ({ voices }) => {
        if (voices.length === 0 && versuch < 10) return void setTimeout(() => lade(versuch + 1), 300);
        stimmen = voices;
        synth.dispatchEvent(new Event('voiceschanged'));
      },
      () => versuch < 10 && setTimeout(() => lade(versuch + 1), 300),
    );
  lade();
  ziel.document.addEventListener('visibilitychange', () => ziel.document.visibilityState === 'visible' && lade());

  Object.defineProperty(ziel, 'speechSynthesis', { configurable: true, value: synth });
  Object.defineProperty(ziel, 'SpeechSynthesisUtterance', { configurable: true, value: Aeusserung });
}
