import { describe, expect, it } from 'vitest';
import { appContent, LANGUAGES } from '../app';
import { DRAW_TEXTS } from '../draw-texts';
import { WORD_PROVIDER, WORD_SEARCH_INTERN, type WordProvider } from '../word-provider';
import { WORD_MAX_LENGTH } from '../limits';
import { createWordHandover, createPrompt, fillProvider, readWordList, readWordReturnLink, normalizeDescription, checkWord, returnLinkBase, chooseTemplate, WORD_DESCRIPTION_MAX } from '../find-word';
import { WORD_SERVERPROMPT } from '../word-prompt';
import { filtere, WEBSITE_ID } from '../umami-track';
import { helpTexts } from '../help-texts';
import { WORD_PAGES } from '../word-pages';
import { backgroundTexts, aboutSiteTexts } from '../about';

const template = appContent('de').writePage.wortFinden.prompt;
const question = (raw: string, v = template) => {
  const u = createWordHandover(v, raw);
  return u && { ...u, q: new URL(u.url).searchParams.get('q') };
};

describe('Find a word: description', () => {
  it('rejects empty input and whitespace only', () => {
    expect(createWordHandover(template, '')).toBeNull();
    expect(createWordHandover(template, '  \n\t ')).toBeNull();
  });

  it('trims the edges and limits the length', () => {
    expect(normalizeDescription('  Föhn  ')).toBe('Föhn');
    expect(normalizeDescription('a'.repeat(500))).toHaveLength(WORD_DESCRIPTION_MAX);
    expect(normalizeDescription('a\r\nb')).toBe('a\nb');
  });
});

describe('Find a word: prompt and address', () => {
  const cases = ['Damit macht man Haare trocken.', 'Föhn', 'Küche Brot heiß braun', 'Regen draußen trocken', 'Café é à ñ', 'Er sagte „hallo“ und "ja"', 'zeile eins\nzeile zwei', 'a&b?c#d=e%20f 100% +', 'unvollständig und'];

  it.each(cases)('passes "%s" unchanged in the q parameter', (raw) => {
    const u = question(raw)!;
    expect(u.q).toBe(u.prompt);
    expect(u.prompt).toContain(raw.replace(/\r\n?/g, '\n').trim());
    expect(u.url).not.toMatch(/%250A/i);
  });

  it('keeps the fixed target with exactly one parameter', () => {
    const u = new URL(question('x&q=zwei&model=gpt#frag')!.url);
    expect(u.origin).toBe('https://chatgpt.com');
    expect(u.pathname).toBe('/');
    expect([...u.searchParams.keys()]).toEqual(['q']);
    expect(u.hash).toBe('');
    expect(u.searchParams.get('q')).toContain('x&q=zwei&model=gpt#frag');
  });

  it('does not substitute placeholders in the input again and treats $ patterns literally', () => {
    const q = question('{beschreibung} $& $1')!.prompt;
    expect(q).toContain('„{beschreibung} $& $1“');
  });

  it('respects the maximum length in the prompt', () => {
    const u = question('§'.repeat(300))!;
    expect(u.q!.match(/§/g)).toHaveLength(WORD_DESCRIPTION_MAX);
  });

  it('contains no information about the user', () => {
    for (const s of LANGUAGES) {
      const p = appContent(s).writePage.wortFinden.prompt;
      expect(p, s).not.toMatch(/aphas|schlaganfall|stroke|AVC|ictus|beroerte|udar|AVC|slaganfall|Tap for Words/i);
    }
  });

  it.each(LANGUAGES)('returns a complete prompt without open placeholders in %s', (s) => {
    const t = appContent(s).writePage.wortFinden;
    const q = question('Test', t.prompt)!.q!;
    expect(q).toContain('Test');
    expect(q).not.toMatch(/\{[a-z]+\}/);
    expect(t.prompt.split('{beschreibung}')).toHaveLength(2);
    expect(t.prompt).not.toMatch(/\{anbieter\}|\{betreiber\}/);
  });

  it('starts every prompt in the interface language', () => {
    const start: Record<string, string> = { de: 'Ich suche ein Wort auf Deutsch.', en: 'I am looking for a word in English.', fr: 'Je cherche un mot en français.', es: 'Busco una palabra en español.', it: 'Cerco una parola in italiano.', nl: 'Ik zoek een woord in het Nederlands.', pl: 'Szukam słowa po polsku.', pt: 'Procuro uma palavra em português.', sv: 'Jag söker ett ord på svenska.', tr: 'Türkçe bir kelime arıyorum.', uk: 'Я шукаю слово українською мовою.', ru: 'Я ищу слово на русском языке.', zh: '我在找一个中文词。' };
    for (const s of LANGUAGES) expect(appContent(s).writePage.wortFinden.prompt.startsWith(start[s]), s).toBe(true);
  });

  it('uses exactly the given template for German', () => {
    expect(question('Damit macht man Haare trocken.')!.q).toBe(
      'Ich suche ein Wort auf Deutsch.\n\nMeine Beschreibung:\n„Damit macht man Haare trocken.“\n\nWelches Wort könnte ich meinen?\n\nNenne höchstens drei passende Wörter.\nDas wahrscheinlichste Wort zuerst.\nVerwende einfache, gebräuchliche Wörter.\nSchreibe jedes Wort in eine eigene Zeile.\nNenne nur die Wörter.\nKeine Einleitung, keine Erklärungen, keine Nummerierung und keine Rückfragen.',
    );
  });
});

describe('Find a word: provider', () => {
  const other: WordProvider = {
    active: true,
    ruecklinks: false,
    name: 'Beispiel-KI',
    betreiber: 'Beispiel AG',
    privacy: 'https://example.org/datenschutz',
    urlErstellen: (p) => `https://ki.example.org/suche?text=${encodeURIComponent(p)}`,
  };

  it('inserts provider and operator name into all texts', () => {
    for (const s of LANGUAGES) {
      const f = appContent(s);
      const w = f.writePage.wortFinden;
      const h = f.helpPage.wortFinden;
      expect(fillProvider(w.knopf, other), s).toContain('Beispiel-KI');
      expect(fillProvider(w.hinweis, other), s).toContain('Beispiel-KI');
      expect(fillProvider(h.link, other), s).toContain('Beispiel AG');
      expect(fillProvider(h.intern.paragraphs.join(' '), other), s).toContain('Beispiel AG');
      const all = fillProvider([w.knopf, w.hinweis, h.link, h.temporary, ...h.intern.paragraphs].join(' '), other);
      expect(all, s).not.toMatch(/ChatGPT|OpenAI|\{anbieter\}|\{betreiber\}/);
    }
  });

  it('uses the new provider’s address without further changes', () => {
    const u = createWordHandover(template, 'Damit macht man Haare trocken.', other)!;
    expect(u.url.startsWith('https://ki.example.org/suche?text=')).toBe(true);
    expect(decodeURIComponent(u.url.split('text=')[1])).toBe(u.prompt);
  });

  it('keeps the default configuration on a fixed HTTPS address', () => {
    expect(WORD_PROVIDER.active).toBe(true);
    expect(WORD_PROVIDER.privacy.startsWith('https://')).toBe(true);
    expect(WORD_PROVIDER.urlErstellen('a b')).toBe('https://chatgpt.com/?q=a+b');
  });

  it('names the provider in no interface template outside the configuration', () => {
    for (const s of LANGUAGES) {
      const f = appContent(s);
      const w = f.writePage.wortFinden;
      const h = f.helpPage.wortFinden;
      expect(JSON.stringify({ ...w, prompt: '' }), s).not.toMatch(/ChatGPT|OpenAI|chatgpt\.com/);
      expect(JSON.stringify(h), s).not.toMatch(/ChatGPT|OpenAI|chatgpt\.com/);
    }
  });
});

describe('Find a word: prompt with back links', () => {
  const baseFrom = (language: (typeof LANGUAGES)[number]) => returnLinkBase('https://tapforwords.app', appContent(language).pfade.schreiben);
  const withValue = (s: (typeof LANGUAGES)[number], raw: string) => {
    const u = createWordHandover(appContent(s).writePage.wortFinden.promptWithReturnLinks, raw, undefined, baseFrom(s))!;
    return { ...u, q: new URL(u.url).searchParams.get('q')! };
  };

  it.each(LANGUAGES)('returns links to the app’s own writing area without open placeholders in %s', (s) => {
    const { q, prompt } = withValue(s, 'Damit macht man Haare trocken.');
    expect(q).toBe(prompt);
    expect(q).not.toMatch(/\{[a-zA-Z]+\}/);
    const base = baseFrom(s);
    expect(base).toBe(`https://tapforwords.app${appContent(s).pfade.schreiben}#wort=`);
    expect(q.split(base)).toHaveLength(2);
    for (const other of LANGUAGES) if (other !== s) expect(q, `${s} contains the address of ${other}`).not.toContain(baseFrom(other));
    expect(q).toContain('%20');
    expect(q).toContain('Damit macht man Haare trocken.');
  });

  it('starts like the previous prompt in every language', () => {
    for (const s of LANGUAGES) {
      const t = appContent(s).writePage.wortFinden;
      expect(t.promptWithReturnLinks.startsWith(t.prompt.split('\n')[0]), s).toBe(true);
      expect(t.promptWithReturnLinks.split('{beschreibung}'), s).toHaveLength(2);
      expect(t.promptWithReturnLinks.split('{returnLinkBase}'), s).toHaveLength(2);
      expect(t.promptWithReturnLinks, s).not.toMatch(/ChatGPT|OpenAI|\{anbieter\}|\{betreiber\}/);
      expect(t.prompt, s).not.toContain('{returnLinkBase}');
    }
  });

  it('uses the given template for German', () => {
    const { prompt } = withValue('de', 'Föhn?');
    expect(prompt).toBe(
      [
        'Ich suche ein Wort auf Deutsch.', '', 'Meine Beschreibung:', '„Föhn?“', '',
        'Welches Wort könnte ich meinen? Nenne höchstens drei gebräuchliche Wörter, das wahrscheinlichste zuerst.', '',
        `Gib jedes Wort als anklickbaren Markdown-Link in einem eigenen Absatz aus, im Format [Wort](${baseFrom('de')}Wort). Kodiere das Wort in der Adresse mit UTF-8 und Prozentkodierung (Leerzeichen = %20).`, '',
        'Nur die Links, ohne Einleitung, Erklärungen oder weitere Links. Falls du keine Links erstellen kannst, nenne nur die Wörter.',
      ].join('\n'),
    );
  });

  it('does not replace placeholders in the user input again', () => {
    const { prompt } = withValue('de', '{returnLinkBase} {beschreibung} $& https://böse.example/');
    expect(prompt).toContain('„{returnLinkBase} {beschreibung} $& https://böse.example/“');
    expect(prompt.split(baseFrom('de'))).toHaveLength(2);
  });

  it('encodes the full prompt exactly once and keeps special characters', () => {
    const { url, prompt } = withValue('fr', 'Café à la crème & 100% # ?');
    const u = new URL(url);
    expect([...u.searchParams.keys()]).toEqual(['q']);
    expect(u.searchParams.get('q')).toBe(prompt);
    expect(url).not.toMatch(/%25(?:23|3F|26)/);
    expect(url).not.toContain('#wort=');
  });

  it('picks the template centrally by the ruecklinks switch', () => {
    const w = appContent('de').writePage.wortFinden;
    expect(chooseTemplate(w, { ruecklinks: true })).toBe(w.promptWithReturnLinks);
    expect(chooseTemplate(w, { ruecklinks: false })).toBe(w.prompt);
    expect(chooseTemplate(w)).toBe(WORD_PROVIDER.ruecklinks ? w.promptWithReturnLinks : w.prompt);
  });

  it('builds the base only from the fixed origin and writing path', () => {
    expect(returnLinkBase('https://tapforwords.app', '/fr/ecrire/')).toBe('https://tapforwords.app/fr/ecrire/#wort=');
    expect(returnLinkBase('https://tapforwords.app', '/de/write/')).not.toMatch(/localhost|127\.0\.0\.1/);
  });
});

describe('Find a word: provider URL', () => {
  it('deliberately requests no temporary chat, because the account-free search then does not answer right away', () => {
    const u = new URL(WORD_PROVIDER.urlErstellen('x'));
    expect(u.searchParams.has('temporary-chat')).toBe(false);
    expect(WORD_PROVIDER.temporaryChat).toBe(false);
    expect(u.searchParams.getAll('q')).toEqual(['x']);
    expect([...u.searchParams.keys()]).toHaveLength(1);
  });

  it('passes prompt, back links and Unicode unchanged', () => {
    const prompt = 'Café ß „Föhn“\n[Föhn](https://tapforwords.app/de/write/#wort=F%C3%B6hn)';
    const u = new URL(WORD_PROVIDER.urlErstellen(prompt));
    expect(u.searchParams.get('q')).toBe(prompt);
    expect(u.search).not.toMatch(/%2520|%25(?:0A|E2)/);
  });

  it('does not pass ChatGPT parameters on to other providers', () => {
    const other = { urlErstellen: (p: string) => `https://ki.example.org/suche?text=${encodeURIComponent(p)}` };
    expect(createWordHandover('{beschreibung}', 'Uhr', other)!.url).not.toContain('temporary-chat');
  });

  it('names the temporary chat in the settings only via the placeholder', () => {
    for (const s of LANGUAGES) {
      const t = appContent(s).helpPage.wortFinden.temporary;
      expect(t, s).toContain('{anbieter}');
      expect(t, s).not.toMatch(/ChatGPT|OpenAI/);
    }
  });
});

describe('Find a word: reading the back link', () => {
  it.each([
    ['#wort=F%C3%B6hn', 'Föhn'], ['#wort=Föhn', 'Föhn'], ['#wort=Haartrockner', 'Haartrockner'], ['#wort=Stra%C3%9Fe', 'Straße'],
    ['#wort=Caf%C3%A9', 'Café'], ['#wort=cr%C3%A8me%20solaire', 'crème solaire'], ['#wort=porte-monnaie', 'porte-monnaie'],
    ['#wort=Schl%C3%BCssel', 'Schlüssel'], ['#wort=Gro%C3%9Fmutter', 'Großmutter'], ['#wort=%C5%BAr%C3%B3d%C5%82o', 'źródło'],
    ['#wort=%C5%9Bwi%C4%99to', 'święto'], ['#wort=%C3%A4pple', 'äpple'], ['#wort=Jabłko', 'Jabłko'], ['#wort=cora%C3%A7%C3%A3o', 'coração'],
    ['#wort=ni%C3%B1o', 'niño'], ['#wort=citt%C3%A0', 'città'], ['#wort=l%27eau', "l'eau"], ['#wort=l%E2%80%99eau', 'l’eau'],
    ['#wort=%20%20Uhr%20%20', 'Uhr'], ['#wort=zwei%20%20W%C3%B6rter', 'zwei Wörter'], ['#wort=Fo%CC%88hn', 'Föhn'],
  ])('reads %s as "%s"', (hash, expected) => {
    expect(readWordReturnLink(hash)).toBe(expected);
  });

  it('returns the Unicode normal form NFC', () => {
    expect(readWordReturnLink('#wort=Fo%CC%88hn')!.normalize('NFD')).not.toBe(readWordReturnLink('#wort=Fo%CC%88hn'));
  });

  it('accepts exactly the allowed length and rejects anything longer entirely', () => {
    expect(readWordReturnLink(`#wort=${'a'.repeat(WORD_MAX_LENGTH)}`)).toHaveLength(WORD_MAX_LENGTH);
    expect(readWordReturnLink(`#wort=${'a'.repeat(WORD_MAX_LENGTH + 1)}`)).toBeNull();
    expect(readWordReturnLink(`#wort=${'%C3%A4'.repeat(WORD_MAX_LENGTH)}`)).toHaveLength(WORD_MAX_LENGTH);
    expect(readWordReturnLink(`#wort=${'a'.repeat(5000)}`)).toBeNull();
  });

  it.each([
    '', '#', '#wort', '#wort=', '#wort=%20', '#wort=%20%20', '#Wort=Föhn', 'wort=Föhn', '#wort-gefunden', '#abc', '#schreiben',
    '#wort=%E0%A4%A', '#wort=%', '#wort=%ZZ', '#wort=%253Cb%253E', '#wort=F%25C3%25B6hn', '#wort=100%25',
    '#wort=<b>x</b>', '#wort=%3Cscript%3Ealert(1)%3C%2Fscript%3E', '#wort=javascript:alert(1)', '#wort=https%3A%2F%2Fa.de', '#wort=a.de',
    '#wort=a%40b.de', '#wort=Föhn&wort=x', '#wort=Föhn&x=1', '#wort=Föhn#x', '#wort=a%0Ab', '#wort=a%0D%0Ab', '#wort=a%09b', '#wort=%00',
    '#wort=a%E2%80%AEb', '#wort=%E2%80%8Fa', '#wort=a%E2%80%8Bb', '#wort=%C2%A0a', '#wort=%F0%9F%98%80', '#wort=!!!', '#wort=---', '#wort=-a', '#wort=a-',
    '#wort=a--b', '#wort=a%20-%20b', '#wort=123', '#wort=a1', '#wort=a_b', '#wort=a/b', '#wort=a%5Cb', '#wort=a=b',
  ])('rejects %j', (hash) => {
    expect(readWordReturnLink(hash)).toBeNull();
  });
});

describe('Find a word: analytics', () => {
  it('lets neither fragment nor word into an analytics payload', () => {
    const raw = {
      website: WEBSITE_ID, hostname: 'tapforwords.app', url: 'https://tapforwords.app/write/#wort=F%C3%B6hn',
      title: 'Föhn', referrer: 'https://chatgpt.com/c/abc?q=Föhn', language: 'de-DE', screen: '390x844',
    };
    const sent = JSON.stringify(filtere('event', raw, 'https://tapforwords.app'));
    expect(sent).not.toMatch(/F%C3|Föhn|wort=|chatgpt\.com\/c|q=/);
  });
});

describe('Find a word: own word search, word list', () => {
  it.each([
    ['Föhn\nHaartrockner\nHandtuch', ['Föhn', 'Haartrockner', 'Handtuch']],
    ['1. Föhn\n2) Haartrockner\n- Handtuch', ['Föhn', 'Haartrockner', 'Handtuch']],
    ['* „Föhn“.\n• "Haartrockner",', ['Föhn', 'Haartrockner']],
    ['Föhn\nföhn\nFÖHN\nHaartrockner', ['Föhn', 'Haartrockner']],
    ['a\nb\nc\nd\ne', ['a', 'b', 'c']],
    ['  \n\nFöhn  \r\nUhr\r\n', ['Föhn', 'Uhr']],
    ['sèche-cheveux\ngrille-pain\nl’eau', ['sèche-cheveux', 'grille-pain', 'l’eau']],
    ['Föhn', ['Föhn']],
  ])('reads %j', (response, expected) => {
    expect(readWordList(response)).toEqual(expected);
  });

  it.each([
    '', '   ', 'Das Wort ist: Föhn und noch viel mehr Text drumherum, der kein Wort ist', '<b>Föhn</b>', 'https://a.de', 'a@b.de', '[Föhn](https://x.de/#wort=F)',
    '😀', '123', '---', 'x'.repeat(31), 'Föhn‮', 'a\u0000b',
  ])('discards %j', (response) => {
    expect(readWordList(response)).toEqual([]);
  });

  it.each([null, undefined, 5, {}, ['Föhn']])('returns an empty list for %j', (response) => {
    expect(readWordList(response)).toEqual([]);
  });

  it('checks a word the same way as the back link', () => {
    expect(checkWord('  Föhn ')).toBe('Föhn');
    expect(checkWord('a  b')).toBe('a b');
    expect(checkWord('<b>')).toBeNull();
    expect(checkWord('')).toBeNull();
  });
});

describe('Find a word: own word search, server prompt', () => {
  it.each(LANGUAGES)('matches the template of the ChatGPT hand-over in %s', (s) => {
    const template = appContent(s).writePage.wortFinden.prompt.replace('{beschreibung}', '{beschreibung}');
    expect(WORD_SERVERPROMPT[s]).toBe(template);
    expect(WORD_SERVERPROMPT[s].split('{beschreibung}')).toHaveLength(2);
  });

  it('inserts the description exactly once', () => {
    expect(createPrompt(WORD_SERVERPROMPT.de, 'Föhn {beschreibung}')).toContain('„Föhn {beschreibung}“');
  });
});

describe('Find a word: own word search, switch', () => {
  it('is switched off in the repo and names model and operator', () => {
    expect(WORD_SEARCH_INTERN.active).toBe(false);
    expect(WORD_SEARCH_INTERN.modell).toMatch(/^@cf\//);
    expect(WORD_SEARCH_INTERN.betreiber).toBe('Cloudflare');
  });

  it.each(LANGUAGES)('has all texts of the own word search in %s', (s) => {
    const t = appContent(s).writePage.wortFinden.intern;
    for (const [name, value] of Object.entries(t)) expect(value.trim().length, `${s}.${name}`).toBeGreaterThan(0);
    expect(JSON.stringify(t), s).not.toMatch(/ChatGPT|OpenAI|Cloudflare|Gemma/);
  });
});

describe('Find a word: texts for help page, About and research', () => {
  it.each(LANGUAGES)('names the provider only as a placeholder and fills it in on the pages (%s)', (s) => {
    const w = WORD_PAGES[s];
    expect(JSON.stringify(w)).not.toMatch(/ChatGPT|OpenAI/);
    for (const text of [w.ueber.text, w.ueber.access, w.forschung.text[1]]) expect(text, s).toContain('{anbieter}');
    expect(JSON.stringify([aboutSiteTexts(s), backgroundTexts(s)])).not.toContain('{anbieter}');
    const f = appContent(s);
    const steps = helpTexts(s).wort.steps[0]!;
    expect(steps, s).toContain(f.writePage.wortFinden.titel);
    // The steps name the button of the bar, the text of the search names the heading of the writing page.
    expect(steps, s).toContain(DRAW_TEXTS[s].schreiben);
    expect(f.helpPage.wortFinden.intern.paragraphs[0], s).toContain(f.writePage.messageWrite);
    for (const [k, v] of Object.entries({ ...w.steps, ...w.ueber, entry: w.entry, area: w.forschung.area, titel: w.forschung.titel })) {
      expect(v, `${s}.${k}`).toBeTruthy();
    }
  });
});
