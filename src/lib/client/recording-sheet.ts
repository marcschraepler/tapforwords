import { sameWords } from '../recording';
import type { RecordingTexts } from '../recording-texts';
import { announce } from './announcement';
import { haptics } from './haptics';
import { pageTexts } from './texts';
import { canRecord, startRecording, type Running } from './recorder';
import { SPEAK_EVENT, showPlayback, soundRunning, speakRecording, speaksCurrent, stop as silence, stopMeant } from './speak';

const LOCK_MS = 800;
const TICK_MS = 100;

/**
 * The recording in the tile sheet. Like text and image it is part of the draft: only “Speichern” keeps it, and
 * “Abbrechen” brings the previous one back.
 */
export function recordingSheet(box: HTMLElement, signal: AbortSignal, onChange: () => void) {
  const el = <T extends HTMLElement = HTMLElement>(s: string) => box.querySelector<T>(s)!;
  const t = JSON.parse(el('[data-app-recording]').dataset.appRecordingTexts ?? '{}') as RecordingTexts;
  const row = el('[data-app-recording-open]');
  const hint = el('[data-app-recording-hint]');
  const status = el('[data-app-recording-status]');
  const recordButton = el('[data-app-record]');
  const listen = el('[data-app-recording-listen]');
  const remove = el('[data-app-recording-remove]');
  const use = el('[data-app-recording-use]');
  const sentenceLine = el('[data-app-recording-words]');
  const live = el('[data-app-recording-live]');
  const time = el('[data-app-recording-time]');
  const levelBox = el('[data-app-recording-level]');

  let before: Blob | null = null;
  let current: Blob | null = null;
  /** The words the recording was made for. */
  let words = '';
  let text = '';
  let url = '';
  let running: Running | null = null;
  /** Resolves to whether there is a new recording. */
  let busy: Promise<boolean> | null = null;
  /** Why the last attempt gave no recording; also shown in the sheet, because “Zurück” may have ended it. */
  let problem = '';
  /** The tile was saved but its recording was not: the next “Speichern” has to try again. */
  let unsaved = false;
  /** A tap that arrives while the permission question is open or for an earlier sheet does not count any more. */
  let attempt = 0;
  let startedAt = 0;
  /** Recorded in this sheet and not yet confirmed. */
  let fresh = false;
  let ticker: ReturnType<typeof setInterval> | undefined;

  const tick = () => {
    const seconds = Math.floor((Date.now() - startedAt) / 1000);
    time.textContent = `0:${String(seconds).padStart(2, '0')}`;
    const level = running?.level() ?? null;
    levelBox.hidden = level === null;
    // The root makes quiet speech visible as well.
    levelBox.style.setProperty('--app-level', String(Math.min(1, Math.sqrt(level ?? 0) * 1.2)));
  };
  const stopTicker = () => {
    clearInterval(ticker);
    ticker = undefined;
  };

  const drawHint = () => {
    hint.textContent = problem || t.textChanged;
    hint.hidden = !problem && (!current || !words || sameWords(text, words, pageTexts().language));
  };
  const draw = () => {
    const records = running !== null;
    recordButton.dataset.running = String(records);
    recordButton.setAttribute('aria-disabled', String(busy !== null && !records));
    el('[data-app-record-text]').textContent = records ? recordButton.dataset.stopText! : current ? t.again : t.record;
    recordButton.hidden = !canRecord();
    const there = current !== null && busy === null;
    listen.hidden = remove.hidden = use.hidden = !there;
    // One main button per step: first record, then use.
    recordButton.classList.toggle('app-button-main', !there);
    recordButton.classList.toggle('app-button', there);
    status.textContent = problem || (records ? t.running : current ? (fresh ? t.check : t.ready) : t.intro);
    el('[data-app-recording-line]').dataset.there = String(there && !problem);
    sentenceLine.textContent = text;
    sentenceLine.hidden = !text;
    live.hidden = !records;
    if (!records) stopTicker();
    status.classList.toggle('app-recording-running', records);
    el('[data-app-recording-label]').textContent = current ? t.added : t.add;
    el('[data-app-recording-below]').hidden = !current;
    row.dataset.there = String(current !== null);
    drawHint();
    showPlayback(listen);
  };
  document.addEventListener(SPEAK_EVENT, () => showPlayback(listen), { signal });

  const setCurrent = (audio: Blob | null) => {
    if (url) URL.revokeObjectURL(url);
    current = audio;
    url = audio ? URL.createObjectURL(audio) : '';
  };

  const record = async (): Promise<boolean> => {
    const mine = ++attempt;
    silence();
    problem = '';
    try {
      const started = await startRecording();
      if (mine !== attempt) {
        started.stop();
        void started.done.catch(() => undefined);
        return false;
      }
      running = started;
      startedAt = Date.now();
      tick();
      ticker = setInterval(tick, TICK_MS);
      draw();
      announce(t.running);
      haptics('mittel');
      const audio = await started.done;
      if (mine !== attempt) return false;
      // Silence never replaces a good recording.
      if (audio) {
        setCurrent(audio);
        fresh = true;
        words = text;
      } else problem = t.silent;
    } catch (e) {
      if (mine !== attempt) return false;
      const name = (e as { name?: string } | null)?.name;
      problem = name === 'NotAllowedError' || name === 'SecurityError' ? t.denied : name === 'NotFoundError' ? t.noMicrophone : t.failed;
    }
    running = null;
    busy = null;
    draw();
    announce(problem || t.check);
    haptics(problem ? 'warnung' : 'erfolg');
    onChange();
    return !problem;
  };

  recordButton.addEventListener(
    'click',
    () => {
      // The second tap of a trembling hand must not end what the first one started.
      if (running) return Date.now() - startedAt > LOCK_MS ? running.stop() : undefined;
      if (busy) return;
      busy = record();
      draw();
    },
    { signal },
  );
  listen.addEventListener(
    'click',
    (e) => {
      if (soundRunning()) {
        if (stopMeant(e)) silence();
      } else if (!speaksCurrent() && current) speakRecording(text, url);
    },
    { signal },
  );
  remove.addEventListener(
    'click',
    () => {
      silence();
      setCurrent(null);
      problem = '';
      draw();
      onChange();
      (recordButton.hidden ? status : recordButton).focus();
    },
    { signal },
  );
  // Never record while nobody can see that the microphone is open.
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && running?.stop(), { signal });
  window.addEventListener('pagehide', () => running?.stop(), { signal });

  const cancel = () => {
    attempt++;
    running?.stop();
    stopTicker();
    running = null;
    busy = null;
  };
  signal.addEventListener('abort', () => {
    cancel();
    setCurrent(null);
  });

  return {
    /** `possible`: only own tiles carry a recording. */
    open(stored: Blob | null, sentence: string, possible: boolean) {
      cancel();
      problem = '';
      unsaved = false;
      fresh = false;
      before = stored;
      setCurrent(stored);
      words = text = sentence;
      row.hidden = !possible || (!canRecord() && !stored);
      draw();
    },
    textIs(sentence: string) {
      text = sentence;
      sentenceLine.textContent = text;
      sentenceLine.hidden = !text;
      drawHint();
    },
    /** Leaving the view ends a running recording like “Fertig”; one still waiting for permission is dropped. */
    leave() {
      if (running) running.stop();
      else if (busy) {
        cancel();
        draw();
      }
    },
    cancel,
    /** The recording that is still being finished, if any. */
    busy: () => busy,
    problem: () => problem,
    changed: () => unsaved || current !== before || busy !== null,
    current: () => current,
    url: () => (current ? url : undefined),
    kept() {
      before = current;
      unsaved = false;
    },
    notKept: () => void (unsaved = true),
    title: () => (current ? t.change : t.add),
    notStored: t.notStored,
    tileOnly: t.tileOnly,
    row,
    first: () => (current ? listen : recordButton),
  };
}
