import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';

// Cloudflare Pages accepts at most 25 MiB per file, so the models are split into parts.
const PART = 20 * 1024 * 1024;
const TARGET = 'public/sprechhilfe-stimmen';
const data = JSON.parse(readFileSync('src/data/voices.json', 'utf8'));
const cache = join(homedir(), '.cache', 'sprechhilfe-stimmen', data.piperRevision);
const sha = (b) => createHash('sha256').update(b).digest('hex');

async function retrieve(path) {
  const file = join(cache, path);
  if (!existsSync(file)) {
    const response = await fetch(`https://huggingface.co/rhasspy/piper-voices/resolve/${data.piperRevision}/${path}`);
    if (!response.ok) throw new Error(`${path}: ${response.status}`);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(`${file}.teil`, Buffer.from(await response.arrayBuffer()));
    renameSync(`${file}.teil`, file);
  }
  return readFileSync(file);
}

for (const s of data.stimmen.filter((x) => x.ladbar && x.engine === 'piper')) {
  const folder = join(TARGET, `${s.sprache}-${s.art}`);
  const index = join(folder, 'index.json');
  if (existsSync(index) && JSON.parse(readFileSync(index, 'utf8')).revision === data.piperRevision) continue;
  rmSync(folder, { recursive: true, force: true });
  mkdirSync(folder, { recursive: true });
  const config = await retrieve(`${s.modell}.onnx.json`);
  const model = await retrieve(`${s.modell}.onnx`);
  const parts = [];
  for (let i = 0; i * PART < model.length; i++) {
    const piece = model.subarray(i * PART, (i + 1) * PART);
    writeFileSync(join(folder, `teil-${i}.bin`), piece);
    parts.push({ datei: `teil-${i}.bin`, bytes: piece.length, sha256: sha(piece) });
  }
  writeFileSync(join(folder, 'konfig.json'), config);
  const speakerId = s.sprecher ? JSON.parse(config).speaker_id_map[s.sprecher] : null;
  writeFileSync(index, JSON.stringify({ revision: data.piperRevision, speakerId, teile: parts }));
  console.log(`${s.sprache}-${s.art}: ${(model.length / 1e6).toFixed(0)} MB in ${parts.length} parts`);
}
