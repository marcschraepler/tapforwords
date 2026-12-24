import { describe, expect, it } from 'vitest';
import { LANGUAGES, appContent } from '../app';

/** Forms that make the speaking person a man. Not a grammar check: it guards the cases found in the audit (TW-10). */
const MALE: Partial<Record<(typeof LANGUAGES)[number], RegExp>> = {
  es: /(?:estoy|me siento) (?:contento|enfadado|cansado|solo|inseguro|tranquilo)|descansar tranquilo|mí mismo|estar solo|juntos|perdido/i,
  pt: /obrigado|juntos|sozinho|incomodado|perdido|(?:estou|sentindo) (?:cansado|inseguro|calmo)/i,
  pl: /(?:^|\s)(?:sam|zmęczony|pewny|otrzymałem)(?=[\s.])/i,
  fr: /me sens (?:seul|fatigué)(?=[\s.])|rester seul(?=[\s.])/i,
  // A preceding letter would make it part of another word; \b does not know Cyrillic.
  uk: /(?<!\p{L})(?:сам|самотній|втомлений|впевнений|невпевнений|голодний|радий|спокійний|сумний|злий|заблукав|загубився|отримав)(?!\p{L})/iu,
  ru: /(?<!\p{L})(?:сам|одинок|устал|уверен|не уверен|голоден|рад|спокоен|грустен|зол|заблудился|потерялся|получил)(?!\p{L})/iu,
  it: /mi sento (?:solo|stanco|insicuro|tranquillo)|restare solo/i,
};

describe('fixed phrases', () => {
  it.each(Object.keys(MALE) as (keyof typeof MALE)[])('do not turn the speaker into a man (%s)', (language) => {
    for (const p of appContent(language).library.phrases) {
      expect(p.text, p.id).not.toMatch(MALE[language]!);
      expect(p.wort, p.id).not.toMatch(MALE[language]!);
    }
  });

  it('mean the same in every language: lonely, unsure and calm are three different sentences', () => {
    const text = (language: (typeof LANGUAGES)[number], id: string) => appContent(language).library.byId.get(id)!.text;
    expect(['allein', 'unsicher', 'ruhig'].map((n) => text('fr', `vorlage-fuehle-${n}`))).toEqual(['Je me sens solitaire.', 'Je me sens mal à l’aise.', 'Je me sens calme.']);
    expect(['allein', 'unsicher', 'ruhig'].map((n) => text('it', `vorlage-fuehle-${n}`))).toEqual(['Mi sento in solitudine.', 'Mi sento a disagio.', 'Mi sento in pace.']);
  });
});
