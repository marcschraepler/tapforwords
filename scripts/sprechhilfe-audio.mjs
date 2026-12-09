import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const texte = join(mkdtempSync(join(tmpdir(), 'sh-audio-')), 'texte.json');
execFileSync('npx', ['vitest', 'run', 'src/lib/__tests__/sprechhilfe-audio.test.ts', '-t', 'Texte ausgeben'], { stdio: 'inherit', env: { ...process.env, SPRECHAUDIO_TEXTE: texte } });
execFileSync('uv', ['run', '--no-project', '--python', '3.12', '--with', 'piper-tts>=1.5', '--with', 'kokoro-onnx', '--with', 'soundfile', 'python', 'scripts/sprechhilfe-audio.py', texte], { stdio: 'inherit' });
