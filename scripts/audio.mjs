/** `npm run voices:audio`: exports the fixed sentences and has the missing recordings spoken. See docs/speech-audio.md. */
import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Pinned: another version can pronounce the same sentence differently.
const PACKAGES = ['piper-tts==1.9.2', 'kokoro-onnx==0.6.1', 'soundfile==0.14.0', 'imageio-ffmpeg==0.8.2'];

const texts = join(mkdtempSync(join(tmpdir(), 'app-audio-')), 'texts.json');
execFileSync('npx', ['vitest', 'run', 'src/lib/__tests__/audio.test.ts', '-t', 'exports texts'], { stdio: 'inherit', env: { ...process.env, SPEECH_AUDIO_TEXTS: texts } });
execFileSync('uv', ['run', '--no-project', '--python', '3.12', ...PACKAGES.flatMap((p) => ['--with', p]), 'python', 'scripts/speech-audio.py', texts, ...process.argv.slice(2)], { stdio: 'inherit' });
