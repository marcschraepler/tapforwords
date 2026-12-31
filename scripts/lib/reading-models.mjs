/**
 * Preview experiment “Read” (docs/reading.md): puts the text recognition models into a build that has the experiment.
 * They are not in the repository and not in `public/`, so no other build can carry them. The archives are PaddleOCR's own
 * ONNX exports (Apache-2.0), pinned by checksum in src/data/reading-models.json and kept in ~/.cache between builds.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const data = JSON.parse(readFileSync(new URL('../../src/data/reading-models.json', import.meta.url), 'utf8'));
const store = join(homedir(), '.cache', 'tfw-read-models');
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');

async function archive(model) {
  const file = join(store, `${model.archive}.tar`);
  if (!existsSync(file)) {
    const address = `${data.source}${model.name}_onnx_infer.tar`;
    const response = await fetch(address);
    if (!response.ok) throw new Error(`${address}: ${response.status}`);
    const bytes = Buffer.from(await response.arrayBuffer());
    if (sha(bytes) !== model.archive) throw new Error(`${address}: not the pinned file (sha256 ${sha(bytes)})`);
    mkdirSync(store, { recursive: true });
    writeFileSync(`${file}.part`, bytes);
    renameSync(`${file}.part`, file);
  }
  return file;
}

/** Writes `read-models/<set>/` into the built site: one detection model, and a recognition model with its characters per script. */
export async function placeReadingModels(dist) {
  const target = join(dist, 'read-models', data.set);
  mkdirSync(target, { recursive: true });
  // Not a dependency of the site: it comes with the Astro tooling, and only this build step reads YAML.
  const YAML = createRequire(import.meta.url)('yaml');
  for (const [key, model] of Object.entries(data.models)) {
    const unpacked = mkdtempSync(join(tmpdir(), 'tfw-read-'));
    try {
      execFileSync('tar', ['-xf', await archive(model), '-C', unpacked]);
      const folder = join(unpacked, `${model.name}_onnx_infer`);
      const onnx = readFileSync(join(folder, 'inference.onnx'));
      if (onnx.length !== model.bytes || sha(onnx) !== model.sha256) throw new Error(`${model.name}: not the pinned model`);
      writeFileSync(join(target, `${key}.onnx`), onnx);
      const characters = YAML.parse(readFileSync(join(folder, 'inference.yml'), 'utf8'))?.PostProcess?.character_dict;
      if (Array.isArray(characters)) writeFileSync(join(target, `${key}.txt`), characters.map(String).join('\n'));
      else if (key !== 'det') throw new Error(`${model.name}: no characters`);
    } finally {
      rmSync(unpacked, { recursive: true, force: true });
    }
  }
}

/** Everything a build needs for the experiment and no other build may contain: its route and its models. */
export const readingModels = () => ({
  name: 'tfw-reading',
  hooks: {
    'astro:config:setup': ({ injectRoute }) => injectRoute({ pattern: '/[...read]', entrypoint: './src/experiments/read.astro' }),
    'astro:build:done': ({ dir }) => placeReadingModels(fileURLToPath(dir)),
  },
});
