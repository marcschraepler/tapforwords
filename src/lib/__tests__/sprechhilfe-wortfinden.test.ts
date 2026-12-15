import { describe, expect, it } from 'vitest';
import { sprechhilfe, SPRACHEN } from '../sprechhilfe';
import { WORTANBIETER, type Wortanbieter } from '../sprechhilfe-wortanbieter';
import { erstelleWortUebergabe, fuelleAnbieter, normalisiereBeschreibung, WORT_BESCHREIBUNG_MAX } from '../sprechhilfe-wortfinden';

const vorlage = sprechhilfe('de').schreibseite.wortFinden.prompt;
const frage = (roh: string, v = vorlage) => {
  const u = erstelleWortUebergabe(v, roh);
  return u && { ...u, q: new URL(u.url).searchParams.get('q') };
};

describe('Wort finden: Beschreibung', () => {
  it('lehnt leere Eingaben und reine Leerzeichen ab', () => {
    expect(erstelleWortUebergabe(vorlage, '')).toBeNull();
    expect(erstelleWortUebergabe(vorlage, '  \n\t ')).toBeNull();
  });

  it('entfernt Ränder und begrenzt die Länge', () => {
    expect(normalisiereBeschreibung('  Föhn  ')).toBe('Föhn');
    expect(normalisiereBeschreibung('a'.repeat(500))).toHaveLength(WORT_BESCHREIBUNG_MAX);
    expect(normalisiereBeschreibung('a\r\nb')).toBe('a\nb');
  });
});

describe('Wort finden: Prompt und Adresse', () => {
  const faelle = ['Damit macht man Haare trocken.', 'Föhn', 'Küche Brot heiß braun', 'Regen draußen trocken', 'Café é à ñ', 'Er sagte „hallo“ und "ja"', 'zeile eins\nzeile zwei', 'a&b?c#d=e%20f 100% +', 'unvollständig und'];

  it.each(faelle)('übergibt „%s“ unverändert im Parameter q', (roh) => {
    const u = frage(roh)!;
    expect(u.q).toBe(u.prompt);
    expect(u.prompt).toContain(roh.replace(/\r\n?/g, '\n').trim());
    expect(u.url).not.toMatch(/%250A/i);
  });

  it('bleibt beim festen Ziel mit genau einem Parameter', () => {
    const u = new URL(frage('x&q=zwei&model=gpt#frag')!.url);
    expect(u.origin).toBe('https://chatgpt.com');
    expect(u.pathname).toBe('/');
    expect([...u.searchParams.keys()]).toEqual(['q']);
    expect(u.hash).toBe('');
    expect(u.searchParams.get('q')).toContain('x&q=zwei&model=gpt#frag');
  });

  it('setzt Platzhalter in der Eingabe nicht erneut ein und behandelt $-Muster wörtlich', () => {
    const q = frage('{beschreibung} $& $1')!.prompt;
    expect(q).toContain('„{beschreibung} $& $1“');
  });

  it('hält die Maximallänge im Prompt ein', () => {
    const u = frage('§'.repeat(300))!;
    expect(u.q!.match(/§/g)).toHaveLength(WORT_BESCHREIBUNG_MAX);
  });

  it('enthält keine Angaben zum Nutzer', () => {
    for (const s of SPRACHEN) {
      const p = sprechhilfe(s).schreibseite.wortFinden.prompt;
      expect(p, s).not.toMatch(/aphas|schlaganfall|stroke|AVC|ictus|beroerte|udar|AVC|slaganfall|Tap for Words/i);
    }
  });

  it.each(SPRACHEN)('liefert in %s einen vollständigen Prompt ohne offene Platzhalter', (s) => {
    const t = sprechhilfe(s).schreibseite.wortFinden;
    const q = frage('Test', t.prompt)!.q!;
    expect(q).toContain('Test');
    expect(q).not.toMatch(/\{[a-z]+\}/);
    expect(t.prompt.split('{beschreibung}')).toHaveLength(2);
    expect(t.prompt).not.toMatch(/\{anbieter\}|\{betreiber\}/);
  });

  it('beginnt jeden Prompt in der Sprache der Oberfläche', () => {
    const anfang: Record<string, string> = { de: 'Ich suche ein Wort auf Deutsch.', en: 'I am looking for a word in English.', fr: 'Je cherche un mot en français.', es: 'Busco una palabra en español.', it: 'Cerco una parola in italiano.', nl: 'Ik zoek een woord in het Nederlands.', pl: 'Szukam słowa po polsku.', pt: 'Procuro uma palavra em português.', sv: 'Jag söker ett ord på svenska.' };
    for (const s of SPRACHEN) expect(sprechhilfe(s).schreibseite.wortFinden.prompt.startsWith(anfang[s]), s).toBe(true);
  });

  it('nutzt für Deutsch exakt die vorgegebene Vorlage', () => {
    expect(frage('Damit macht man Haare trocken.')!.q).toBe(
      'Ich suche ein Wort auf Deutsch.\n\nMeine Beschreibung:\n„Damit macht man Haare trocken.“\n\nWelches Wort könnte ich meinen?\n\nNenne höchstens drei passende Wörter.\nDas wahrscheinlichste Wort zuerst.\nVerwende einfache, gebräuchliche Wörter.\nSchreibe jedes Wort in eine eigene Zeile.\nNenne nur die Wörter.\nKeine Einleitung, keine Erklärungen, keine Nummerierung und keine Rückfragen.',
    );
  });
});

describe('Wort finden: Anbieter', () => {
  const anderer: Wortanbieter = {
    aktiv: true,
    name: 'Beispiel-KI',
    betreiber: 'Beispiel AG',
    datenschutz: 'https://example.org/datenschutz',
    urlErstellen: (p) => `https://ki.example.org/suche?text=${encodeURIComponent(p)}`,
  };

  it('setzt Anbieter- und Betreibername in alle Texte ein', () => {
    for (const s of SPRACHEN) {
      const f = sprechhilfe(s);
      const w = f.schreibseite.wortFinden;
      const h = f.hilfeseite.wortFinden;
      expect(fuelleAnbieter(w.knopf, anderer), s).toContain('Beispiel-KI');
      expect(fuelleAnbieter(w.hinweis, anderer), s).toContain('Beispiel-KI');
      expect(fuelleAnbieter(h.titel, anderer), s).toContain('Beispiel-KI');
      expect(fuelleAnbieter(h.absaetze.join(' '), anderer), s).toContain('Beispiel AG');
      expect(fuelleAnbieter(h.link, anderer), s).toContain('Beispiel AG');
      const alle = fuelleAnbieter([w.knopf, w.hinweis, h.titel, h.link, ...h.absaetze].join(' '), anderer);
      expect(alle, s).not.toMatch(/ChatGPT|OpenAI|\{anbieter\}|\{betreiber\}/);
    }
  });

  it('nutzt die Adresse des neuen Anbieters ohne weitere Änderung', () => {
    const u = erstelleWortUebergabe(vorlage, 'Damit macht man Haare trocken.', anderer)!;
    expect(u.url.startsWith('https://ki.example.org/suche?text=')).toBe(true);
    expect(decodeURIComponent(u.url.split('text=')[1])).toBe(u.prompt);
  });

  it('hält die Standardkonfiguration auf fester HTTPS-Adresse', () => {
    expect(WORTANBIETER.aktiv).toBe(true);
    expect(WORTANBIETER.datenschutz.startsWith('https://')).toBe(true);
    expect(WORTANBIETER.urlErstellen('a b')).toBe('https://chatgpt.com/?q=a+b');
  });

  it('nennt den Anbieter außerhalb der Konfiguration in keiner Oberflächenvorlage', () => {
    for (const s of SPRACHEN) {
      const f = sprechhilfe(s);
      const w = f.schreibseite.wortFinden;
      const h = f.hilfeseite.wortFinden;
      expect(JSON.stringify({ ...w, prompt: '' }), s).not.toMatch(/ChatGPT|OpenAI|chatgpt\.com/);
      expect(JSON.stringify(h), s).not.toMatch(/ChatGPT|OpenAI|chatgpt\.com/);
    }
  });
});
