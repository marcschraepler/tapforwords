import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LANGUAGES } from '../bases';
import { buildBackup, readBackup } from '../backup';
import { photoUid, sentenceUid } from '../order';
import { RECORDING_MAX_MS, RECORDING_RATE, encodeWav, isRecordingUrl, sameWords } from '../recording';
import { RECORDING_TEXTS } from '../recording-texts';

const tone = (seconds: number, volume: number) => Float32Array.from({ length: seconds * RECORDING_RATE }, (_, i) => volume * Math.sin(i / 5));
const silence = (seconds: number) => new Float32Array(seconds * RECORDING_RATE);
const joined = (...parts: Float32Array[]) => Float32Array.from(parts.flatMap((p) => [...p]));
const url = (wav: ArrayBuffer) => `data:audio/wav;base64,${Buffer.from(wav).toString('base64')}`;
const voice = url(encodeWav(tone(1, 0.5))!);

describe('personal recording: sound file', () => {
  it('is not created from silence', () => {
    expect(encodeWav(silence(2))).toBeNull();
    expect(encodeWav(new Float32Array(0))).toBeNull();
  });

  it('cuts silence at both ends, keeps pauses in between and raises quiet speech', () => {
    const wav = encodeWav(joined(silence(2), tone(1, 0.1), silence(1), tone(1, 0.1), silence(2)))!;
    const seconds = (wav.byteLength - 44) / 2 / RECORDING_RATE;
    expect(seconds).toBeGreaterThan(3.3);
    expect(seconds).toBeLessThan(3.6);
    const samples = new Int16Array(wav, 44);
    expect(Math.max(...samples.slice(0, 20_000)) / 32767).toBeGreaterThan(0.75);
  });

  it('the longest recording fits into a backup', () => {
    expect(isRecordingUrl(url(encodeWav(tone(RECORDING_MAX_MS / 1000 + 1, 0.5))!))).toBe(true);
  });
});

describe('personal recording: text and recording', () => {
  it('asks whether the recording still fits only if the words changed', () => {
    expect(sameWords('Ich bin müde', 'Ich bin  müde.', 'de')).toBe(true);
    expect(sameWords('Ich bin müde.', 'Ich bin nicht müde.', 'de')).toBe(false);
    expect(sameWords('İlacım nerede?', 'ilacım nerede', 'tr')).toBe(true);
  });
});

describe('personal recording: backup', () => {
  const s = sentenceUid('Moin!');
  const f = photoUid('a');

  it('comes back unchanged', () => {
    const file = JSON.stringify(buildBackup(['Moin!'], [], {}, new Date(), undefined, {}, undefined, 'standard', 'hell', {}, { [s]: voice, [f]: voice }));
    const back = readBackup(file)!;
    expect(back.aufnahmen).toEqual({ [s]: voice, [f]: voice });
    expect(back.aufnahmenFehlen).toBeUndefined();
  });

  it('a file without recordings stays as it was, and one from before 1.7.0 loads without a message', () => {
    const file = buildBackup(['Moin!'], []);
    expect('aufnahmen' in file).toBe(false);
    expect(file.version).toBe(1);
    const back = readBackup(JSON.stringify(file))!;
    expect(back.aufnahmen).toBeUndefined();
    expect(back.aufnahmenFehlen).toBeUndefined();
  });

  it('skips foreign and damaged entries, says so and keeps the sentences', () => {
    const foreign = { [s]: voice, [f]: 'data:text/html;base64,PGI+', 'x:1': voice, 's:long': `data:audio/wav;base64,UklG${'R'.repeat(900_000)}`, 's:no': 5 };
    const back = readBackup(JSON.stringify({ ...buildBackup(['Moin!'], []), aufnahmen: foreign }))!;
    expect(back.aufnahmen).toEqual({ [s]: voice });
    expect(back.aufnahmenFehlen).toBe(true);
    expect(back.saetze).toEqual(['Moin!']);
    for (const broken of [null, 'x', []]) expect(readBackup(JSON.stringify({ ...buildBackup(['Moin!'], []), aufnahmen: broken }))!.saetze).toEqual(['Moin!']);
  });
});

describe('personal recording: texts and permissions', () => {
  it('is complete in every language', () => {
    for (const language of LANGUAGES) for (const [key, value] of Object.entries(RECORDING_TEXTS[language])) expect(value.trim(), `${language} ${key}`).not.toBe('');
    for (const language of LANGUAGES) expect(RECORDING_TEXTS[language].backupWith).toContain('{n}');
    expect(Object.keys(RECORDING_TEXTS).sort()).toEqual([...LANGUAGES].sort());
  });

  it('names the button in the intro as it is labelled', () => {
    for (const language of LANGUAGES) expect(RECORDING_TEXTS[language].intro, language).toContain(RECORDING_TEXTS[language].record);
  });

  it('only the own pages may ask for the microphone, and both apps say why', () => {
    expect(readFileSync('public/_headers', 'utf8')).toContain('camera=(), microphone=(self), geolocation=()');
    expect(readFileSync('ios/App/App/Info.plist', 'utf8')).toContain('NSMicrophoneUsageDescription');
    const strings = JSON.parse(readFileSync('ios/App/App/InfoPlist.xcstrings', 'utf8')) as { strings: Record<string, { localizations: object }> };
    expect(Object.keys(strings.strings.NSMicrophoneUsageDescription.localizations).sort()).toEqual(LANGUAGES.map((l) => (l === 'zh' ? 'zh-Hans' : l)).sort());
    const manifest = readFileSync('android/app/src/main/AndroidManifest.xml', 'utf8');
    for (const right of ['RECORD_AUDIO', 'MODIFY_AUDIO_SETTINGS']) expect(manifest).toContain(`android.permission.${right}`);
  });
});
