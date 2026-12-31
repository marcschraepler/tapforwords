/**
 * Preview experiment “Read” (docs/reading.md): finds and reads the lines of a picture on the device. PaddleOCR models
 * (Apache-2.0) on the ONNX runtime the Sprechhilfe already uses, driven by esearch-ocr (Apache-2.0).
 * One worker reads one picture and is closed afterwards: that is the only way to give its memory back.
 */
import * as ort from 'onnxruntime-web/wasm';
import { analyzeLayout, initDet, initRec, setOCREnv } from 'esearch-ocr';
import { levelLine, type ReadLine } from '../reading';

export interface ReadJob {
  wasm: ArrayBuffer;
  det: ArrayBuffer;
  rec: ArrayBuffer;
  characters: string;
  pixels: ArrayBuffer;
  width: number;
  height: number;
}
export type ReadAnswer = { lines: ReadLine[] } | { error: string };

/** Below this the engine itself drops a line: more often a stain or a picture than text. */
const LEGIBLE = 0.5;

async function read(job: ReadJob): Promise<ReadLine[]> {
  // Multiple threads would require cross-origin isolation for the whole page.
  ort.env.wasm.numThreads = 1;
  // Handed over by the page, which keeps it for use without internet.
  ort.env.wasm.wasmBinary = job.wasm;
  setOCREnv({ dev: false, log: false });
  // The models carry unused entries; the runtime would write a warning for each into the console.
  ort.env.logLevel = 'error';
  const ortOption = { executionProviders: ['wasm'], logSeverityLevel: 3 as const };
  const { det } = await initDet({ input: job.det, ort, ortOption });
  // `space` would add spaces of its own with these models.
  const { rawRec } = await initRec({ input: job.rec, decodeDic: job.characters, ort, ortOption, optimize: { space: false } });
  const found = await rawRec(await det(new ImageData(new Uint8ClampedArray(job.pixels), job.width, job.height)), { topK: 1, threshold: 1e-5 });
  const lines = found
    .map(({ text, box, style }) => {
      const signs = text.map((candidates) => candidates[0]).filter(Boolean);
      return { text: signs.map((sign) => sign.t).join('').trim(), mean: signs.reduce((sum, sign) => sum + sign.mean, 0) / Math.max(1, signs.length), box, style };
    })
    .filter((line) => line.text && line.mean >= LEGIBLE);
  if (lines.length === 0) return [];
  const degrees = analyzeLayout(lines).angle.reading.inline;
  return lines.map((line) => levelLine(line.text, line.box, degrees, line.mean * 100));
}

self.onmessage = ({ data }: MessageEvent<ReadJob>) => {
  read(data).then(
    (lines) => self.postMessage({ lines } satisfies ReadAnswer),
    (error: unknown) => self.postMessage({ error: String((error as Error | null)?.message ?? error) } satisfies ReadAnswer),
  );
};
