import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CUSTOM_MAX_LENGTH, LANGUAGES, appContent, imageChoice, phraseOfSymbol } from '../app';

const idOf = (language: (typeof LANGUAGES)[number], name: string) => phraseOfSymbol(appContent(language).library.phrases, name)?.id;

describe('symbol choice', () => {
  it('assigns a sentence by ID, the same one in every language', () => {
    for (const { name } of imageChoice('de')) for (const language of LANGUAGES) expect(idOf(language, name), `${name} ${language}`).toBe(idOf('de', name));
    expect(idOf('de', 'muede')).toBe('muede');
    expect(idOf('de', 'zuhause')).toBe('nach-hause');
    expect(idOf('de', 'person')).toBe('thema-person');
  });

  it('leaves symbols open that stand for two equal sentences or none', () => {
    expect(imageChoice('de').filter((b) => !b.text).map((b) => b.name)).toEqual(['danke', 'rezept', 'station', 'amt', 'einkauf']);
  });

  it.each(LANGUAGES)('labels every symbol, with a sentence that fits the field and has a recording (%s)', (language) => {
    const recordings = (JSON.parse(readFileSync('src/data/audio.json', 'utf8')) as Record<string, Record<'w' | 'm', Record<string, string>> | undefined>)[language];
    // Turkish and Chinese have no recordings yet (docs/speech-audio.md): the voice of the device speaks.
    expect(recordings === undefined).toBe(language === 'tr' || language === 'zh');
    const recorded = new Set(Object.keys({ ...recordings?.w, ...recordings?.m }));
    const labels = imageChoice(language).map((b) => b.wort);
    expect(new Set(labels).size, labels.join(', ')).toBe(labels.length);
    for (const b of imageChoice(language)) {
      expect(b.wort.trim(), b.name).not.toBe('');
      if (b.text) {
        expect(b.text.length, b.name).toBeLessThanOrEqual(CUSTOM_MAX_LENGTH);
        if (recordings) expect(recorded.has(b.text), b.text).toBe(true);
      }
    }
  });
});
