/**
 * Generates own sentences on the device: eSpeak NG (GPL-3.0) transcribes them into phonemes, the loaded
 * Piper model turns them into audio. Own worker so the page stays usable.
 */
import * as ort from 'onnxruntime-web/wasm';
import placeWasm from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url';
import ESpeakNg from 'espeak-ng';
import espeakWasm from 'espeak-ng/dist/espeak-ng.wasm?url';
import { soundsToNumbers, split } from '../phonemes';

interface Config {
  audio: { sample_rate: number };
  espeak: { voice: string };
  inference: { noise_scale: number; length_scale: number; noise_w: number };
  phoneme_id_map: Record<string, number[]>;
}

export type Job = { nr: number; folder: string; text: string };

// Multiple threads would require cross-origin isolation for the whole page.
ort.env.wasm.numThreads = 1;
ort.env.wasm.wasmPaths = { wasm: placeWasm };

let loaded: { folder: string; session: ort.InferenceSession; config: Config; speakerId: number | null } | null = null;

async function off(path: string): Promise<Response> {
  const match = await caches.match(path);
  if (!match) throw new Error(`missing: ${path}`);
  return match;
}

async function load(folder: string) {
  if (loaded?.folder === folder) return loaded;
  const index = (await (await off(`${folder}index.json`)).json()) as { speakerId: number | null; teile: { datei: string; bytes: number }[] };
  const config = (await (await off(`${folder}konfig.json`)).json()) as Config;
  const model = new Uint8Array(index.teile.reduce((n, t) => n + t.bytes, 0));
  let place = 0;
  for (const part of index.teile) {
    model.set(new Uint8Array(await (await off(`${folder}${part.datei}`)).arrayBuffer()), place);
    place += part.bytes;
  }
  loaded = { folder, session: await ort.InferenceSession.create(model), config, speakerId: index.speakerId };
  return loaded;
}

async function sounds(text: string, voice: string): Promise<string> {
  const pieces: string[] = [];
  for (const { piece, sign } of split(text)) {
    const e = await ESpeakNg({ locateFile: () => espeakWasm, arguments: ['--phonout', 'aus', '--sep=', '-q', '--ipa=3', '-v', voice, piece] });
    pieces.push(e.FS.readFile('aus', { encoding: 'utf8' }).replace(/‍/g, '').trim().replace(/\n/g, ' ') + sign);
  }
  return pieces.join(' ');
}

async function speak({ folder, text }: Job) {
  const { session, config, speakerId } = await load(folder);
  if (!text) return { pcm: new Float32Array(), rate: config.audio.sample_rate };
  const numbers = soundsToNumbers(await sounds(text, config.espeak.voice), config.phoneme_id_map);
  const i = config.inference;
  const inputs: Record<string, ort.Tensor> = {
    input: new ort.Tensor('int64', BigInt64Array.from(numbers, BigInt), [1, numbers.length]),
    input_lengths: new ort.Tensor('int64', BigInt64Array.from([BigInt(numbers.length)]), [1]),
    scales: new ort.Tensor('float32', Float32Array.from([i.noise_scale, i.length_scale, i.noise_w]), [3]),
  };
  if (speakerId !== null) inputs.sid = new ort.Tensor('int64', BigInt64Array.from([BigInt(speakerId)]), [1]);
  const result = await session.run(inputs);
  return { pcm: result.output.data as Float32Array, rate: config.audio.sample_rate };
}

self.onmessage = async (e: MessageEvent<Job>) => {
  const { nr } = e.data;
  try {
    const { pcm, rate } = await speak(e.data);
    const copy = pcm.slice();
    self.postMessage({ nr, pcm: copy, rate }, { transfer: [copy.buffer] });
  } catch (error) {
    self.postMessage({ nr, fehler: String(error) });
  }
};
