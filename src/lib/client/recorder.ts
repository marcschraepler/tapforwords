import { takeMicrophone } from './audio-session';
import { RECORDING_MAX_MS, RECORDING_RATE, encodeWav } from '../recording';

export interface Running {
  /** The finished recording, `null` if nothing could be heard; rejects if recording failed. */
  done: Promise<Blob | null>;
  stop: () => void;
  /** Loudest moment since a few milliseconds ago, 0 to 1; `null` if it cannot be measured. */
  level: () => number | null;
}

export const canRecord = (): boolean =>
  typeof MediaRecorder !== 'undefined' && typeof OfflineAudioContext !== 'undefined' && typeof indexedDB !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia);

async function toWav(raw: Blob): Promise<Blob | null> {
  const sound = await new OfflineAudioContext(1, 1, RECORDING_RATE).decodeAudioData(await raw.arrayBuffer());
  const mix = new Float32Array(sound.length);
  for (let c = 0; c < sound.numberOfChannels; c++) {
    const channel = sound.getChannelData(c);
    for (let i = 0; i < mix.length; i++) mix[i] += channel[i] / sound.numberOfChannels;
  }
  // The timer that ends a recording can fire late on a busy phone; a longer file would not be accepted from a backup.
  const wav = encodeWav(mix.subarray(0, (RECORDING_MAX_MS / 1000 + 1) * RECORDING_RATE));
  return wav && new Blob([wav], { type: 'audio/wav' });
}

/** After a phone call iOS sometimes never reports the end. */
const PATIENCE = 4000;

/** Only for the display: whatever goes wrong here must never cost the recording. */
function meter(stream: MediaStream): { level: () => number | null; close: () => void } {
  try {
    const context = new AudioContext();
    const analyser = context.createAnalyser();
    context.createMediaStreamSource(stream).connect(analyser);
    const samples = new Uint8Array(analyser.fftSize);
    void context.resume().catch(() => undefined);
    return {
      level: () => {
        if (context.state !== 'running') return null;
        analyser.getByteTimeDomainData(samples);
        return samples.reduce((peak, v) => Math.max(peak, Math.abs(v - 128) / 128), 0);
      },
      close: () => void context.close().catch(() => undefined),
    };
  } catch {
    return { level: () => null, close: () => undefined };
  }
}

/** Opens the microphone; only ever called directly from a tap. The microphone is released as soon as recording ends. */
export async function startRecording(): Promise<Running> {
  let stopNow = () => undefined as void;
  const giveBack = await takeMicrophone(() => stopNow());
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, noiseSuppression: true, autoGainControl: true } }).catch((e: unknown) => {
    giveBack();
    throw e;
  });
  let closeMeter = () => undefined as void;
  const release = () => {
    giveBack();
    closeMeter();
    stream.getTracks().forEach((track) => track.stop());
  };
  try {
    const recorder = new MediaRecorder(stream);
    const parts: Blob[] = [];
    let giveUp: (reason: Error) => void = () => undefined;
    const raw = new Promise<Blob>((ok, error) => {
      giveUp = error;
      recorder.ondataavailable = (e) => parts.push(e.data);
      recorder.onerror = () => error(new Error('recorder'));
      recorder.onstop = () => ok(new Blob(parts, { type: recorder.mimeType }));
    });
    const stop = () => {
      clearTimeout(limit);
      if (recorder.state !== 'inactive') recorder.stop();
      setTimeout(() => giveUp(new Error('no end')), PATIENCE);
    };
    stopNow = stop;
    // A call or another app can take the microphone away: what was recorded up to then counts.
    stream.getTracks().forEach((track) => track.addEventListener('ended', stop));
    recorder.start();
    const limit = setTimeout(stop, RECORDING_MAX_MS);
    const done = raw
      .finally(() => {
        clearTimeout(limit);
        release();
      })
      .then(toWav);
    const { level, close } = meter(stream);
    closeMeter = close;
    return { stop, done, level };
  } catch (e) {
    release();
    throw e;
  }
}
