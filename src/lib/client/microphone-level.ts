/** Highest reading of a source that delivers nothing: at most the last bit of 16. Every real microphone has more noise than that. */
const NOTHING = 0.00005;
const EVERY_MS = 100;
/** Fewer readings than this prove nothing. */
const ENOUGH = 5;

/**
 * Tells a microphone that delivers no sound at all (switched off, or the virtual one of a video app) from speech that was not
 * understood. Only the highest level is kept, no sound. Call it when listening has begun: the microphone is allowed by then.
 */
export function microphoneLevel(target: Window & typeof globalThis = window): { silent(): boolean; close(): void } {
  let readings = 0;
  let highest = 0;
  let closed = false;
  let release = () => undefined as void;
  const open = async () => {
    // Unfiltered: noise suppression turns a quiet room into perfect silence.
    const stream = await target.navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    if (closed) return stream.getTracks().forEach((t) => t.stop());
    const context = new target.AudioContext();
    const analyser = context.createAnalyser();
    context.createMediaStreamSource(stream).connect(analyser);
    const samples = new Float32Array(analyser.fftSize);
    const timer = setInterval(() => {
      if (context.state !== 'running') return;
      analyser.getFloatTimeDomainData(samples);
      readings++;
      for (const s of samples) highest = Math.max(highest, Math.abs(s));
    }, EVERY_MS);
    release = () => {
      clearInterval(timer);
      stream.getTracks().forEach((t) => t.stop());
      void context.close().catch(() => undefined);
    };
  };
  // Without a measurement dictation works as before.
  open().catch(() => undefined);
  return {
    silent: () => readings >= ENOUGH && highest < NOTHING,
    close() {
      closed = true;
      release();
      release = () => undefined;
    },
  };
}
