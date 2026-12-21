/**
 * The Android WebView has no `speechSynthesis`. This substitute provides the part of the web interface
 * that Sprechhilfe uses, on top of the device's speech output (`SprachausgabePlugin`).
 */
export interface SprachPlugin {
  stimmen(): Promise<{ bereit: boolean; stimmen: { id: string; sprache: string; qualitaet: number }[] }>;
  sprechen(auftrag: { id: string; text: string; stimme?: string; sprache: string; tempo: number }): Promise<void>;
  stoppen(): Promise<void>;
  addListener(name: 'sprache' | 'bereit', f: (daten: { id: string; art: 'beginn' | 'ende' | 'fehler' | 'gestoppt' }) => void): unknown;
}

/** Some services report nothing: without these limits “Stoppen” would stay stuck. */
const BEGINN_FRIST = 8_000;
const endeFrist = (text: string, tempo: number) => Math.max(15_000, (text.length * 250) / tempo);

class Aeusserung {
  lang = '';
  voice: SpeechSynthesisVoice | null = null;
  rate = 1;
  onstart: (() => void) | null = null;
  onend: (() => void) | null = null;
  onerror: ((e: { error: string }) => void) | null = null;
  constructor(public text: string) {}
}

export function sprachausgabe(plugin: SprachPlugin, ziel: Window = window): void {
  let stimmen: SpeechSynthesisVoice[] = [];
  let laufend: { id: string; a: Aeusserung } | null = null;
  let frist: ReturnType<typeof setTimeout> | undefined;
  let nummer = 0;
  const vorsatz = Math.random().toString(36).slice(2, 8);
  const stoppen = () => void plugin.stoppen().catch(() => {});

  const beende = () => {
    clearTimeout(frist);
    laufend = null;
    synth.speaking = false;
    synth.pending = false;
  };

  const synth = Object.assign(new EventTarget(), {
    speaking: false,
    pending: false,
    paused: false,
    getVoices: () => stimmen,
    resume: () => {},
    cancel: () => {
      beende();
      stoppen();
    },
    speak: (a: Aeusserung) => {
      beende();
      const id = `${vorsatz}-${++nummer}`;
      laufend = { id, a };
      synth.pending = true;
      const scheitere = () => {
        if (laufend?.id !== id) return;
        beende();
        a.onerror?.({ error: 'synthesis-failed' });
      };
      frist = setTimeout(() => {
        stoppen();
        scheitere();
      }, BEGINN_FRIST);
      plugin.sprechen({ id, text: a.text, sprache: a.voice?.lang ?? a.lang, tempo: a.rate, ...(a.voice && { stimme: a.voice.voiceURI }) }).catch(scheitere);
    },
  });

  plugin.addListener('sprache', ({ id, art }) => {
    if (laufend?.id !== id) return;
    const { a } = laufend;
    if (art === 'beginn') {
      clearTimeout(frist);
      synth.pending = false;
      synth.speaking = true;
      frist = setTimeout(() => {
        beende();
        stoppen();
        a.onend?.();
      }, endeFrist(a.text, a.rate));
      a.onstart?.();
      return;
    }
    beende();
    if (art === 'ende') a.onend?.();
    else a.onerror?.({ error: art === 'fehler' ? 'synthesis-failed' : 'interrupted' });
  });

  const lade = () =>
    void plugin.stimmen().then(
      ({ stimmen: roh }) => {
        const seite = ziel.document.documentElement?.lang || 'de';
        const sprachname = (code: string) => new Intl.DisplayNames([seite], { type: 'language' }).of(code.split('-')[0]!) ?? code;
        const anzahl = new Map<string, number>();
        for (const s of roh) anzahl.set(sprachname(s.sprache), (anzahl.get(sprachname(s.sprache)) ?? 0) + 1);
        const bisher = new Map<string, number>();
        stimmen = roh.map((s) => {
          const name = sprachname(s.sprache);
          bisher.set(name, (bisher.get(name) ?? 0) + 1);
          return { voiceURI: s.id, lang: s.sprache, localService: true, default: false, name: anzahl.get(name)! > 1 ? `${name} ${bisher.get(name)}` : name };
        });
        synth.dispatchEvent(new Event('voiceschanged'));
      },
      () => {},
    );
  plugin.addListener('bereit', lade);
  lade();
  ziel.document.addEventListener('visibilitychange', () => ziel.document.visibilityState === 'visible' && lade());

  Object.defineProperty(ziel, 'speechSynthesis', { configurable: true, value: synth });
  Object.defineProperty(ziel, 'SpeechSynthesisUtterance', { configurable: true, value: Aeusserung });
}
