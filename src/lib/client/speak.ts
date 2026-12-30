import { STORAGE_KEYS } from '../constants';
import { TEMPO, customUid, decideVoice, gender, localVoices, setDevicesLanguages, tempoName, chooseVoice, type Decision, type Gender } from '../voice';
import { audioAddress, unlockAudio, keepOffline, hasBundledVoice, playAudio, stopAudio, directory } from './audio';
import { updateRuntime, create, isLoaded } from './download';
import { pageTexts } from './texts';
import type { Language } from '../bases';

if (typeof navigator !== 'undefined') setDevicesLanguages(navigator.languages?.length ? navigator.languages : [navigator.language ?? '']);

/**
 * Speech output of Tap for Words: with a voice of the device or, for the desired gender,
 * with the bundled audio files. Nothing speaks over the network. If there is no way, the
 * sentence stays silent and the large display says so.
 *
 * The chosen voice is only in localStorage and is read there for every announcement, never held in a
 * module variable: Tap for Words loads pages without ClientRouter, and „Zurück“ brings back the
 * start screen including its frozen script state from the bfcache, i.e. from before the new choice.
 */

export type VoicesState = 'laedt' | 'bereit' | 'keine';

let state: VoicesState = 'laedt';
let job = 0;
let spoken: string | null = null;
let computes = false;
/** Something is really audible; while it has only been requested, „Stopp“ stays away. */
let soundThere = false;
let cancelledAt = 0;
let begunAt = -Infinity;
/** As for recordings: the second tap of a trembling hand must not end what the first one started. */
const STOP_LOCK_MS = 800;
/** Device voices that ended without sound in this session (e.g. in in-app browsers / WebViews). */
const mutedVoices = new Set<string>();

/** Reports start and end of an announcement so buttons can switch between „Nochmal sagen“ and „Stopp“. */
export const SPEAK_EVENT = 'sprechhilfe-sprechen';
const report = () => document.dispatchEvent(new CustomEvent(SPEAK_EVENT));
/** An announcement did not happen; the interface says so instead of staying silent. */
export const SOUND_ERROR_EVENT = 'sprechhilfe-tonfehler';
/** Something is really audible (not just requested). */
export const SOUND_START_EVENT = 'sprechhilfe-tonstart';
const reportSoundStart = () => {
  document.dispatchEvent(new CustomEvent(SOUND_START_EVENT));
  // A late start after `stoppe()` must not show „Stopp“ again.
  if (spoken !== null) {
    soundThere = true;
    report();
  }
};

/** Without `text`: is anything speaking; with `text`: exactly this sentence. */
export const speaksCurrent = (text?: string): boolean => spoken !== null && (text === undefined || text === spoken);
export const computesCurrent = (): boolean => computes;
export const soundRunning = (): boolean => soundThere;
/** Whether this tap on “Stoppen” is meant. Keyboard, switch control and screen readers (`detail` 0) stop at any time. */
export const stopMeant = (e: MouseEvent): boolean => e.detail === 0 || performance.now() - begunAt >= STOP_LOCK_MS;

/** Sets a read-aloud button to the current state: icon, wave and „Stoppen“ (CSS in AppLayout). */
export function showPlayback(button: HTMLElement): void {
  button.dataset.stop = String(soundThere);
  button.dataset.computing = String(computes);
}

export function canSpeak(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
}

const voicesKey = (language: Language = pageTexts().language) =>
  ({
    de: STORAGE_KEYS.VOICE,
    fr: STORAGE_KEYS.VOICE_FR,
    it: STORAGE_KEYS.VOICE_IT,
    en: STORAGE_KEYS.VOICE_EN,
    sv: STORAGE_KEYS.VOICE_SV,
    es: STORAGE_KEYS.VOICE_ES,
    pt: STORAGE_KEYS.VOICE_PT,
    nl: STORAGE_KEYS.VOICE_NL,
    pl: STORAGE_KEYS.VOICE_PL,
    tr: STORAGE_KEYS.VOICE_TR,
    uk: STORAGE_KEYS.VOICE_UK,
    ru: STORAGE_KEYS.VOICE_RU,
    zh: STORAGE_KEYS.VOICE_ZH,
  })[language];

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

const wantedGender = (): Gender | null => {
  const raw = read(STORAGE_KEYS.GENDER);
  return raw === 'w' || raw === 'm' ? raw : null;
};

/** The recording that steps in when this device voice stays silent. */
const replacementKind = (voice: SpeechSynthesisVoice, language?: Language): Gender => {
  const kind = wantedGender() ?? gender(voice) ?? 'w';
  // Portuguese only has male recordings: the other voice is better than silence.
  return hasBundledVoice(kind, language) ? kind : kind === 'w' ? 'm' : 'w';
};

/** Fetches all sentences at once: fetched one by one, each request would reveal the tapped sentence to the server. */
export function storeRecordings(language?: Language): void {
  const e = decision(language);
  if (e?.typ === 'sprechhilfe') void keepOffline(e.art, language);
  // A device voice can turn out to be silent; without a connection only a stored recording then helps.
  else if (e && !(navigator as { connection?: { saveData?: boolean } }).connection?.saveData) void keepOffline(replacementKind(e.stimme, language), language);
}

/** Which voice lives entirely on the device; sprich() must know this without waiting. */
const onDevice = new Set<Gender>();

export async function checkLoaded(): Promise<void> {
  const v = directory();
  if (!v) return;
  for (const kind of ['w', 'm'] as const) {
    if (v.laden[kind] !== undefined && (await isLoaded(v.sprache, kind))) onDevice.add(kind);
    else onDevice.delete(kind);
  }
  if (onDevice.size > 0 && navigator.onLine !== false) void updateRuntime().catch(() => {});
}

export const isOnDevice = (kind: Gender): boolean => onDevice.has(kind);

function prepare(): void {
  const e = decision();
  const v = directory();
  if (v && e?.typ === 'sprechhilfe' && onDevice.has(e.art)) void create(v.sprache, e.art, '');
}

/** Voices are often only reported after loading (`voiceschanged`). */
export function initVoice(signal: AbortSignal, atChange: (state: VoicesState) => void): void {
  mutedVoices.clear();
  cancelledAt = 0;
  const synth = canSpeak() ? window.speechSynthesis : null;
  const reported = () => (synth?.getVoices().length ?? 0) > 0;
  const check = () => {
    state = canOutput() ? 'bereit' : !synth || reported() ? 'keine' : 'laedt';
    atChange(state);
  };
  check();
  void checkLoaded().then(() => {
    if (onDevice.size > 0 && !signal.aborted) atChange(state);
    (window.requestIdleCallback ?? setTimeout)(prepare);
  });
  window.addEventListener('pageshow', (e) => e.persisted && void checkLoaded(), { signal });
  if (!synth || reported()) storeRecordings();
  else synth.addEventListener('voiceschanged', () => storeRecordings(), { once: true, signal });
  window.addEventListener('pageshow', (e) => e.persisted && check(), { signal });
  if (!synth) return;
  synth.addEventListener('voiceschanged', check, { signal });
  if (reported()) return;
  // iOS does not always fire `voiceschanged`: check again, and only say „keine Stimme“ after 3 s.
  let attempts = 0;
  const lookUp = setInterval(() => {
    if (reported()) {
      clearInterval(lookUp);
      check();
    } else if (++attempts >= 12) {
      clearInterval(lookUp);
      awaited = true;
      state = canOutput() ? 'bereit' : 'keine';
      storeRecordings();
      atChange(state);
    }
  }, 250);
  signal.addEventListener('abort', () => clearInterval(lookUp));
}

export const voicesState = (): VoicesState => state;

const devicesVoices = (): SpeechSynthesisVoice[] => (canSpeak() ? window.speechSynthesis.getVoices() : []);

export const availableVoices = (): SpeechSynthesisVoice[] => localVoices(devicesVoices(), pageTexts().language);

/** Only after the waiting time in `initVoice` has passed is an empty voice list considered final. */
let awaited = false;

/** Without a device voice (e.g. in the Facebook browser on Android) the recordings speak, even without a prior choice. */
function recordingsStattSilence(language: Language): Decision<SpeechSynthesisVoice> | null {
  if (canSpeak() && !awaited && devicesVoices().length === 0) return null;
  const kind = (['w', 'm'] as const).find((a) => hasBundledVoice(a, language));
  return kind ? { typ: 'sprechhilfe', art: kind } : null;
}

/** Without an explicit choice the card in another language sounds like the voice the settings show for the page. */
const genderFor = (language: Language): Gender | null => wantedGender() ?? (language === pageTexts().language ? null : activeGender());

function decision(language: Language = pageTexts().language): Decision<SpeechSynthesisVoice> | null {
  const e = decideVoice(devicesVoices(), language, read(voicesKey(language)), genderFor(language));
  // Languages without recordings (es, pt, nl, pl): there is no bundled voice there, so the device voice speaks and counts.
  if (e?.typ === 'sprechhilfe' && !hasBundledVoice(e.art, language)) {
    const device = chooseVoice(devicesVoices(), language, read(voicesKey(language)));
    return device ? { typ: 'geraet', stimme: device } : recordingsStattSilence(language);
  }
  return e ?? recordingsStattSilence(language);
}

/** The device voice that steps in where the bundled voice has no finished sentence. */
const replacementVoice = (language: Language = pageTexts().language): SpeechSynthesisVoice | null =>
  chooseVoice(devicesVoices(), language, read(voicesKey(language)), genderFor(language));

function canOutput(language?: Language): boolean {
  if (replacementVoice(language)) return true;
  const e = decision(language);
  return e?.typ === 'sprechhilfe' && hasBundledVoice(e.art, language);
}

export const hasVoice = (language?: Language): boolean => canOutput(language);

/** Self-written sentences have no recording: they need a device voice or a downloaded voice. */
export function canSpeakFreely(): boolean {
  if (replacementVoice()) return true;
  const e = decision();
  return e?.typ === 'sprechhilfe' && onDevice.has(e.art);
}

export const activeVoice = (): string | null => {
  const e = decision();
  return !e ? null : e.typ === 'geraet' ? e.stimme.voiceURI : customUid(e.art);
};

export const activeGender = (): Gender | null => {
  const e = decision();
  return !e ? null : e.typ === 'geraet' ? gender(e.stimme) : e.art;
};

/** The genders this device can really speak with, by a voice of its own or by the recordings. */
export const choosableGenders = (): Gender[] => (['m', 'w'] as const).filter((kind) => hasBundledVoice(kind) || availableVoices().some((s) => gender(s) === kind));

/** The recordings speak, but what the person wrote needs the device, which has no voice of this gender. */
export const otherVoiceForOwnSentences = (): boolean => {
  const e = decision();
  return e?.typ === 'sprechhilfe' && !onDevice.has(e.art) && replacementVoice() !== null;
};

function remember(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    /* without storage the choice lasts until the page is left */
  }
}

/** A voice chosen by name also determines the gender for the other languages. */
export function setVoice(voiceURI: string): void {
  const chosen = chooseVoice(availableVoices(), pageTexts().language, voiceURI);
  remember(voicesKey(), voiceURI);
  remember(STORAGE_KEYS.GENDER, chosen ? gender(chosen) : null);
  storeRecordings();
}

export function setGender(kind: Gender): void {
  remember(STORAGE_KEYS.GENDER, kind);
  const previous = read(voicesKey());
  const matching = chooseVoice(availableVoices(), pageTexts().language, previous, kind);
  // A voice of the device comes first: it also says what the person wrote.
  if (matching && gender(matching) === kind) remember(voicesKey(), matching.voiceURI);
  else if (previous?.startsWith('sprechhilfe:')) remember(voicesKey(), null);
  storeRecordings();
}

const tempo = (): number => TEMPO[tempoName(read(STORAGE_KEYS.TEMPO))];

/** Sample with exactly this voice, without changing the choice. */
export function testWith(voiceURI: string, text: string): boolean {
  const choice = availableVoices().find((s) => s.voiceURI === voiceURI);
  return choice ? announcement(text, choice) : false;
}

/** One piece of a longer text; without a recording (`null`) the device voice says it. */
type Track = { text: string; source: string | null };

/** The recording of the whole text or, for a text made of pieces, the pieces that have one. */
function recordingOf(text: string, kind: Gender, language?: Language, parts?: readonly string[]): string | Track[] | null {
  const whole = audioAddress(text, kind, language);
  if (whole || !parts) return whole;
  const tracks = parts.map((part) => ({ text: part, source: audioAddress(part, kind, language) }));
  return tracks.some((t) => t.source) ? tracks : null;
}

/**
 * `true` if speech actually happens. `sprache` only if the sentence may not be in the page language. `parts`: the same text in
 * pieces, for texts that are put together from fixed sentences (aphasia card).
 */
export function speak(text: string, language?: Language, parts?: readonly string[]): boolean {
  const e = decision(language);
  if (!e) {
    // While initVoice is still waiting for delayed device voices, play the recording right away instead of staying silent.
    const wish = genderFor(language ?? pageTexts().language);
    const sequence: readonly Gender[] = wish === 'm' ? ['m', 'w'] : ['w', 'm'];
    for (const kind of sequence) {
      const source = recordingOf(text, kind, language, parts);
      if (source) return play(text, source, null);
    }
    return false;
  }
  if (e.typ === 'geraet') {
    const replacementAudio = recordingOf(text, replacementKind(e.stimme, language), language, parts);
    if (replacementAudio && mutedVoices.has(e.stimme.voiceURI)) return play(text, replacementAudio, null);
    return announcement(text, e.stimme, replacementAudio);
  }
  const source = recordingOf(text, e.art, language, parts);
  const replacement = replacementVoice(language);
  const complete = typeof source === 'string' || source?.every((t) => t.source);
  if (source && complete) return play(text, source, replacement);
  const page = directory()?.sprache;
  // Only the downloaded voice can also say what the person wrote; the pieces would need a second voice for it.
  if (page && (!language || language === page) && onDevice.has(e.art)) return compute(text, page, e.art, replacement);
  if (source) return play(text, source, replacement);
  return replacement ? announcement(text, replacement) : false;
}

interface Run {
  mein: number;
  ended: () => void;
  failed: () => void;
}

/** Reports the start and returns the completion of exactly this announcement. */
function begin(text: string): Run {
  const mein = ++job;
  begunAt = performance.now();
  spoken = text;
  computes = false;
  soundThere = false;
  report();
  const ended = () => {
    if (mein !== job) return;
    spoken = null;
    soundThere = false;
    report();
  };
  return {
    mein,
    ended,
    failed: () => {
      if (mein !== job) return;
      ended();
      document.dispatchEvent(new CustomEvent(SOUND_ERROR_EVENT));
    },
  };
}

/** Between two sentences of a card; the recordings themselves are trimmed. */
const SENTENCE_PAUSE_MS = 250;

function playTracks(text: string, tracks: readonly Track[], replacement: SpeechSynthesisVoice | null): boolean {
  if (canSpeak()) window.speechSynthesis.cancel();
  const { mein, ended, failed } = begin(text);
  // A sentence nobody could say must not pass unnoticed: the display then says that something was silent.
  let incomplete = false;
  const step = (i: number): void => {
    if (mein !== job) return;
    const track = tracks[i];
    if (!track) return incomplete ? failed() : ended();
    const next = () => {
      setTimeout(() => step(i + 1), SENTENCE_PAUSE_MS);
    };
    const skip = () => {
      incomplete = true;
      step(i + 1);
    };
    if (!track.source) {
      if (replacement) announcement(track.text, replacement, null, { mein, ended: next, failed: skip });
      else skip();
      return;
    }
    playAudio(
      track.source,
      tempo(),
      next,
      () => {
        if (mein !== job) return;
        const rest = tracks.slice(i).map((t) => t.text).join(' ');
        if (replacement) announcement(rest, replacement, null, { mein, ended, failed });
        else failed();
      },
      soundThere ? undefined : reportSoundStart,
      replacement ? 6 : undefined,
    );
  };
  step(0);
  return true;
}

function play(text: string, source: string | readonly Track[], replacement: SpeechSynthesisVoice | null): boolean {
  if (typeof source !== 'string') return playTracks(text, source, replacement);
  if (canSpeak()) window.speechSynthesis.cancel();
  const { mein, ended, failed } = begin(text);
  playAudio(
    source,
    tempo(),
    ended,
    () => {
      if (mein !== job) return;
      if (replacement) announcement(text, replacement);
      else failed();
    },
    reportSoundStart,
    // With a device voice as fallback the long wait is not worth it: the same patience as the offline worker.
    replacement ? 6 : undefined,
  );
  return true;
}

/**
 * A personal recording, at its natural speed. If it is damaged, the voice of the device says the text instead, so that a tile
 * never stays silent because of its recording.
 */
export function speakRecording(text: string, source: string, language?: Language): boolean {
  if (canSpeak()) window.speechSynthesis.cancel();
  const { mein, ended, failed } = begin(text);
  playAudio(
    source,
    1,
    ended,
    () => {
      if (mein !== job) return;
      if (!text || !speak(text, language)) failed();
    },
    reportSoundStart,
    6,
  );
  return true;
}

let soundAddress: string | null = null;

function compute(text: string, language: Language, kind: Gender, replacement: SpeechSynthesisVoice | null): boolean {
  if (canSpeak()) window.speechSynthesis.cancel();
  stopAudio();
  unlockAudio();
  const { mein, ended, failed } = begin(text);
  computes = true;
  report();
  const doneCompute = () => {
    if (mein === job) computes = false;
  };
  const emergencyExit = () => {
    doneCompute();
    if (mein !== job) return;
    if (replacement) announcement(text, replacement);
    else failed();
  };
  void create(language, kind, text).then((sound) => {
    doneCompute();
    if (mein !== job) return;
    if (!sound) {
      void checkLoaded();
      emergencyExit();
      return;
    }
    if (soundAddress) URL.revokeObjectURL(soundAddress);
    soundAddress = URL.createObjectURL(sound);
    report();
    playAudio(soundAddress, tempo(), ended, emergencyExit, reportSoundStart);
  });
  return true;
}

/** `run`: this is one piece of an announcement that has already begun. */
function announcement(text: string, choice: SpeechSynthesisVoice, replacementAudio: string | readonly Track[] | null = null, run?: Run): boolean {
  stopAudio();
  const synth = window.speechSynthesis;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = choice.lang;
  utterance.voice = choice;
  utterance.rate = tempo();
  // Chrome drops an utterance started at the same moment as cancel(), or gets stuck in "paused".
  const occupied = synth.speaking || synth.pending || synth.paused;
  if (occupied) {
    synth.cancel();
    cancelledAt = Date.now();
  }
  if (synth.paused) synth.resume();
  const { mein, ended, failed } = run ?? begin(text);
  let begun = false;
  let startedAt = 0;
  const markBegun = () => {
    if (!begun) reportSoundStart();
    begun = true;
  };
  const emergencyExit = () => {
    if (mein !== job) return;
    if (replacementAudio) {
      mutedVoices.add(choice.voiceURI);
      play(text, replacementAudio, null);
    } else {
      failed();
    }
  };
  utterance.onstart = markBegun;
  utterance.onend = () => {
    if (mein !== job) return;
    // In WebViews / in-app browsers speechSynthesis sometimes ends immediately without onstart and without sound.
    if (!begun && replacementAudio && Date.now() - startedAt < 250) {
      emergencyExit();
      return;
    }
    ended();
  };
  utterance.onerror = (e) => {
    if (mein !== job) return;
    if (e?.error === 'interrupted' || e?.error === 'canceled') {
      if (!begun && replacementAudio) emergencyExit();
      else ended();
      return;
    }
    emergencyExit();
  };
  const speak = () => {
    if (mein !== job) return;
    startedAt = Date.now();
    synth.speak(utterance);
    guard(synth, utterance, mein, () => begun, markBegun, ended, emergencyExit);
  };
  if (occupied || Date.now() - cancelledAt < 80) setTimeout(speak, 80);
  else speak();
  return true;
}

const TICK = 500;
/** Ticks without sound before „Stoppen“ is released: 5 s after speaking, 10 s as long as nothing ever started. */
const PATIENCE = 10;
const PATIENCE_BEFORE_START = 20;

/**
 * Some browsers report neither end nor error (Chrome clears the utterance away, iOS stays silent).
 * Without this check „Stoppen“ would stay on screen. `aeusserung` is retained here.
 * Only what is neither speaking nor queued counts as silent: a device voice that first loads its
 * data reports `pending`. In the background the system pauses the announcement; that does not count.
 */
function guard(
  synth: SpeechSynthesis,
  utterance: SpeechSynthesisUtterance,
  mein: number,
  isBegun: () => boolean,
  markBegun: () => void,
  ended: () => void,
  failed: () => void,
): void {
  let silent = 0;
  const tick = setInterval(() => {
    if (mein !== job || spoken === null) return clearInterval(tick);
    if (document.hidden) return;
    if (synth.speaking) markBegun();
    if (synth.speaking || synth.pending) {
      silent = 0;
      return;
    }
    if (++silent < (isBegun() ? PATIENCE : PATIENCE_BEFORE_START)) return;
    clearInterval(tick);
    if (isBegun()) ended();
    else failed();
  }, TICK);
  void utterance;
}

export function stop(): void {
  job++;
  stopAudio();
  if (canSpeak()) {
    const synth = window.speechSynthesis;
    if (synth.speaking || synth.pending || synth.paused) cancelledAt = Date.now();
    synth.cancel();
  }
  if (spoken !== null || computes) {
    spoken = null;
    computes = false;
    soundThere = false;
    report();
  }
}
