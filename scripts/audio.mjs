import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const texts = join(mkdtempSync(join(tmpdir(), 'app-audio-')), 'texte.json');
execFileSync('npx', ['vitest', 'run', 'src/lib/__tests__/audio.test.ts', '-t', 'exports texts'], { stdio: 'inherit', env: { ...process.env, SPEECH_AUDIO_TEXTS: texts } });
execFileSync('uv', ['run', '--no-project', '--python', '3.12', '--with', 'piper-tts>=1.5', '--with', 'kokoro-onnx', '--with', 'soundfile', 'python', 'scripts/sprechhilfe-audio.py', texts], { stdio: 'inherit' });
