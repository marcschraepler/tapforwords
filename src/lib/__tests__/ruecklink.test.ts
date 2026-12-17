import { describe, expect, it } from 'vitest';
import { rueckZiel } from '../../../native/web/ruecklink';
import { schriftfaktor } from '../../../native/web/schriftgroesse';

describe('Rücklink in die App', () => {
  it.each(['', 'de/', 'fr/', 'it/', 'sv/', 'es/', 'pt/', 'nl/', 'pl/'])('führt /app/%swrite/ zur Schreibseite', (sprache) => {
    expect(rueckZiel(`https://tapforwords.app/app/${sprache}write/#wort=Apfel`)).toBe(`/${sprache}write/#wort=Apfel`);
  });

  it.each([
    'https://example.com/app/de/write/#wort=Apfel',
    'http://tapforwords.app/app/de/write/#wort=Apfel',
    'https://tapforwords.app/app/de/help/#wort=Apfel',
    'https://tapforwords.app/de/write/#wort=Apfel',
    'https://tapforwords.app/app/de/write/',
    `https://tapforwords.app/app/de/write/#wort=${'a'.repeat(400)}`,
    'javascript:alert(1)',
    'kein Link',
  ])('lehnt %s ab', (adresse) => expect(rueckZiel(adresse)).toBeNull());
});

describe('Textgröße des iPhones', () => {
  it.each([
    [17, 100],
    [25.5, 150],
    [53, 200],
    [14, 100],
    [NaN, 100],
  ])('%s px ergibt %s %%', (px, faktor) => expect(schriftfaktor(px!)).toBe(faktor));
});
