/**
 * Personal recordings: a familiar voice for one own tile. They stay on the device and never replace the text,
 * so the device voice can always step in.
 */
export const RECORDING_MAX_MS = 15_000;
export const RECORDING_RATE = 16_000;
const HEADER = 44;

/** Below this peak nobody spoke. */
const SILENCE = 0.01;
const EDGE_SECONDS = 0.25;

/**
 * Mono WAV, because browsers record in different formats and a backup has to play on any other phone.
 * Silence at both ends is cut off, quiet speech is raised. `null` if nothing can be heard.
 */
export function encodeWav(samples: Float32Array, rate = RECORDING_RATE): ArrayBuffer | null {
  let peak = 0;
  for (const v of samples) peak = Math.max(peak, Math.abs(v));
  if (peak < SILENCE) return null;
  const audible = Math.max(SILENCE, peak * 0.02);
  let from = 0;
  while (Math.abs(samples[from]) < audible) from++;
  let to = samples.length;
  while (Math.abs(samples[to - 1]) < audible) to--;
  const edge = Math.round(rate * EDGE_SECONDS);
  from = Math.max(0, from - edge);
  to = Math.min(samples.length, to + edge);
  const gain = Math.min(8, 0.9 / peak);
  const bytes = (to - from) * 2;
  const wav = new DataView(new ArrayBuffer(HEADER + bytes));
  const mark = (at: number, text: string) => [...text].forEach((c, i) => wav.setUint8(at + i, c.charCodeAt(0)));
  mark(0, 'RIFF');
  wav.setUint32(4, HEADER - 8 + bytes, true);
  mark(8, 'WAVEfmt ');
  wav.setUint32(16, 16, true);
  wav.setUint16(20, 1, true);
  wav.setUint16(22, 1, true);
  wav.setUint32(24, rate, true);
  wav.setUint32(28, rate * 2, true);
  wav.setUint16(32, 2, true);
  wav.setUint16(34, 16, true);
  mark(36, 'data');
  wav.setUint32(40, bytes, true);
  for (let i = from; i < to; i++) wav.setInt16(HEADER + (i - from) * 2, Math.max(-1, Math.min(1, samples[i] * gain)) * 32767, true);
  return wav.buffer as ArrayBuffer;
}

/** Longest possible recording as Base64, with some room. */
const URL_MAX_CHARS = Math.ceil(((RECORDING_MAX_MS / 1000 + 2) * RECORDING_RATE * 2 * 4) / 3);
/** „UklGR“ is „RIFF“: anything else is not a recording of this app. */
const RECORDING_URL = /^data:audio\/wav;base64,UklGR[A-Za-z0-9+/]+=*$/;
export const isRecordingUrl = (x: unknown): x is string => typeof x === 'string' && x.length <= URL_MAX_CHARS && RECORDING_URL.test(x);

/** Whether the words changed; case and punctuation do not make a recording wrong. */
export const sameWords = (a: string, b: string, language: string): boolean => {
  const words = (s: string) => s.toLocaleLowerCase(language).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  return words(a) === words(b);
};
