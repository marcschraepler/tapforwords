import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { LANGUAGES, appContent } from '../app';
import { EARLIER_TEXTS, fixedTexts, recordedTexts } from '../audio-texts';

const FOLDER = 'public/sprechhilfe-audio';
const NOTICE = 'Text changed? Please run `npm run voices:audio`.';
const KINDS = ['w', 'm'] as const;
const read = (): Record<string, Record<string, Record<string, string>>> => JSON.parse(readFileSync('src/data/audio.json', 'utf8'));

describe('Sprechhilfe: audio of the fixed sentences', () => {
  it('exports texts', () => {
    const target = process.env.SPEECH_AUDIO_TEXTS;
    if (target) writeFileSync(target, JSON.stringify(Object.fromEntries(LANGUAGES.map((s) => [s, recordedTexts(s)]))));
    expect(fixedTexts('de').length).toBeGreaterThan(75);
  });

  it.skipIf(process.env.SPEECH_AUDIO_TEXTS)('has a file for every fixed sentence per language and voice type', () => {
    const manifest = read();
    for (const language of LANGUAGES.filter((s) => s in manifest))
      for (const kind of KINDS) {
        const entries = manifest[language]?.[kind] ?? {};
        // Not every language has both voices (Portuguese: no free female voice); then the device speaks.
        if (Object.keys(entries).length === 0 && !existsSync(join(FOLDER, language, kind))) continue;
        expect(Object.keys(entries).sort(), `${language}/${kind}: ${NOTICE}`).toEqual([...recordedTexts(language)].sort());
        for (const name of Object.values(entries)) expect(existsSync(join(FOLDER, language, kind, `${name}.m4a`)), NOTICE).toBe(true);
        expect(readdirSync(join(FOLDER, language, kind)).sort(), `orphaned files in ${language}/${kind}`).toEqual([...new Set(Object.values(entries))].map((n) => `${n}.m4a`).sort());
      }
  });

  it('keeps the recordings of sentences people may have saved before their wording changed', () => {
    expect(recordedTexts('es')).toContain('Estoy cansado.');
    for (const language of LANGUAGES) expect(fixedTexts(language).filter((t) => EARLIER_TEXTS[language]?.includes(t)), language).toEqual([]);
  });

  it.skipIf(process.env.SPEECH_AUDIO_TEXTS || !existsSync('dist/index.html'))('knows every sentence that a built page offers', () => {
    const decrypt = (t: string) => t.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
    for (const language of LANGUAGES) {
      const known = new Set(fixedTexts(language));
      const root = join('dist', appContent(language).basis);
      const pages = readdirSync(root, { recursive: true, encoding: 'utf8' }).filter(
        (p) => p.endsWith('index.html') && (language !== 'en' || !/^(?:de|fr|it|sv|es|pt|nl|pl|tr|uk|ru|zh)\//.test(p)),
      );
      for (const page of pages)
        for (const match of readFileSync(join(root, page), 'utf8').matchAll(/ data-sentence="([^"]+)"/g))
          expect(known.has(decrypt(match[1])), `${language} ${page}: ${match[1]}`).toBe(true);
    }
  });
});
