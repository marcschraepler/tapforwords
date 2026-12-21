/**
 * Generates own sentences on the device: eSpeak NG (GPL-3.0) transcribes them into phonemes, the loaded
 * Piper model turns them into audio. Own worker so the page stays usable.
 */
import * as ort from 'onnxruntime-web/wasm';
import ortWasm from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url';
import ESpeakNg from 'espeak-ng';
import espeakWasm from 'espeak-ng/dist/espeak-ng.wasm?url';
import { lauteZuNummern, zerlege } from '../sprechhilfe-phoneme';

interface Konfig {
  audio: { sample_rate: number };
  espeak: { voice: string };
  inference: { noise_scale: number; length_scale: number; noise_w: number };
  phoneme_id_map: Record<string, number[]>;
}

export type Auftrag = { nr: number; ordner: string; text: string };

// Multiple threads would require cross-origin isolation for the whole page.
ort.env.wasm.numThreads = 1;
ort.env.wasm.wasmPaths = { wasm: ortWasm };

let geladen: { ordner: string; sitzung: ort.InferenceSession; konfig: Konfig; sprecherId: number | null } | null = null;

async function aus(pfad: string): Promise<Response> {
  const treffer = await caches.match(pfad);
  if (!treffer) throw new Error(`missing: ${pfad}`);
  return treffer;
}

async function lade(ordner: string) {
  if (geladen?.ordner === ordner) return geladen;
  const index = (await (await aus(`${ordner}index.json`)).json()) as { sprecherId: number | null; teile: { datei: string; bytes: number }[] };
  const konfig = (await (await aus(`${ordner}konfig.json`)).json()) as Konfig;
  const modell = new Uint8Array(index.teile.reduce((n, t) => n + t.bytes, 0));
  let stelle = 0;
  for (const teil of index.teile) {
    modell.set(new Uint8Array(await (await aus(`${ordner}${teil.datei}`)).arrayBuffer()), stelle);
    stelle += teil.bytes;
  }
  geladen = { ordner, sitzung: await ort.InferenceSession.create(modell), konfig, sprecherId: index.sprecherId };
  return geladen;
}

async function laute(text: string, stimme: string): Promise<string> {
  const stuecke: string[] = [];
  for (const { stueck, zeichen } of zerlege(text)) {
    const e = await ESpeakNg({ locateFile: () => espeakWasm, arguments: ['--phonout', 'aus', '--sep=', '-q', '--ipa=3', '-v', stimme, stueck] });
    stuecke.push(e.FS.readFile('aus', { encoding: 'utf8' }).replace(/‍/g, '').trim().replace(/\n/g, ' ') + zeichen);
  }
  return stuecke.join(' ');
}

async function sprich({ ordner, text }: Auftrag) {
  const { sitzung, konfig, sprecherId } = await lade(ordner);
  if (!text) return { pcm: new Float32Array(), rate: konfig.audio.sample_rate };
  const nummern = lauteZuNummern(await laute(text, konfig.espeak.voice), konfig.phoneme_id_map);
  const i = konfig.inference;
  const eingaben: Record<string, ort.Tensor> = {
    input: new ort.Tensor('int64', BigInt64Array.from(nummern, BigInt), [1, nummern.length]),
    input_lengths: new ort.Tensor('int64', BigInt64Array.from([BigInt(nummern.length)]), [1]),
    scales: new ort.Tensor('float32', Float32Array.from([i.noise_scale, i.length_scale, i.noise_w]), [3]),
  };
  if (sprecherId !== null) eingaben.sid = new ort.Tensor('int64', BigInt64Array.from([BigInt(sprecherId)]), [1]);
  const ergebnis = await sitzung.run(eingaben);
  return { pcm: ergebnis.output.data as Float32Array, rate: konfig.audio.sample_rate };
}

self.onmessage = async (e: MessageEvent<Auftrag>) => {
  const { nr } = e.data;
  try {
    const { pcm, rate } = await sprich(e.data);
    const kopie = pcm.slice();
    self.postMessage({ nr, pcm: kopie, rate }, { transfer: [kopie.buffer] });
  } catch (fehler) {
    self.postMessage({ nr, fehler: String(fehler) });
  }
};
