import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';

// Cloudflare Pages nimmt höchstens 25 MiB je Datei, deshalb liegen die Modelle in Teilen.
const TEIL = 20 * 1024 * 1024;
const ZIEL = 'public/sprechhilfe-stimmen';
const daten = JSON.parse(readFileSync('src/data/sprechhilfe-stimmen.json', 'utf8'));
const cache = join(homedir(), '.cache', 'sprechhilfe-stimmen', daten.piperRevision);
const sha = (b) => createHash('sha256').update(b).digest('hex');

async function hole(pfad) {
  const datei = join(cache, pfad);
  if (!existsSync(datei)) {
    const antwort = await fetch(`https://huggingface.co/rhasspy/piper-voices/resolve/${daten.piperRevision}/${pfad}`);
    if (!antwort.ok) throw new Error(`${pfad}: ${antwort.status}`);
    mkdirSync(dirname(datei), { recursive: true });
    writeFileSync(`${datei}.teil`, Buffer.from(await antwort.arrayBuffer()));
    renameSync(`${datei}.teil`, datei);
  }
  return readFileSync(datei);
}

for (const s of daten.stimmen.filter((x) => x.ladbar && x.engine === 'piper')) {
  const ordner = join(ZIEL, `${s.sprache}-${s.art}`);
  const index = join(ordner, 'index.json');
  if (existsSync(index) && JSON.parse(readFileSync(index, 'utf8')).revision === daten.piperRevision) continue;
  rmSync(ordner, { recursive: true, force: true });
  mkdirSync(ordner, { recursive: true });
  const konfig = await hole(`${s.modell}.onnx.json`);
  const modell = await hole(`${s.modell}.onnx`);
  const teile = [];
  for (let i = 0; i * TEIL < modell.length; i++) {
    const stueck = modell.subarray(i * TEIL, (i + 1) * TEIL);
    writeFileSync(join(ordner, `teil-${i}.bin`), stueck);
    teile.push({ datei: `teil-${i}.bin`, bytes: stueck.length, sha256: sha(stueck) });
  }
  writeFileSync(join(ordner, 'konfig.json'), konfig);
  const sprecherId = s.sprecher ? JSON.parse(konfig).speaker_id_map[s.sprecher] : null;
  writeFileSync(index, JSON.stringify({ revision: daten.piperRevision, sprecherId, teile }));
  console.log(`${s.sprache}-${s.art}: ${(modell.length / 1e6).toFixed(0)} MB in ${teile.length} Teilen`);
}
