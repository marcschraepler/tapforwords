import { describe, expect, it } from 'vitest';
import { sprechhilfe, SPRACHEN } from '../sprechhilfe';
import { ZEICHNEN_TEXTE } from '../sprechhilfe-zeichnen-texte';
import { WORTANBIETER, WORTSUCHE_INTERN, type Wortanbieter } from '../sprechhilfe-wortanbieter';
import { WORT_MAX_LAENGE } from '../sprechhilfe-grenzen';
import { erstelleWortUebergabe, erstellePrompt, fuelleAnbieter, leseWortliste, leseWortRuecklink, normalisiereBeschreibung, pruefeWort, ruecklinkBasis, waehleVorlage, WORT_BESCHREIBUNG_MAX } from '../sprechhilfe-wortfinden';
import { WORT_SERVERPROMPT } from '../sprechhilfe-wortprompt';
import { filtere, WEBSITE_ID } from '../umami-track';
import { hilfeTexte } from '../sprechhilfe-hilfe-texte';
import { WORT_SEITEN } from '../sprechhilfe-wort-seiten';
import { hintergrundTexte, ueberWeltTexte } from '../sprechhilfe-ueber';

const vorlage = sprechhilfe('de').schreibseite.wortFinden.prompt;
const frage = (roh: string, v = vorlage) => {
  const u = erstelleWortUebergabe(v, roh);
  return u && { ...u, q: new URL(u.url).searchParams.get('q') };
};

describe('Find a word: description', () => {
  it('rejects empty input and whitespace only', () => {
    expect(erstelleWortUebergabe(vorlage, '')).toBeNull();
    expect(erstelleWortUebergabe(vorlage, '  \n\t ')).toBeNull();
  });

  it('trims the edges and limits the length', () => {
    expect(normalisiereBeschreibung('  Föhn  ')).toBe('Föhn');
    expect(normalisiereBeschreibung('a'.repeat(500))).toHaveLength(WORT_BESCHREIBUNG_MAX);
    expect(normalisiereBeschreibung('a\r\nb')).toBe('a\nb');
  });
});

describe('Find a word: prompt and address', () => {
  const faelle = ['Damit macht man Haare trocken.', 'Föhn', 'Küche Brot heiß braun', 'Regen draußen trocken', 'Café é à ñ', 'Er sagte „hallo“ und "ja"', 'zeile eins\nzeile zwei', 'a&b?c#d=e%20f 100% +', 'unvollständig und'];

  it.each(faelle)('passes "%s" unchanged in the q parameter', (roh) => {
    const u = frage(roh)!;
    expect(u.q).toBe(u.prompt);
    expect(u.prompt).toContain(roh.replace(/\r\n?/g, '\n').trim());
    expect(u.url).not.toMatch(/%250A/i);
  });

  it('keeps the fixed target with exactly one parameter', () => {
    const u = new URL(frage('x&q=zwei&model=gpt#frag')!.url);
    expect(u.origin).toBe('https://chatgpt.com');
    expect(u.pathname).toBe('/');
    expect([...u.searchParams.keys()]).toEqual(['q']);
    expect(u.hash).toBe('');
    expect(u.searchParams.get('q')).toContain('x&q=zwei&model=gpt#frag');
  });

  it('does not substitute placeholders in the input again and treats $ patterns literally', () => {
    const q = frage('{beschreibung} $& $1')!.prompt;
    expect(q).toContain('„{beschreibung} $& $1“');
  });

  it('respects the maximum length in the prompt', () => {
    const u = frage('§'.repeat(300))!;
    expect(u.q!.match(/§/g)).toHaveLength(WORT_BESCHREIBUNG_MAX);
  });

  it('contains no information about the user', () => {
    for (const s of SPRACHEN) {
      const p = sprechhilfe(s).schreibseite.wortFinden.prompt;
      expect(p, s).not.toMatch(/aphas|schlaganfall|stroke|AVC|ictus|beroerte|udar|AVC|slaganfall|Tap for Words/i);
    }
  });

  it.each(SPRACHEN)('returns a complete prompt without open placeholders in %s', (s) => {
    const t = sprechhilfe(s).schreibseite.wortFinden;
    const q = frage('Test', t.prompt)!.q!;
    expect(q).toContain('Test');
    expect(q).not.toMatch(/\{[a-z]+\}/);
    expect(t.prompt.split('{beschreibung}')).toHaveLength(2);
    expect(t.prompt).not.toMatch(/\{anbieter\}|\{betreiber\}/);
  });

  it('starts every prompt in the interface language', () => {
    const anfang: Record<string, string> = { de: 'Ich suche ein Wort auf Deutsch.', en: 'I am looking for a word in English.', fr: 'Je cherche un mot en français.', es: 'Busco una palabra en español.', it: 'Cerco una parola in italiano.', nl: 'Ik zoek een woord in het Nederlands.', pl: 'Szukam słowa po polsku.', pt: 'Procuro uma palavra em português.', sv: 'Jag söker ett ord på svenska.' };
    for (const s of SPRACHEN) expect(sprechhilfe(s).schreibseite.wortFinden.prompt.startsWith(anfang[s]), s).toBe(true);
  });

  it('uses exactly the given template for German', () => {
    expect(frage('Damit macht man Haare trocken.')!.q).toBe(
      'Ich suche ein Wort auf Deutsch.\n\nMeine Beschreibung:\n„Damit macht man Haare trocken.“\n\nWelches Wort könnte ich meinen?\n\nNenne höchstens drei passende Wörter.\nDas wahrscheinlichste Wort zuerst.\nVerwende einfache, gebräuchliche Wörter.\nSchreibe jedes Wort in eine eigene Zeile.\nNenne nur die Wörter.\nKeine Einleitung, keine Erklärungen, keine Nummerierung und keine Rückfragen.',
    );
  });
});

describe('Find a word: provider', () => {
  const anderer: Wortanbieter = {
    aktiv: true,
    ruecklinks: false,
    name: 'Beispiel-KI',
    betreiber: 'Beispiel AG',
    datenschutz: 'https://example.org/datenschutz',
    urlErstellen: (p) => `https://ki.example.org/suche?text=${encodeURIComponent(p)}`,
  };

  it('inserts provider and operator name into all texts', () => {
    for (const s of SPRACHEN) {
      const f = sprechhilfe(s);
      const w = f.schreibseite.wortFinden;
      const h = f.hilfeseite.wortFinden;
      expect(fuelleAnbieter(w.knopf, anderer), s).toContain('Beispiel-KI');
      expect(fuelleAnbieter(w.hinweis, anderer), s).toContain('Beispiel-KI');
      expect(fuelleAnbieter(h.link, anderer), s).toContain('Beispiel AG');
      expect(fuelleAnbieter(h.intern.absaetze.join(' '), anderer), s).toContain('Beispiel AG');
      const alle = fuelleAnbieter([w.knopf, w.hinweis, h.link, h.temporaer, ...h.intern.absaetze].join(' '), anderer);
      expect(alle, s).not.toMatch(/ChatGPT|OpenAI|\{anbieter\}|\{betreiber\}/);
    }
  });

  it('uses the new provider’s address without further changes', () => {
    const u = erstelleWortUebergabe(vorlage, 'Damit macht man Haare trocken.', anderer)!;
    expect(u.url.startsWith('https://ki.example.org/suche?text=')).toBe(true);
    expect(decodeURIComponent(u.url.split('text=')[1])).toBe(u.prompt);
  });

  it('keeps the default configuration on a fixed HTTPS address', () => {
    expect(WORTANBIETER.aktiv).toBe(true);
    expect(WORTANBIETER.datenschutz.startsWith('https://')).toBe(true);
    expect(WORTANBIETER.urlErstellen('a b')).toBe('https://chatgpt.com/?q=a+b');
  });

  it('names the provider in no interface template outside the configuration', () => {
    for (const s of SPRACHEN) {
      const f = sprechhilfe(s);
      const w = f.schreibseite.wortFinden;
      const h = f.hilfeseite.wortFinden;
      expect(JSON.stringify({ ...w, prompt: '' }), s).not.toMatch(/ChatGPT|OpenAI|chatgpt\.com/);
      expect(JSON.stringify(h), s).not.toMatch(/ChatGPT|OpenAI|chatgpt\.com/);
    }
  });
});

describe('Find a word: prompt with back links', () => {
  const basisVon = (sprache: (typeof SPRACHEN)[number]) => ruecklinkBasis('https://tapforwords.app', sprechhilfe(sprache).pfade.schreiben);
  const mit = (s: (typeof SPRACHEN)[number], roh: string) => {
    const u = erstelleWortUebergabe(sprechhilfe(s).schreibseite.wortFinden.promptMitRuecklinks, roh, undefined, basisVon(s))!;
    return { ...u, q: new URL(u.url).searchParams.get('q')! };
  };

  it.each(SPRACHEN)('returns links to the app’s own writing area without open placeholders in %s', (s) => {
    const { q, prompt } = mit(s, 'Damit macht man Haare trocken.');
    expect(q).toBe(prompt);
    expect(q).not.toMatch(/\{[a-zA-Z]+\}/);
    const basis = basisVon(s);
    expect(basis).toBe(`https://tapforwords.app${sprechhilfe(s).pfade.schreiben}#wort=`);
    expect(q.split(basis)).toHaveLength(2);
    for (const andere of SPRACHEN) if (andere !== s) expect(q, `${s} contains the address of ${andere}`).not.toContain(basisVon(andere));
    expect(q).toContain('%20');
    expect(q).toContain('Damit macht man Haare trocken.');
  });

  it('starts like the previous prompt in every language', () => {
    for (const s of SPRACHEN) {
      const t = sprechhilfe(s).schreibseite.wortFinden;
      expect(t.promptMitRuecklinks.startsWith(t.prompt.split('\n')[0]), s).toBe(true);
      expect(t.promptMitRuecklinks.split('{beschreibung}'), s).toHaveLength(2);
      expect(t.promptMitRuecklinks.split('{ruecklinkBasis}'), s).toHaveLength(2);
      expect(t.promptMitRuecklinks, s).not.toMatch(/ChatGPT|OpenAI|\{anbieter\}|\{betreiber\}/);
      expect(t.prompt, s).not.toContain('{ruecklinkBasis}');
    }
  });

  it('uses the given template for German', () => {
    const { prompt } = mit('de', 'Föhn?');
    expect(prompt).toBe(
      [
        'Ich suche ein Wort auf Deutsch.', '', 'Meine Beschreibung:', '„Föhn?“', '',
        'Welches Wort könnte ich meinen? Nenne höchstens drei gebräuchliche Wörter, das wahrscheinlichste zuerst.', '',
        `Gib jedes Wort als anklickbaren Markdown-Link in einem eigenen Absatz aus, im Format [Wort](${basisVon('de')}Wort). Kodiere das Wort in der Adresse mit UTF-8 und Prozentkodierung (Leerzeichen = %20).`, '',
        'Nur die Links, ohne Einleitung, Erklärungen oder weitere Links. Falls du keine Links erstellen kannst, nenne nur die Wörter.',
      ].join('\n'),
    );
  });

  it('does not replace placeholders in the user input again', () => {
    const { prompt } = mit('de', '{ruecklinkBasis} {beschreibung} $& https://böse.example/');
    expect(prompt).toContain('„{ruecklinkBasis} {beschreibung} $& https://böse.example/“');
    expect(prompt.split(basisVon('de'))).toHaveLength(2);
  });

  it('encodes the full prompt exactly once and keeps special characters', () => {
    const { url, prompt } = mit('fr', 'Café à la crème & 100% # ?');
    const u = new URL(url);
    expect([...u.searchParams.keys()]).toEqual(['q']);
    expect(u.searchParams.get('q')).toBe(prompt);
    expect(url).not.toMatch(/%25(?:23|3F|26)/);
    expect(url).not.toContain('#wort=');
  });

  it('picks the template centrally by the ruecklinks switch', () => {
    const w = sprechhilfe('de').schreibseite.wortFinden;
    expect(waehleVorlage(w, { ruecklinks: true })).toBe(w.promptMitRuecklinks);
    expect(waehleVorlage(w, { ruecklinks: false })).toBe(w.prompt);
    expect(waehleVorlage(w)).toBe(WORTANBIETER.ruecklinks ? w.promptMitRuecklinks : w.prompt);
  });

  it('builds the base only from the fixed origin and writing path', () => {
    expect(ruecklinkBasis('https://tapforwords.app', '/fr/ecrire/')).toBe('https://tapforwords.app/fr/ecrire/#wort=');
    expect(ruecklinkBasis('https://tapforwords.app', '/de/write/')).not.toMatch(/localhost|127\.0\.0\.1/);
  });
});

describe('Find a word: provider URL', () => {
  it('deliberately requests no temporary chat, because the account-free search then does not answer right away', () => {
    const u = new URL(WORTANBIETER.urlErstellen('x'));
    expect(u.searchParams.has('temporary-chat')).toBe(false);
    expect(WORTANBIETER.temporaererChat).toBe(false);
    expect(u.searchParams.getAll('q')).toEqual(['x']);
    expect([...u.searchParams.keys()]).toHaveLength(1);
  });

  it('passes prompt, back links and Unicode unchanged', () => {
    const prompt = 'Café ß „Föhn“\n[Föhn](https://tapforwords.app/de/write/#wort=F%C3%B6hn)';
    const u = new URL(WORTANBIETER.urlErstellen(prompt));
    expect(u.searchParams.get('q')).toBe(prompt);
    expect(u.search).not.toMatch(/%2520|%25(?:0A|E2)/);
  });

  it('does not pass ChatGPT parameters on to other providers', () => {
    const anderer = { urlErstellen: (p: string) => `https://ki.example.org/suche?text=${encodeURIComponent(p)}` };
    expect(erstelleWortUebergabe('{beschreibung}', 'Uhr', anderer)!.url).not.toContain('temporary-chat');
  });

  it('names the temporary chat in the settings only via the placeholder', () => {
    for (const s of SPRACHEN) {
      const t = sprechhilfe(s).hilfeseite.wortFinden.temporaer;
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
  ])('reads %s as "%s"', (hash, erwartet) => {
    expect(leseWortRuecklink(hash)).toBe(erwartet);
  });

  it('returns the Unicode normal form NFC', () => {
    expect(leseWortRuecklink('#wort=Fo%CC%88hn')!.normalize('NFD')).not.toBe(leseWortRuecklink('#wort=Fo%CC%88hn'));
  });

  it('accepts exactly the allowed length and rejects anything longer entirely', () => {
    expect(leseWortRuecklink(`#wort=${'a'.repeat(WORT_MAX_LAENGE)}`)).toHaveLength(WORT_MAX_LAENGE);
    expect(leseWortRuecklink(`#wort=${'a'.repeat(WORT_MAX_LAENGE + 1)}`)).toBeNull();
    expect(leseWortRuecklink(`#wort=${'%C3%A4'.repeat(WORT_MAX_LAENGE)}`)).toHaveLength(WORT_MAX_LAENGE);
    expect(leseWortRuecklink(`#wort=${'a'.repeat(5000)}`)).toBeNull();
  });

  it.each([
    '', '#', '#wort', '#wort=', '#wort=%20', '#wort=%20%20', '#Wort=Föhn', 'wort=Föhn', '#wort-gefunden', '#abc', '#schreiben',
    '#wort=%E0%A4%A', '#wort=%', '#wort=%ZZ', '#wort=%253Cb%253E', '#wort=F%25C3%25B6hn', '#wort=100%25',
    '#wort=<b>x</b>', '#wort=%3Cscript%3Ealert(1)%3C%2Fscript%3E', '#wort=javascript:alert(1)', '#wort=https%3A%2F%2Fa.de', '#wort=a.de',
    '#wort=a%40b.de', '#wort=Föhn&wort=x', '#wort=Föhn&x=1', '#wort=Föhn#x', '#wort=a%0Ab', '#wort=a%0D%0Ab', '#wort=a%09b', '#wort=%00',
    '#wort=a%E2%80%AEb', '#wort=%E2%80%8Fa', '#wort=a%E2%80%8Bb', '#wort=%C2%A0a', '#wort=%F0%9F%98%80', '#wort=!!!', '#wort=---', '#wort=-a', '#wort=a-',
    '#wort=a--b', '#wort=a%20-%20b', '#wort=123', '#wort=a1', '#wort=a_b', '#wort=a/b', '#wort=a%5Cb', '#wort=a=b',
  ])('rejects %j', (hash) => {
    expect(leseWortRuecklink(hash)).toBeNull();
  });
});

describe('Find a word: analytics', () => {
  it('lets neither fragment nor word into an analytics payload', () => {
    const roh = {
      website: WEBSITE_ID, hostname: 'tapforwords.app', url: 'https://tapforwords.app/write/#wort=F%C3%B6hn',
      title: 'Föhn', referrer: 'https://chatgpt.com/c/abc?q=Föhn', language: 'de-DE', screen: '390x844',
    };
    const gesendet = JSON.stringify(filtere('event', roh, 'https://tapforwords.app'));
    expect(gesendet).not.toMatch(/F%C3|Föhn|wort=|chatgpt\.com\/c|q=/);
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
  ])('reads %j', (antwort, erwartet) => {
    expect(leseWortliste(antwort)).toEqual(erwartet);
  });

  it.each([
    '', '   ', 'Das Wort ist: Föhn und noch viel mehr Text drumherum, der kein Wort ist', '<b>Föhn</b>', 'https://a.de', 'a@b.de', '[Föhn](https://x.de/#wort=F)',
    '😀', '123', '---', 'x'.repeat(31), 'Föhn‮', 'a\u0000b',
  ])('discards %j', (antwort) => {
    expect(leseWortliste(antwort)).toEqual([]);
  });

  it.each([null, undefined, 5, {}, ['Föhn']])('returns an empty list for %j', (antwort) => {
    expect(leseWortliste(antwort)).toEqual([]);
  });

  it('checks a word the same way as the back link', () => {
    expect(pruefeWort('  Föhn ')).toBe('Föhn');
    expect(pruefeWort('a  b')).toBe('a b');
    expect(pruefeWort('<b>')).toBeNull();
    expect(pruefeWort('')).toBeNull();
  });
});

describe('Find a word: own word search, server prompt', () => {
  it.each(SPRACHEN)('matches the template of the ChatGPT hand-over in %s', (s) => {
    const vorlage = sprechhilfe(s).schreibseite.wortFinden.prompt.replace('{beschreibung}', '{beschreibung}');
    expect(WORT_SERVERPROMPT[s]).toBe(vorlage);
    expect(WORT_SERVERPROMPT[s].split('{beschreibung}')).toHaveLength(2);
  });

  it('inserts the description exactly once', () => {
    expect(erstellePrompt(WORT_SERVERPROMPT.de, 'Föhn {beschreibung}')).toContain('„Föhn {beschreibung}“');
  });
});

describe('Find a word: own word search, switch', () => {
  it('is switched off in the repo and names model and operator', () => {
    expect(WORTSUCHE_INTERN.aktiv).toBe(false);
    expect(WORTSUCHE_INTERN.modell).toMatch(/^@cf\//);
    expect(WORTSUCHE_INTERN.betreiber).toBe('Cloudflare');
  });

  it.each(SPRACHEN)('has all texts of the own word search in %s', (s) => {
    const t = sprechhilfe(s).schreibseite.wortFinden.intern;
    for (const [name, wert] of Object.entries(t)) expect(wert.trim().length, `${s}.${name}`).toBeGreaterThan(0);
    expect(JSON.stringify(t), s).not.toMatch(/ChatGPT|OpenAI|Cloudflare|Gemma/);
  });
});

describe('Find a word: texts for help page, desktop, About and research', () => {
  it.each(SPRACHEN)('names the provider only as a placeholder and fills it in on the pages (%s)', (s) => {
    const w = WORT_SEITEN[s];
    expect(JSON.stringify(w)).not.toMatch(/ChatGPT|OpenAI/);
    for (const text of [w.desktop.text, w.ueber.text, w.ueber.zugang, w.forschung.text[1]]) expect(text, s).toContain('{anbieter}');
    expect(JSON.stringify([ueberWeltTexte(s), hintergrundTexte(s)])).not.toContain('{anbieter}');
    const f = sprechhilfe(s);
    const schritte = hilfeTexte(s).wort.schritte[0]!;
    expect(schritte, s).toContain(f.schreibseite.wortFinden.titel);
    // The steps name the button of the bar, the text of the search names the heading of the writing page.
    expect(schritte, s).toContain(ZEICHNEN_TEXTE[s].schreiben);
    expect(f.hilfeseite.wortFinden.intern.absaetze[0], s).toContain(f.schreibseite.nachrichtSchreiben);
    for (const [k, v] of Object.entries({ ...w.schritte, ...w.desktop, ...w.ueber, einstieg: w.einstieg, bereich: w.forschung.bereich, titel: w.forschung.titel })) {
      expect(v, `${s}.${k}`).toBeTruthy();
    }
  });
});
