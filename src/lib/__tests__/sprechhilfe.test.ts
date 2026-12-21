import { describe, expect, it } from 'vitest';
import { hintergrundTexte } from '../sprechhilfe-ueber';
import { weltTexte } from '../sprechhilfe-welt';
import { WEB_TEXTE } from '../sprechhilfe-web-texte';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import sharp from 'sharp';
import { ausweisBild, hreflangPaar, SPRACHEN, satzVon, sprechhilfe, vorschaubild, type Sprache } from '../sprechhilfe';
import { DESKTOP } from '../sprechhilfe-desktop';
import { baueSicherung, leseSicherung, SICHERUNG_ART } from '../sprechhilfe-sicherung';
import { installWeg, stimmenGeraet } from '../sprechhilfe-installieren';
import { manifest, offlineBilder, offlineSeiten, workerQuelle } from '../sprechhilfe-worker';
import { EIGENE_MAX_ANZAHL, EIGENE_MAX_LAENGE } from '../sprechhilfe-grenzen';
import {
  bereinigeSatz,
  dekodiereSaetze,
  ersetzeSatz,
  fuegeHinzu,
  fuegeHinzuMitBericht,
  kodiereSaetze,
  ladeEigene,
  leseImport,
  setzeWiederEin,
} from '../sprechhilfe-saetze';
import { TEMPO, lokaleStimmen, tempoName, waehleStimme } from '../sprechhilfe-stimme';
import { FOTO_MAX_ANZAHL, FOTO_MAX_KANTE, bereinigeFotoText, skaliere } from '../sprechhilfe-fotos';
import { anhaengen, bereiteZumZeigen, FELD_MAX_LAENGE, loescheLetztes } from '../sprechhilfe-schreiben';

/**
 * Sprechhilfe (/sprechhilfe/, 02.12.2026): full-screen tool for people
 * with aphasia. Discovery and decisions are in the Notion roadmap entry „Aphasie:
 * schlanke Hilfe beim Sprechen und Verstehen“. The test pins down what carries the
 * interaction (yes and no everywhere, three tabs, grid without scrolling, offline for all pages)
 * and what protects the scope (only the person's own sentences, nothing is sent away).
 */
const wurzel = resolve(__dirname, '../../..');
const dist = resolve(wurzel, 'dist');
const lies = (pfad: string) => readFileSync(resolve(wurzel, pfad), 'utf8');

const { tafel: TAFEL, situationen: SITUATIONEN, karte: KARTE_GEGENUEBER, skala: SKALA, satzanfaenge: SATZANFAENGE, gespraechshilfe: GESPRAECHSHILFE } = sprechhilfe('de');
const saetzeVon = (sprache: Sprache) => {
  const f = sprechhilfe(sprache);
  return [...f.antworten, ...f.tafel, ...f.esGehtUm, ...f.gespraechshilfe, ...f.skala, ...f.satzanfaenge.flatMap((a) => a.ergaenzungen.map((e) => ({ text: satzVon(a, e) }))), ...f.situationen.flatMap((s) => [...s.felder, ...s.saetze])].map((s) => s.text);
};
const alleSaetze = SPRACHEN.flatMap(saetzeVon);
const komponenten = () => readdirSync(resolve(wurzel, 'src/components/sprechhilfe'), { recursive: true, encoding: 'utf8' }).filter((d) => d.endsWith('.astro')).map((d) => lies(`src/components/sprechhilfe/${d}`)).join('\n');

describe('Sprechhilfe: content', () => {
  it('shows urgent items without choosing a place and sorts the rest into six places (expert feedback, 04.12.2026)', () => {
    expect(TAFEL.map((s) => s.text)).toEqual(['Ich habe Schmerzen.', 'Ich habe Durst.', 'Ich muss auf die Toilette.', 'Ich brauche bitte Hilfe.']);
    expect(SITUATIONEN.map((s) => s.art)).toEqual(['zuhause', 'station', 'arzt', 'amt', 'einkauf', 'unterwegs']);
    for (const s of SITUATIONEN) {
      expect(s.saetze.length, s.slug).toBeGreaterThanOrEqual(6);
      expect(s.saetze.length, s.slug).toBeLessThanOrEqual(8);
      expect(s.felder.length, s.slug).toBeLessThanOrEqual(6);
      for (const feld of s.felder) expect(feld.symbol, feld.text).toBeTruthy();
    }
    for (const s of SITUATIONEN.filter((o) => ['arzt', 'amt', 'einkauf', 'unterwegs'].includes(o.art))) expect(s.saetze[0].text, s.slug).toMatch(/^Ich habe eine Aphasie\./);
  });

  it('writes every sentence as a full sentence, without dash or slash forms', () => {
    for (const satz of alleSaetze) {
      expect(satz, satz).toMatch(/[.?!]$/);
      expect(satz, satz).not.toMatch(/[—–]/);
      expect(satz, satz).not.toMatch(/\w\/\w/);
      expect(satz.length, satz).toBeLessThanOrEqual(EIGENE_MAX_LAENGE);
    }
  });

  it('never asks about wellbeing or symptoms (scope: only statements by the person)', () => {
    for (const satz of alleSaetze) expect(satz, satz).not.toMatch(/\b(haben Sie|sind Sie|wie geht es|seit wann|avez-vous|êtes-vous|comment allez|depuis quand)\b/i);
  });

  it('has unique page titles and addresses', () => {
    expect(new Set(SITUATIONEN.map((s) => s.slug)).size).toBe(SITUATIONEN.length);
    expect(new Set(SITUATIONEN.map((s) => s.seitentitel)).size).toBe(SITUATIONEN.length);
  });
});

describe('Sprechhilfe: conversation', () => {
  it('carries the card for the conversation partner with the evidence-based strategies, neutral across all forms of aphasia', () => {
    const t = KARTE_GEGENUEBER.text;
    for (const griff of [/Aphasie/, /langsam/, /Ja oder Nein/, /Zeit/]) expect(t).toMatch(griff);
    expect(t).not.toMatch(/Ich verstehe mehr, als ich sagen kann/);
    expect(t).not.toMatch(/[—–]/);
  });

  it('shows the scale without numbers, three levels from little to much', () => {
    expect(SKALA.map((s) => s.stufe)).toEqual([0, 1, 2]);
    for (const s of SKALA) expect(s.wort + s.text).not.toMatch(/\d/);
  });

  it('offers ten aids for misunderstandings, including checking understanding, each with its own symbol', () => {
    const texte = GESPRAECHSHILFE.map((s) => s.text);
    expect(texte).toContain('Ich verstehe nicht.');
    expect(texte).toContain('Das meine ich nicht.');
    expect(texte).toContain('Bitte schreiben Sie es auf.');
    const symbole = GESPRAECHSHILFE.map((s) => s.symbol).filter(Boolean);
    expect(symbole).toHaveLength(GESPRAECHSHILFE.length);
    expect(new Set(symbole).size).toBe(GESPRAECHSHILFE.length);
  });
});

describe('Sprechhilfe: own sentences and link', () => {
  it('trims whitespace and cuts to the maximum length', () => {
    expect(bereinigeSatz('  Ich   trinke\nnur Tee.  ')).toBe('Ich trinke nur Tee.');
    expect(bereinigeSatz('x'.repeat(500))).toHaveLength(EIGENE_MAX_LAENGE);
  });

  it('survives broken saved states', () => {
    expect(ladeEigene(null)).toEqual([]);
    expect(ladeEigene('kein json')).toEqual([]);
    expect(ladeEigene('{"a":1}')).toEqual([]);
    expect(ladeEigene('["Hallo.", 3, "", "  "]')).toEqual(['Hallo.']);
  });

  it('carries sentences with umlauts through the link without loss', () => {
    const saetze = ['Ich heiße Jürgen Müller.', 'Bitte nur stilles Wasser, kein Saft!', 'Größe 42 ß'];
    const kodiert = kodiereSaetze(saetze);
    expect(kodiert).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(dekodiereSaetze(kodiert)).toEqual(saetze);
    expect(dekodiereSaetze('%%%')).toEqual([]);
  });

  it('adopts without duplicates and never beyond the maximum number', () => {
    expect(fuegeHinzu(['A.'], ['A.', 'B.'])).toEqual(['A.', 'B.']);
    const voll = Array.from({ length: EIGENE_MAX_ANZAHL }, (_, i) => `Satz ${i}.`);
    expect(fuegeHinzu(voll, ['Neu.'])).toHaveLength(EIGENE_MAX_ANZAHL);
  });

  it('reports the origin of every shown sentence as a category, never the sentence', () => {
    const client = lies('src/lib/client/sprechhilfe.ts');
    expect(client).toContain("trackUmami('sprechhilfe-gross', { quelle: bereichsGruppe(quelleVon(von)), app: alsApp() })");
    const seiten = komponenten() + '\n' + lies('src/lib/sprechhilfe-bibliothek.ts');
    const bereiche = [...seiten.matchAll(/(?:data-sh-bereich="|bereich: ')([\w-]+)/g)].map((m) => m[1]);
    for (const b of ['dringend', 'gegenueber', 'gespraechshilfe', 'es-geht-um', 'skala', 'satzanfang', 'geschrieben', 'arzt', 'amt', 'einkauf', 'unterwegs']) expect(bereiche, b).toContain(b);
    expect(lies('src/lib/client/sprechhilfe-eigene-kacheln.ts')).toContain("art === 'satz' ? 'eigene' : 'foto'");
  });
});

describe('Sprechhilfe: import, change, undo', () => {
  it('reports shortened and surplus sentences in the link', () => {
    const lang = 'x'.repeat(EIGENE_MAX_LAENGE + 10);
    const viele = [lang, ...Array.from({ length: EIGENE_MAX_ANZAHL + 1 }, (_, i) => `S${i}.`)];
    const e = leseImport(kodiereSaetze(viele));
    expect(e.gesamt).toBe(EIGENE_MAX_ANZAHL + 2);
    expect(e.saetze).toHaveLength(EIGENE_MAX_ANZAHL);
    expect(e.gekuerzt).toBe(1);
    expect(leseImport('%%%')).toEqual({ saetze: [], gesamt: 0, gekuerzt: 0 });
  });

  it('counts on adoption what is not added', () => {
    const voll = Array.from({ length: EIGENE_MAX_ANZAHL - 1 }, (_, i) => `Satz ${i}.`);
    const b = fuegeHinzuMitBericht(voll, ['Satz 0.', 'Neu.', 'Noch einer.']);
    expect(b).toMatchObject({ uebernommen: 1, schonDa: 1, keinPlatz: 1 });
    expect(b.liste).toHaveLength(EIGENE_MAX_ANZAHL);
  });

  it('replaces a sentence, but never with a duplicate', () => {
    expect(ersetzeSatz(['A.', 'B.'], 0, ' Neu. ')).toEqual(['Neu.', 'B.']);
    expect(ersetzeSatz(['A.', 'B.'], 0, 'B.')).toBeNull();
    expect(ersetzeSatz(['A.'], 3, 'X.')).toBeNull();
  });

  it('puts a deleted sentence back in its place', () => {
    expect(setzeWiederEin(['A.', 'C.'], 'B.', 1)).toEqual(['A.', 'B.', 'C.']);
    expect(setzeWiederEin(['A.'], 'A.', 0)).toEqual(['A.']);
  });
});

describe('Sprechhilfe: writing', () => {
  it('writes from the board in lower case, capitalised at sentence start, without double spaces', () => {
    let t = '';
    for (const z of 'ich ') t = anhaengen(t, z);
    expect(t).toBe('Ich ');
    t = anhaengen(t, ' ');
    expect(t).toBe('Ich ');
    t = anhaengen(anhaengen(t, 'W'), 'o');
    expect(t).toBe('Ich wo');
    expect(anhaengen('Hallo. ', 'i')).toBe('Hallo. I');
    expect(anhaengen('x'.repeat(FELD_MAX_LAENGE), 'a')).toHaveLength(FELD_MAX_LAENGE);
  });

  it('deletes the last letter including umlauts', () => {
    expect(loescheLetztes('Gäste')).toBe('Gäst');
    expect(loescheLetztes('')).toBe('');
  });

  it('turns capitals into normal text without otherwise changing words', () => {
    expect(bereiteZumZeigen('  ICH   HABE DURST ')).toBe('Ich habe durst');
    expect(bereiteZumZeigen('ich möchte Tee')).toBe('Ich möchte Tee');
    expect(bereiteZumZeigen('   ')).toBe('');
    expect(bereiteZumZeigen('112')).toBe('112');
  });

  it('offers sentence starters whose completions each form a full sentence', () => {
    expect(SATZANFAENGE.length).toBeGreaterThanOrEqual(6);
    for (const a of SATZANFAENGE) {
      expect(a.ergaenzungen.length, a.label).toBeGreaterThanOrEqual(6);
      expect(a.ergaenzungen.length, a.label).toBeLessThanOrEqual(8);
      for (const e of a.ergaenzungen) expect(satzVon(a, e), a.label).toMatch(/^[A-ZÄÖÜ].*[.?]$/);
    }
  });
});

describe('Sprechhilfe: photos', () => {
  it('scales large photos down to the longest edge and leaves small ones untouched', () => {
    expect(skaliere(4000, 3000)).toEqual({ breite: FOTO_MAX_KANTE, hoehe: 900 });
    expect(skaliere(3000, 4000)).toEqual({ breite: 900, hoehe: FOTO_MAX_KANTE });
    expect(skaliere(800, 600)).toEqual({ breite: 800, hoehe: 600 });
    expect(skaliere(0, 0)).toEqual({ breite: 1, hoehe: 1 });
  });

  it('cleans the caption and limits the number', () => {
    expect(bereinigeFotoText('  Unser   Garten \n')).toBe('Unser Garten');
    expect(bereinigeFotoText('x'.repeat(300))).toHaveLength(200);
    expect(FOTO_MAX_ANZAHL).toBeGreaterThanOrEqual(10);
  });

  it('sends no photo into a link or to analytics', () => {
    const fotos = lies('src/lib/client/sprechhilfe-fotos.ts');
    expect(fotos).not.toMatch(/fetch\(|sendBeacon|XMLHttpRequest|navigator\.share|clipboard/);
    const aufrufe = [...fotos.matchAll(/trackUmami\(([^)]*\))/g)].map((m) => m[1]);
    expect(aufrufe).toEqual(["'sprechhilfe-foto-neu')"]);
    expect(fotos).not.toMatch(/kodiere/);
  });
});

describe('Sprechhilfe: voice', () => {
  const stimme = (lang: string, localService: boolean) => ({ lang, localService, name: `${lang}-${localService}` });

  it('uses only voices on the device, never one over the network', () => {
    expect(waehleStimme([stimme('de-DE', false)])).toBeNull();
    expect(waehleStimme([stimme('en-US', true), stimme('de-DE', false)])).toBeNull();
    expect(waehleStimme([])).toBeNull();
  });

  it('prefers de-DE over other German voices and knows the Android spelling', () => {
    expect(waehleStimme([stimme('de-AT', true), stimme('de-DE', true)])?.lang).toBe('de-DE');
    expect(waehleStimme([stimme('de_DE', true)])?.lang).toBe('de_DE');
    expect(waehleStimme([stimme('de-CH', true)])?.lang).toBe('de-CH');
  });

  it('hides Apple’s novelty voices, including those with German names', () => {
    const stimmen = ['Samantha', 'Bahh', 'Boing', 'Cellos', 'Zarvox', 'Gute Neuigkeiten', 'Spaßvogel'].map((name) => ({ lang: 'en-US', localService: true, name }));
    expect(lokaleStimmen(stimmen, 'en').map((x) => x.name)).toEqual(['Samantha']);
  });

  it('takes the chosen voice, falls back without it and leaves out synthetic voices', () => {
    const mit = (voiceURI: string, lang = 'de-DE', localService = true) => ({ voiceURI, lang, localService });
    const alle = [mit('com.apple.eloquence.de-DE.Eddy'), mit('anna'), mit('petra'), mit('netz', 'de-DE', false)];
    expect(lokaleStimmen(alle).map((s) => s.voiceURI)).toEqual(['anna', 'petra']);
    expect(waehleStimme(alle, 'de', 'petra')?.voiceURI).toBe('petra');
    expect(waehleStimme(alle, 'de', 'netz')?.voiceURI).toBe('anna');
    expect(lokaleStimmen([alle[0]])).toHaveLength(1);
    const chrome = ['Anna', 'Eddy (Deutsch (Deutschland))'].map((name) => ({ ...mit(name), name }));
    expect(lokaleStimmen(chrome).map((s) => s.name)).toEqual(['Anna']);
  });

  it('knows three speeds and falls back to normal on nonsense', () => {
    expect(TEMPO.normal).toBe(0.85);
    expect(tempoName('langsam')).toBe('langsam');
    expect(tempoName('wuppdich')).toBe('normal');
    expect(tempoName(null)).toBe('normal');
  });

  it('speaks only with the device voice (no call without a chosen voice)', () => {
    const quelle = lies('src/lib/client/sprechhilfe-sprechen.ts');
    expect(quelle).toContain('waehleStimme');
    expect(quelle).toContain('return wahl ? ansage(text, wahl) : false');
    expect(quelle).toContain('aeusserung.voice = wahl');
  });
});

describe('Sprechhilfe: further languages', () => {
  const d = sprechhilfe('de');
  const andere = SPRACHEN.filter((s) => s !== 'de');

  it.each(andere)('has as many entries in every list as the German version (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    for (const k of ['antworten', 'tafel', 'esGehtUm', 'gespraechshilfe', 'skala', 'situationen', 'satzanfaenge'] as const) {
      expect(f[k].length, k).toBe(d[k].length);
    }
    f.situationen.forEach((s, i) => {
      expect(s.art).toBe(d.situationen[i].art);
      expect(s.saetze.length, s.slug).toBe(d.situationen[i].saetze.length);
      expect(s.felder.length, s.slug).toBe(d.situationen[i].felder.length);
    });
    const ohneMehrzahl = (o: object) => Object.keys(o).filter((k) => !['saetzeEinige', 'fotosEinige'].includes(k));
    expect(ohneMehrzahl(f.client)).toEqual(ohneMehrzahl(d.client));
  });

  it.each(andere)('keeps the placeholders of every message (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    const platzhalter = (t: string) => [...t.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort();
    for (const [k, v] of Object.entries(d.client)) expect(platzhalter(f.client[k as keyof typeof f.client] ?? ''), k).toEqual(platzhalter(v));
  });

  it.each(andere)('contains no German word, no dash and no gender-marking characters (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    const { reiter, situationen, ...alle } = f;
    const rest = Object.fromEntries(Object.entries(alle).filter(([k]) => !['buchstaben', 'url', 'basis', 'pfade'].includes(k)));
    const texte = JSON.stringify([rest, situationen, reiter]);
    expect(texte).not.toMatch(sprache === 'sv' ? /[üÜß—–]/ : /[äöüÄÖÜß—–]/);
    expect(texte).not.toMatch(/\w[·]\w|\(e\)/);
  });

  it('uses only local voices for French, fr-CH before fr-FR', () => {
    const stimme = (lang: string, localService = true) => ({ lang, localService });
    expect(waehleStimme([stimme('fr-FR'), stimme('fr_CH')], 'fr')?.lang).toBe('fr_CH');
    expect(waehleStimme([stimme('fr-CA'), stimme('fr-FR')], 'fr')?.lang).toBe('fr-CA');
    expect(waehleStimme([stimme('fr-CA')], 'fr')?.lang).toBe('fr-CA');
    expect(waehleStimme([stimme('fr-FR', false), stimme('de-DE')], 'fr')).toBeNull();
  });
});

describe('Sprechhilfe: offline', () => {
  it.each(SPRACHEN)('keeps every page available offline and stays within its own area (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    const seiten = offlineSeiten(sprache);
    for (const pfad of [...Object.values(f.pfade), f.pfade.tafel]) {
      expect(seiten, pfad).toContain(pfad);
    }
    const m = manifest(sprache);
    expect(m.scope).toBe(f.basis);
    expect(m.start_url.startsWith(f.basis)).toBe(true);
    expect(m.lang).toBe(sprache);
    const worker = workerQuelle(sprache);
    expect(worker).toContain(`const BASIS = "${f.basis}";`);
    expect(worker).toContain('url.pathname.startsWith(BASIS)');
    expect(worker).toMatch(/const WARTEZEIT = \d+;/);
    expect(() => new Function(worker)).not.toThrow();
  });

  it('gives each area a cache name that the other worker does not delete', () => {
    const praefix = SPRACHEN.map((s) => workerQuelle(s).match(/const PRAEFIX = "([^"]+)"/)![1]);
    for (const a of praefix) expect(praefix.filter((b) => b.startsWith(a)), a).toEqual([a]);
    // The loaded voice survives every new worker.
    for (const a of praefix) expect('sh-stimmen-'.startsWith(a), a).toBe(false);
  });
});

// Own preview image when sharing (Marc, 04.12.2026): Sprechhilfe is passed on via WhatsApp and mail to groups
// and associations; on a phone every page shows the same sentence from the start page.
describe('Sprechhilfe preview image', () => {
  it.each(SPRACHEN)('delivers texts and image in its own language when shared (%s)', async (sprache) => {
    const f = sprechhilfe(sprache);
    const { bild } = vorschaubild(sprache);
    const html = readFileSync(resolve(wurzel, 'dist', f.pfade.tafel.slice(1), 'index.html'), 'utf8');
    const meta = (name: string) => html.match(new RegExp(`<meta (?:property|name)="${name}" content="([^"]*)"`))?.[1];
    expect(meta('og:title')).toBe(f.vorschaubild.ogTitel);
    expect(meta('og:description')).toBe(f.vorschaubild.ogBeschreibung);
    expect(meta('og:image')).toBe(`https://tapforwords.app${bild}`);
    expect(meta('twitter:image')).toBe(meta('og:image'));
    expect(meta('og:image:alt')).toContain(f.vorschaubild.fuss);
    const { width, height } = await sharp(resolve(wurzel, 'public', bild.split('?')[0].slice(1))).metadata();
    expect([width, height]).toEqual([1200, 630]);
  });

  it.each(SPRACHEN)('has an image and a sentence from the page for every page (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    const { bild, alt } = vorschaubild(sprache);
    expect(existsSync(resolve(wurzel, 'public', bild.split('?')[0].replace(/^\//, ''))), bild).toBe(true);
    expect(alt).not.toContain('{satz}');
    for (const s of f.situationen) expect([...s.saetze, ...s.felder].map((x) => x.text), s.slug).toContain(s.bildSatz);
  });
});

// Package “within reach” (Marc, 04.12.2026): Whoever does not have Sprechhilfe on the home screen will not find it
// in an emergency and, on the iPhone, loses their own sentences after seven days.
describe('Sprechhilfe on the home screen', () => {
  const IPHONE_SAFARI = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
  const ANDROID_CHROME = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
  const INSTAGRAM = `${IPHONE_SAFARI} Instagram 350.0.0`;
  const ANDROID_WEBVIEW = 'Mozilla/5.0 (Linux; Android 14; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36';
  const COMPUTER = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

  it('names the path of the detected device for further voices', () => {
    const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15';
    expect(stimmenGeraet(IPHONE_SAFARI)).toBe('iphone');
    expect(stimmenGeraet(ANDROID_CHROME)).toBe('android');
    expect(stimmenGeraet(MAC)).toBe('mac');
    expect(stimmenGeraet(MAC, true)).toBe('iphone');
    expect(stimmenGeraet(COMPUTER)).toBe('windows');
    expect(stimmenGeraet('Mozilla/5.0 (X11; Linux x86_64)')).toBeNull();
  });

  it('shows exactly one path per device and nothing in the installed app', () => {
    const ohne = { alsApp: false, angebot: false };
    expect(installWeg(IPHONE_SAFARI, ohne)).toBe('iphone');
    expect(installWeg(ANDROID_CHROME, ohne)).toBe('android');
    expect(installWeg(ANDROID_CHROME, { alsApp: false, angebot: true })).toBe('knopf');
    expect(installWeg(INSTAGRAM, ohne)).toBe('app');
    expect(installWeg(ANDROID_WEBVIEW, ohne)).toBe('app');
    expect(installWeg(COMPUTER, ohne)).toBe('computer');
    expect(installWeg(IPHONE_SAFARI, { alsApp: true, angebot: false })).toBeNull();
    expect(installWeg(COMPUTER, { alsApp: false, angebot: false, touchMac: true })).toBe('iphone');
    expect(installWeg(ANDROID_CHROME, { alsApp: false, angebot: false, touchMac: true })).toBe('android');
  });

  it.each(SPRACHEN)('has its own app icon in the manifest instead of the Navigator compass (%s)', (sprache) => {
    for (const i of manifest(sprache).icons) {
      expect(i.src).toMatch(/^\/sprechhilfe-bilder\/app-icon-/);
      expect(existsSync(resolve(wurzel, 'public', i.src.slice(1))), i.src).toBe(true);
    }
  });

  it.each(SPRACHEN)('shows three own screenshots in the stated size when installing (%s)', async (sprache) => {
    const { screenshots } = manifest(sprache);
    expect(screenshots).toHaveLength(3);
    for (const b of screenshots) {
      expect(b.src).toContain(`/bildschirme/${sprache}-`);
      const { width, height } = await sharp(resolve(wurzel, 'public', b.src.slice(1))).metadata();
      expect(`${width}x${height}`, b.src).toBe(b.sizes);
    }
  });

  it.each(SPRACHEN)('offers shortcuts within its own area in the manifest, with icon (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    const m = manifest(sprache);
    expect(m.shortcuts.map((k) => k.name)).toEqual([f.schreibseite.nachrichtSchreiben]);
    for (const k of m.shortcuts) {
      expect(k.url.startsWith(m.scope), k.url).toBe(true);
      for (const i of k.icons) expect(existsSync(resolve(wurzel, 'public', i.src.replace(/^\//, ''))), i.src).toBe(true);
    }
  });

  it('restores sentences and photos from a backup and takes only what Sprechhilfe creates itself', () => {
    const foto = { id: 'a1', text: '  Meine   Tochter ', erstellt: 1, bild: 'data:image/jpeg;base64,/9j/4AAQ' };
    const datei = JSON.stringify(baueSicherung(['Ich heiße Marc.', 'Ich heiße Marc.'], [foto]));
    expect(leseSicherung(datei)).toEqual({ saetze: ['Ich heiße Marc.', 'Ich heiße Marc.'], fotos: [{ ...foto, text: 'Meine Tochter' }], ordnung: {} });

    expect(leseSicherung('kein JSON')).toBeNull();
    expect(leseSicherung(JSON.stringify({ art: 'etwas anderes', version: 1 }))).toBeNull();
    expect(leseSicherung(JSON.stringify({ art: SICHERUNG_ART, version: 2 }))).toBeNull();

    const fremd = [
      { ...foto, bild: 'https://example.org/bild.jpg' },
      { ...foto, bild: 'data:image/svg+xml;base64,PHN2Zz4=' },
      { ...foto, id: '' },
      { ...foto, erstellt: 'gestern' },
    ];
    const zuViel = Array.from({ length: EIGENE_MAX_ANZAHL + 5 }, (_, i) => `Satz ${i}.`);
    const gelesen = leseSicherung(JSON.stringify({ ...baueSicherung(zuViel, []), fotos: fremd }))!;
    expect(gelesen.fotos).toEqual([]);
    expect(gelesen.saetze).toHaveLength(EIGENE_MAX_ANZAHL);
  });

  it('carries order and hiding along, reads old files without order and skips broken ones', () => {
    const ordnung = { arzt: { r: ['rezept', 'ausweis'], aus: ['langsamer'] } };
    expect(leseSicherung(JSON.stringify(baueSicherung([], [], ordnung)))!.ordnung).toEqual({
      arzt: { r: ['rezept-neu', 'ausweis'], aus: ['arzt-langsamer'] },
    });
    const alt = { art: SICHERUNG_ART, version: 1, erstellt: '2026-12-01', saetze: ['A.'], fotos: [] };
    expect(leseSicherung(JSON.stringify(alt))).toEqual({ saetze: ['A.'], fotos: [], ordnung: {} });
    for (const kaputt of [null, 'x', [], { arzt: 3 }]) {
      expect(leseSicherung(JSON.stringify({ ...alt, ordnung: kaputt }))).toEqual({ saetze: ['A.'], fotos: [], ordnung: {} });
    }
    const kacheln = { 't:hilfe': { w: 'Notfall', s: 'Bitte helfen!', b: 'schmerz' } };
    expect(leseSicherung(JSON.stringify(baueSicherung([], [], {}, new Date(), undefined, {}, kacheln)))?.kacheln).toEqual(kacheln);
  });

  it.each(SPRACHEN)('has a lock screen with the card with three requests, each with a pictogram (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    expect(existsSync(resolve(wurzel, 'public', ausweisBild(sprache).src.split('?')[0].replace(/^\//, '')))).toBe(true);
    expect(f.karte.hinweise).toHaveLength(3);
  });
});

describe.skipIf(!existsSync(resolve(dist, 'index.html')))('Sprechhilfe in the build', () => {
  const seite = (pfad: string) => readFileSync(resolve(dist, pfad.replace(/^\//, ''), 'index.html'), 'utf8');
  const pfadeVon = (sprache: Sprache) => {
    const f = sprechhilfe(sprache);
    return [f.pfade.tafel, f.pfade.schreiben];
  };

  it.each(SPRACHEN)('links unambiguously between website, app pages and tool (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    const w = weltTexte(sprache);
    const ueber = seite(w.pfade.ueber);
    const info = seite(f.pfade.info);
    const hintergrund = seite(w.pfade.forschung);
    expect(ueber).toContain(`href="${w.pfade.forschung}"`);
    expect(seite(f.pfade.fachkraefte)).toContain(`href="${f.pfade.forschung}"`);
    expect(info).not.toContain(`href="${f.pfade.forschung}"`);
    expect(seite(f.pfade.technik)).toContain(`href="${f.pfade.lizenzen}"`);
    expect(info).not.toContain('eSpeak NG');
    expect(seite(f.pfade.lizenzen)).toContain('eSpeak NG');
    expect(hintergrund).toContain(`href="${f.basis}"`);
  });

  it.each(SPRACHEN)('keeps the app pages out of the index and the website pages in it (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    const w = weltTexte(sprache);
    for (const pfad of [f.pfade.info, f.pfade.fachkraefte, f.pfade.grundlagen, f.pfade.forschung, f.pfade.einsatz, f.pfade.technik, f.pfade.entstehung, f.pfade.kontakt, f.pfade.rueckmeldung]) {
      expect(seite(pfad), pfad).toContain('content="noindex, follow"');
    }
    for (const pfad of [w.pfade.ueber, w.pfade.forschung, w.pfade.kontakt]) {
      expect(seite(pfad), pfad).not.toContain('noindex');
      expect(seite(pfad), pfad).toContain('hreflang="x-default"');
    }
  });

  it.each(SPRACHEN)('redirects removed pages (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    const regeln = readFileSync(resolve(process.cwd(), 'public/_redirects'), 'utf8').split('\n');
    const ziele: [string, string][] = [
      ...['conversation', 'ask', 'topic', 'how-much', ...sprechhilfe('en').situationen.map((o) => o.slug)].map((x): [string, string] => [x, f.pfade.schreiben]),
      ['help/print', f.pfade.hilfe],
      ['help/display', f.pfade.hilfe],
      ['poster', f.basis],
    ];
    for (const [alt, nach] of ziele) {
      expect(regeln, alt).toContain(`${f.basis}${alt}/ ${nach} 301`);
      expect(existsSync(resolve(dist, `${f.basis}${alt}`.slice(1), 'index.html')), alt).toBe(false);
    }
  });

  it.each(SPRACHEN)('redirects the former help pages (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    const regeln = readFileSync(resolve(process.cwd(), 'public/_redirects'), 'utf8').split('\n');
    const alt = `${f.basis}help/information/`;
    for (const [von, nach] of [[alt, f.pfade.hilfe], [`${f.basis}help/how-to/`, f.pfade.hilfe], [`${f.basis}help/how-it-works/`, f.basis], [`${f.basis}help/board/`, f.pfade.hilfe], [`${f.basis}help/tile-size/`, f.basis]]) {
      expect(regeln).toContain(`${von} ${nach} 301`);
      expect(regeln).toContain(`${von.slice(0, -1)} ${nach} 301`);
    }
    expect(regeln.filter((r) => /\/help\/(information|how-to|how-it-works|board|tile-size)/.test(r.split(' ')[1] ?? ''))).toEqual([]);
    for (const weg of ['help/board', 'help/tile-size']) expect(existsSync(resolve(dist, `${f.basis}${weg}`.slice(1), 'index.html')), weg).toBe(false);
    for (const pfad of offlineSeiten(sprache)) expect(existsSync(resolve(dist, `.${pfad}index.html`)), pfad).toBe(true);
    expect(offlineSeiten(sprache)).not.toContain(alt);
    expect(offlineSeiten(sprache)).toEqual(expect.arrayContaining([f.pfade.info, f.pfade.fachkraefte, f.pfade.grundlagen, f.pfade.forschung, f.pfade.einsatz, f.pfade.technik, f.pfade.entstehung, f.pfade.kontakt]));
  });

  it.each(SPRACHEN)('shows the three answers only on the start page (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    const tafeln = new Set([f.pfade.tafel]);
    for (const pfad of pfadeVon(sprache)) expect(seite(pfad).includes('class="sh-jn"'), pfad).toBe(tafeln.has(pfad));
    for (const a of f.antworten) expect(seite(f.pfade.tafel)).toContain(`data-satz="${a.text}"`);
  });

  it('redirects the former /sprechhilfe/ and /en/ addresses with 301', () => {
    const regeln = readFileSync(resolve(dist, '_redirects'), 'utf8');
    expect(regeln).toContain('/en/* /:splat 301');
    expect(regeln).toContain('/sprechhilfe/* /de/:splat 301');
    expect(regeln).toContain('/fr/aide-a-la-communication/* /fr/:splat 301');
  });

  it.each(SPRACHEN)('shows the footer bar only on the board and no Navigator header (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    for (const pfad of pfadeVon(sprache)) {
      const html = seite(pfad);
      const aktionen = html.match(/<nav\b[^>]*class="[^"]*\bsh-aktionen\b[^"]*"[\s\S]*?<\/nav>/)?.[0] ?? '';
      expect(html, pfad).not.toContain('class="sh-reiter"');
      if (pfad === f.pfade.tafel) {
        expect([...aktionen.matchAll(/<a href="([^"]+)"/g)].map((m) => m[1]), pfad).toEqual([f.pfade.schreiben, f.pfade.zeichnen]);
        expect(html, pfad).toMatch(new RegExp(`<header[^>]*sh-leiste[\\s\\S]*?<a[^>]*href="${f.pfade.hilfe}"[^>]*data-sh-einstellungen-link[\\s\\S]*?</header>`));
        // “Neue Kachel” has been in tile management since 21.12.2026, no longer in the bar.
        expect(aktionen, pfad).not.toContain('data-sh-kachel-neu');
        expect(html, pfad).toMatch(/<button[^>]*sh-anordnen-neu[^>]*data-sh-kachel-neu[^>]*hidden/);
        expect(html, pfad).toMatch(/<button[^>]*data-sh-gross-bearbeiten[^>]*hidden/);
      } else {
        expect(aktionen, pfad).toBe('');
        expect(html, pfad).not.toContain('data-sh-gross-bearbeiten');
      }
      const karteLink = html.match(/<a[^>]*data-sh-gross-karte-bearbeiten[^>]*>/)?.[0];
      if (pfad === f.pfade.tafel || pfad === f.pfade.karte) {
        // From the board to the card page (edit, lock screen, print), from the card page straight into the form.
        expect(karteLink, pfad).toContain(`href="${pfad === f.pfade.tafel ? f.pfade.karte : f.pfade.karteBearbeiten}"`);
        expect(karteLink, pfad).toContain('hidden');
      } else expect(karteLink, pfad).toBeUndefined();
      expect(html, pfad).not.toContain('id="werkzeugzeile"');
      expect(html, pfad).toContain(`href="${f.basis}manifest.webmanifest"`);
      expect(html, pfad).toContain('<link rel="apple-touch-icon" href="/sprechhilfe-bilder/app-icon-180.png"');
      expect(html, pfad).toContain(`<meta name="apple-mobile-web-app-title" content="${f.appKurzname}"`);
      expect(html, pfad).toContain('<meta name="theme-color" content="#F2F2F7"');
      // No install prompt from Chrome on the first visit (Marc, 05.12.2026): intercepted before the first module.
      const kopf = html.slice(0, html.indexOf('</head>'));
      expect(kopf, pfad).toContain('beforeinstallprompt');
      expect(kopf.indexOf('beforeinstallprompt'), pfad).toBeLessThan(kopf.search(/<script type="module"/) === -1 ? Infinity : kopf.search(/<script type="module"/));
      expect(html, pfad).toContain(`<html lang="${sprache}"`);
    }
  });

  // On 05.12.2026 the lock screen image was missing offline: it lay outside the tiles and not in the worker's precache.
  it.each(SPRACHEN)('has every image of the offline pages in the worker’s precache (%s)', (sprache) => {
    const vorrat = new Set(offlineBilder(sprache));
    for (const pfad of offlineSeiten(sprache)) {
      const bilder = [...seite(pfad).matchAll(/<img[^>]*\ssrc="(\/sprechhilfe-bilder\/[^"]+)"/g)].map((m) => m[1].replace(/&amp;/g, '&'));
      expect(bilder.filter((b) => !vorrat.has(b)), pfad).toEqual([]);
    }
  });

  it.each(SPRACHEN)('does not lead out of the tool from the bar (Marc, 02.12.2026) (%s)', (sprache) => {
    const { basis, pfade } = sprechhilfe(sprache);
    for (const pfad of [...pfadeVon(sprache), pfade.karte, pfade.ton, pfade.info]) {
      const leiste = seite(pfad).match(/<header\b[^>]*class="[^"]*\bsh-leiste\b[^"]*"[\s\S]*?<\/header>/)?.[0] ?? '';
      const ziele = [...leiste.matchAll(/<a href="([^"]+)"/g)].map((m) => m[1]);
      if ([pfade.karte, pfade.ton, pfade.info].includes(pfad)) expect(ziele.length, pfad).toBeGreaterThan(0);
      for (const ziel of ziele) expect(ziel.startsWith(basis), `${pfad} ${ziel}`).toBe(true);
    }
  });

  it('uses the ClientRouter and intercepts HTML fetches in the offline worker', () => {
    for (const pfad of SPRACHEN.flatMap(pfadeVon)) expect(seite(pfad), pfad).toContain('astro-view-transitions-enabled');
    const sw = workerQuelle('de');
    expect(sw).toContain("accept')?.includes('text/html')");
  });

  it('connects all versions reciprocally via hreflang', () => {
    const schluessel = ['tafel', 'schreiben', 'hilfe', 'fachkraefte', 'grundlagen', 'einsatz', 'technik', 'entstehung', 'forschung', 'kontakt', 'ton', 'stimme', 'tonhilfe', 'install', 'sicherung', 'wortFinden', 'info', 'geschichte', 'lizenzen', 'rueckmeldung', 'ausweis'] as const;
    for (const k of schluessel) {
      const paar = hreflangPaar(k);
      for (const { href } of paar) {
        const html = seite(new URL(href).pathname);
        for (const p of paar) expect(html, href).toContain(`hreflang="${p.hreflang}" href="${p.href}"`);
      }
    }
  });

  it('names start, about and research with UK/AAC in every language, unique and indexable', () => {
    const KUERZEL: Record<Sprache, string> = { de: 'Unterstützt|UK', en: 'AAC', fr: 'CAA', it: 'CAA', es: 'CAA', pt: 'CAA', nl: 'OC', sv: 'AKK', pl: 'AAC' };
    const titel: string[] = [];
    const beschreibungen: string[] = [];
    for (const sprache of SPRACHEN) {
      const basis = sprechhilfe(sprache).pfade.tafel;
      for (const pfad of [basis, `${basis}about/`, `${basis}background/`]) {
        const html = seite(pfad);
        const t = html.match(/<title>([^<]*)<\/title>/)![1]!;
        const d = html.match(/<meta name="description" content="([^"]*)"/)![1]!;
        expect(`${t} ${d}`, pfad).toMatch(new RegExp(KUERZEL[sprache]));
        expect(t, pfad).toContain('Tap for Words');
        expect(d, pfad).not.toContain('…');
        expect(html, pfad).toContain(`<link rel="canonical" href="https://tapforwords.app${pfad}"`);
        expect(html, pfad).not.toContain('noindex');
        titel.push(t);
        beschreibungen.push(d);
      }
    }
    expect(new Set(titel).size).toBe(titel.length);
    expect(new Set(beschreibungen).size).toBe(beschreibungen.length);
  });

  it('keeps app views out of search and sitemap, but not the landing pages', () => {
    const sitemap = readFileSync(resolve(dist, 'sitemap-0.xml'), 'utf8');
    for (const sprache of SPRACHEN) {
      const basis = sprechhilfe(sprache).pfade.tafel;
      for (const [ansicht, indexiert] of [['', true], ['about/', true], ['background/', true], ['contact/', true], ['write/', false], ['my-card/', false], ['aphasia-card/', false], ['help/', false]] as const) {
        const pfad = `${basis}${ansicht}`;
        expect(seite(pfad).includes('content="noindex'), pfad).toBe(!indexiert);
        expect(sitemap.includes(`<loc>https://tapforwords.app${pfad}</loc>`), pfad).toBe(indexiert);
      }
    }
  });

  it.each(SPRACHEN)('shows the UK/AAC subtitle only on the communication screen (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    const zeile = `class="sh-unterzeile"`;
    const start = seite(f.pfade.tafel);
    expect(start).toMatch(new RegExp(`</h1>[\\s\\S]*?</header>\\s*<p class="sh-unterzeile"[^>]*>`));
    expect(start).toContain(`>${f.tafelseite.untertitel}</p>`);
    expect(start.split(zeile)).toHaveLength(2);
    expect(start.split('<h1')).toHaveLength(2);
    for (const pfad of [f.pfade.schreiben, f.pfade.hilfe, f.pfade.karte, f.pfade.karteBearbeiten, f.pfade.ausweis, f.pfade.info]) expect(seite(pfad), pfad).not.toContain(zeile);
  });

  it.each(SPRACHEN)('invites speech therapists and AAC professionals on “Research & design” (%s)', (sprache) => {
    const html = seite(`${sprechhilfe(sprache).pfade.tafel}background/`);
    const abschnitt = html.match(/<section class="uh-austausch"[\s\S]*?<\/section>/)![0];
    for (const text of [hintergrundTexte(sprache).austauschTitel, ...WEB_TEXTE[sprache].forschung.austausch, hintergrundTexte(sprache).kontaktLink]) expect(abschnitt).toContain(text);
    expect(abschnitt).toContain(`href="${weltTexte(sprache).pfade.kontakt}"`);
  });

  it('keeps the English start page title', () => {
    expect(seite('/')).toContain('<title>Free AAC App for Aphasia | Tap for Words</title>');
  });

  it('points to no German content in the French settings, only to legal pages with a note', () => {
    const f = sprechhilfe('fr');
    // The companion column on desktop deliberately links the other languages; it has its own test.
    const inhalt = [f.pfade.hilfe, f.pfade.rueckmeldung, f.pfade.info]
      .map((p) =>
        seite(p)
          .match(/<main[\s\S]*<\/main>/)![0]
          .replace(/<header class="sh-welt-kopf[\s\S]*?<\/header>/, '')
          .replace(/<aside class="sh-spalte"[\s\S]*?<\/aside>/, '')
          .replace(/<footer class="sh-welt-fuss[\s\S]*?<\/footer>/, ''),
      )
      .join('');
    const hinaus = [...inhalt.matchAll(/<a href="([^"#]+)[^"]*"/g)].map((m) => m[1]).filter((z) => z.startsWith('/') && !z.startsWith(f.basis) && !SPRACHEN.some((s) => [sprechhilfe(s).pfade.hilfe, sprechhilfe(s).pfade.rueckmeldung, sprechhilfe(s).pfade.info].includes(z)));
    // Privacy policy and legal notice have also been available in French since 10.12.2026.
    expect(hinaus).toEqual([]);
    expect(inhalt).toContain('href="/fr/privacy/"');
    expect(inhalt).toContain('href="/fr/legal-notice/"');
    expect(inhalt).not.toContain('(en anglais)');
    expect(inhalt).toContain(`href="${f.pfade.rueckmeldung}"`);
  });

  // Marc, 08.12.2026: The companion column on desktop answers what professionals want to know first.
  it.each(SPRACHEN)('names purpose, features and QR code in the companion column (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    const spalte = seite(f.pfade.tafel).match(/<aside class="sh-spalte"[\s\S]*?<\/aside>/)![0];
    for (const text of [f.desktop.titel, ...f.desktop.merkmale.split(' · ')]) expect(spalte).toContain(text);
    expect(spalte).toContain(f.desktop.beschreibung);
    expect(spalte.indexOf(f.desktop.aac)).toBeGreaterThan(spalte.indexOf(f.desktop.beschreibung));
    expect(spalte.indexOf(f.desktop.aac)).toBeLessThan(spalte.indexOf('sh-spalte-ausprobieren'));
    expect(spalte).toContain('data-sh-kopieren');
  });

  // Marc, 05.12.2026: “Ausweis und Druckvorlagen” hidden until the visitor test, the page stays. The backup is back since 07.12.2026 (Marc).
  // Marc, 08.12.2026: two groups following the sketch, the home screen is one row; without dock and gear.
  it.each(SPRACHEN)('leads from the settings into exactly these subpages and back (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    const uebersicht = seite(f.pfade.hilfe);
    const alleWege = [...uebersicht.matchAll(/<a href="([^"]+)" class="sh-einstieg sh-weg-link[^"]*"/g)].map((m) => m[1]);
    const wege = alleWege;
    // Seven entries; “Meine Kacheln” opens the board’s tile management, the card is on the board, board printing under “Meine Daten”, installing under “Hilfe”.
    expect(wege).toEqual([`${f.pfade.tafel}#kacheln-anordnen`, f.pfade.ton, f.pfade.sprache, f.pfade.darstellung, f.pfade.sicherung, f.pfade.anleitung, f.pfade.info]);
    for (const pfad of wege.slice(1)) expect(seite(pfad), pfad).toContain(`href="${f.pfade.hilfe}" class="sh-zurueck"`);
    const infoWege = [...seite(f.pfade.info).matchAll(/<a href="([^"]+)" class="sh-einstieg sh-weg-link[^"]*"/g)].map((m) => m[1]);
    expect(infoWege.slice(0, 3)).toEqual([f.pfade.rueckmeldung, f.pfade.geschichte, f.pfade.fachkraefte]);
    for (const pfad of infoWege.slice(0, 3)) expect(seite(pfad), pfad).toContain(`href="${f.pfade.info}" class="sh-zurueck"`);
    const hilfeWege = [...seite(f.pfade.anleitung).matchAll(/<a href="([^"]+)" class="sh-einstieg sh-weg-link[^"]*"/g)].map((m) => m[1]);
    expect(hilfeWege).toEqual([f.pfade.hilfeKacheln, f.pfade.hilfeEigene, f.pfade.hilfeAnordnen, f.pfade.hilfeSchreiben, f.pfade.hilfeZeichnen, f.pfade.wortFinden, f.pfade.hilfeKarte, f.pfade.tonhilfe, f.pfade.install, f.pfade.angehoerige]);
    for (const pfad of hilfeWege.filter((w) => w !== f.pfade.tonhilfe)) expect(seite(pfad), pfad).toContain(`href="${f.pfade.anleitung}" class="sh-zurueck"`);
    // “Kein Ton?” has three origins: without history to the sound page, otherwise back to where one came from.
    const tonZurueck = seite(f.pfade.tonhilfe).match(/<a href="([^"]+)" class="sh-zurueck"[^>]*data-sh-zurueck-auch="([^"]*)"/)!;
    expect(tonZurueck[1]).toBe(f.pfade.ton);
    expect(JSON.parse(tonZurueck[2]!.replaceAll('&quot;', '"'))).toEqual([f.pfade.stimme, f.pfade.anleitung]);
    expect(seite(f.pfade.tafelDrucken)).toContain(`href="${f.pfade.sicherung}" class="sh-zurueck"`);
    expect(seite(f.pfade.karte)).toContain(`href="${f.pfade.tafel}" class="sh-zurueck"`);
    const fachWege = [...seite(f.pfade.fachkraefte).matchAll(/<a href="([^"]+)" class="sh-einstieg sh-weg-link[^"]*"/g)].map((m) => m[1]);
    expect(fachWege).toEqual([f.pfade.grundlagen, f.pfade.forschung, f.pfade.einsatz, f.pfade.technik, f.pfade.entstehung, f.pfade.kontakt]);
    for (const pfad of fachWege) expect(seite(pfad), pfad).toContain(`href="${f.pfade.fachkraefte}" class="sh-zurueck"`);
    expect(seite(f.pfade.lizenzen)).toContain(`href="${f.pfade.technik}" class="sh-zurueck"`);
    expect(uebersicht).not.toContain('class="sh-reiter"');
    expect(uebersicht).toContain(`href="${f.pfade.tafel}" class="sh-zurueck"`);
    expect(uebersicht).not.toContain('class="sh-zahnrad"');
    for (const pfad of [...wege.slice(1), f.pfade.karte, f.pfade.tafelDrucken, f.pfade.install, f.pfade.fachkraefte, f.pfade.wortFinden, f.pfade.tonhilfe, f.pfade.kontakt]) {
      expect(seite(pfad), pfad).not.toContain('class="sh-reiter"');
      expect(seite(pfad), pfad).not.toContain('class="sh-zahnrad"');
    }
    expect(uebersicht).not.toContain('data-sh-install-direkt');
    expect(seite(f.pfade.install)).toContain('data-sh-install-knopf');
    // Marc, 08.12.2026: The lock screen belongs to the aphasia card, “Zurück” leads there.
    expect(seite(f.pfade.ausweis)).toContain(`href="${f.pfade.karte}" class="sh-zurueck"`);
  });

  // 08.12.2026: the same image and word does the same everywhere; folders carry an arrow.
  it.each(SPRACHEN)('opens the aphasia card with its tile on every page and marks folders (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    for (const pfad of [f.pfade.tafel, f.pfade.schreiben]) {
      const html = seite(pfad);
      const kacheln = [...html.matchAll(/<(?:button|a)[^>]*class="(?:sh-kachel|sh-ausweis-banner)[^"]*"[^>]*>(?:(?!<\/(?:button|a)>)[\s\S])*ausweis[\s\S]*?<\/(?:button|a)>/g)];
      for (const [kachel] of kacheln) expect(kachel, pfad).toContain('data-sh-karte');
      if (kacheln.length) expect(html, pfad).toContain('data-sh-gross-karte');
    }
    expect(seite(f.pfade.tafel)).not.toContain('class="sh-ordnerzeichen"');
  });

  it.each(SPRACHEN)('separates sound, voice choice and sound help onto own pages (%s)', (sprache) => {
    const f = sprechhilfe(sprache);
    expect(seite(f.pfade.tonhilfe), f.pfade.stimme).toContain(`href="${f.pfade.stimme}"`);
    expect(seite(f.pfade.stimme), f.pfade.stimme).toContain(`href="${f.pfade.ton}" class="sh-zurueck"`);
    expect(seite(f.pfade.ton), f.pfade.ton).toContain(`href="${f.pfade.stimme}"`);
    expect(seite(f.pfade.stimme), f.pfade.stimme).toContain(`href="${f.pfade.stimmenNeu}"`);
    // Adding voices is only reachable via the voice choice (task 15.12.2026), no longer directly from the sound help.
    expect(seite(f.pfade.tonhilfe), f.pfade.tonhilfe).not.toContain(`href="${f.pfade.stimmenNeu}"`);
    expect(seite(f.pfade.stimmenNeu), f.pfade.stimmenNeu).toContain(`href="${f.pfade.stimme}" class="sh-zurueck"`);
    expect(seite(f.pfade.tonhilfe), f.pfade.tonhilfe).not.toContain('sh-stimmen-weg');
    expect(seite(f.pfade.stimme), f.pfade.stimme).not.toContain('class="sh-zahnrad"');
    expect(seite(f.pfade.ton), f.pfade.tonhilfe).toContain(`href="${f.pfade.tonhilfe}"`);
    expect(seite(f.pfade.tonhilfe), f.pfade.tonhilfe).toContain(`href="${f.pfade.ton}" class="sh-zurueck"`);
    expect(seite(f.pfade.tonhilfe), f.pfade.tonhilfe).not.toContain('class="sh-zahnrad"');
  });

  /** No accordions (Marc, 07.12.2026): navigation, selection, action and back are the only patterns.
   *  Exception: the card editor (Marc, 07.12.2026). */
  it.each(SPRACHEN)('expands nothing anywhere and leaves no placeholders (%s)', (sprache) => {
    for (const pfad of offlineSeiten(sprache)) {
      const inhalt = seite(pfad).match(/<main[\s\S]*<\/main>/)![0];
      const { karte } = sprechhilfe(sprache).pfade;
      if (pfad !== karte) expect(inhalt, pfad).not.toMatch(/<details/);
      expect(inhalt.replace(/<(script|style)[\s\S]*?<\/\1>/g, ''), pfad).not.toMatch(/>[^<]*\{(mehr|reiter|ton|an|name)\}/);
    }
  });

  it('rotates image and text together in the large display and protects safe areas', () => {
    const tafel = seite('/');
    expect(tafel).toContain('data-sh-gross-buehne');
    const cssLinks = [...tafel.matchAll(/href="(\/_astro\/[^"]+\.css)"/g)].map((m) => readFileSync(resolve(dist, m[1].replace(/^\//, '')), 'utf8')).join('\n');
    expect(cssLinks).toContain('env(safe-area-inset-top');
    expect(cssLinks).toContain('env(safe-area-inset-bottom');
  });
});

describe('Sprechhilfe: large display', () => {
  it('has no button for flipping; the phone is turned by hand (decision 04.12.2026)', () => {
    expect(lies('src/components/SprechhilfeRahmen.astro')).not.toMatch(/umdrehen/i);
    expect(lies('src/lib/client/sprechhilfe.ts')).not.toMatch(/umdrehen/i);
  });
});

describe('Sprechhilfe: tile images', () => {
  it('every language loads only images that exist', () => {
    for (const sprache of SPRACHEN) {
      const fehlend = offlineBilder(sprache).filter((pfad) => !existsSync(`public${pfad.split('?')[0]}`));
      expect(fehlend, sprache).toEqual([]);
    }
  });
});

describe.skipIf(!existsSync(resolve(dist, 'index.html')))('Tap for Words: direct start without a blocking first-info popup', () => {
  it.each(SPRACHEN)('%s: start page omits the claim in the header and a first-info modal', (sprache) => {
    const html = readFileSync(resolve(dist, `.${sprechhilfe(sprache).basis}index.html`), 'utf8');
    expect(html).not.toContain('data-sh-walkthrough');
    expect(html).not.toContain('data-sh-erstinfo');
  });
});

describe.skipIf(!existsSync(dist))('Voice on the device', () => {
  it('caches exactly the computation files that its worker loads', () => {
    const astro = resolve(dist, '_astro');
    const skripte = readdirSync(astro).filter((n) => n.endsWith('.js'));
    const wasm = (name: string) => [...readFileSync(resolve(astro, name), 'utf8').matchAll(/\/_astro\/(?:ort-wasm|espeak-ng)[\w.-]*\.wasm/g)].map((t) => t[0]);
    const worker = skripte.filter((n) => n.startsWith('sprechhilfe-tts-worker')).flatMap(wasm);
    const seite = new Set(skripte.filter((n) => !n.startsWith('sprechhilfe-tts-worker')).flatMap(wasm));
    expect(worker.length).toBeGreaterThanOrEqual(2);
    for (const pfad of worker) expect(seite, pfad).toContain(pfad);
  });

  it('sets Cache-Control: no-cache for all 9 sw.js and links correctly in datenschutz.astro', () => {
    const headers = lies('public/_headers');
    for (const s of SPRACHEN) {
      const sw = `${sprechhilfe(s).basis}sw.js`;
      expect(headers, sw).toContain(`${sw}\n  Cache-Control: no-cache`);
    }
    const ds = readFileSync(resolve(dist, 'de/privacy/index.html'), 'utf8');
    expect(ds).toContain('href="/de/help/feedback/"');
    expect(ds).not.toContain('href="/rueckmeldung/"');
  });

  it('uses Tap for Words consistently in navigation, about, research and contact pages', () => {
    for (const s of SPRACHEN) {
      const ueber = readFileSync(resolve(dist, weltTexte(s).pfade.ueber.slice(1), 'index.html'), 'utf8');
      expect(ueber, s).toContain('Tap for Words');
      expect(ueber, s).not.toContain('Über die Sprechhilfe');
      expect(ueber, s).not.toContain('Was die Sprechhilfe kann');
      expect(ueber, s).not.toContain('Forschung und Entwicklungsstand');
    }
    for (const s of ['de', 'fr', 'en'] as const) {
      const f = readFileSync(resolve(dist, hintergrundTexte(s).pfad.slice(1), 'index.html'), 'utf8');
      expect(f, s).toContain('Tap for Words');
      expect(f, s).not.toContain('Angebot von Schlaganfall Navigator');
      expect(f, s).not.toContain('service de Schlaganfall Navigator');
      expect(f, s).not.toContain('provided by Schlaganfall Navigator');
    }
  });

  it.each(SPRACHEN)('shows the V2 aphasia card in the home banner, in the desktop column and in the settings (%s)', (sprache) => {
    const seite = (pfad: string) => readFileSync(resolve(dist, pfad.replace(/^\//, ''), 'index.html'), 'utf8');
    const f = sprechhilfe(sprache);
    const tafel = seite(f.pfade.tafel);
    expect(tafel).toContain('class="sh-ausweis-banner"');
    expect(tafel).toContain(f.tafelseite.karteTitel);
    expect(tafel).toContain('class="sh-spalte-karte"');
    expect(tafel).not.toContain('#uh-aphasia-card');
    const karte = seite(f.pfade.karte);
    expect(karte).not.toContain('Card preview');
    expect(karte).not.toContain('Kartenvorschau');
    expect(karte).toContain(`href="${f.pfade.karteBearbeiten}"`);
    expect(karte).toContain(`href="${f.pfade.ausweis}"`);
    expect(karte).toContain(`href="${f.pfade.karteDrucken}"`);
    const bearbeiten = seite(f.pfade.karteBearbeiten);
    expect(bearbeiten).not.toContain('<details');
    expect(bearbeiten).toContain(`href="${f.pfade.karte}"`);
    const drucken = seite(f.pfade.karteDrucken);
    expect(drucken).toContain('data-sh-karte-druck');
    expect(drucken).toContain('data-sh-drucken');
  });

  it.each(['de', 'fr', 'en'] as const)('anchors #uh-aphasia-card and separate Simmons-Mackie sources on Research & evaluation (%s)', (sprache) => {
    const seite = (pfad: string) => readFileSync(resolve(dist, pfad.replace(/^\//, ''), 'index.html'), 'utf8');
    const html = seite(hintergrundTexte(sprache).pfad);
    expect(html).toContain('id="uh-aphasia-card"');
    expect(html).toContain('https://pubmed.ncbi.nlm.nih.gov/21112422/');
    expect(html).toContain('https://pubmed.ncbi.nlm.nih.gov/27117383/');
    expect(html).toContain('https://aphasia.org/aphasia-id-card-and-other-identification/');
    expect(html).toContain('https://aphasia.org.au/get-a-free-printable-aphasia-id-card/');
    expect(html).toContain('https://www.aphasia.ca/');
    expect(html).toContain('https://www.asha.org/practice-portal/clinical-topics/aphasia/');
  });

  it('separates tablet app and desktop landing page consistently via 80rem + hover + pointer + not (any-pointer: coarse)', () => {
    expect(DESKTOP).toContain('(min-width: 80rem)');
    expect(DESKTOP).toContain('(hover: hover)');
    expect(DESKTOP).toContain('(pointer: fine)');
    expect(DESKTOP).toContain('(not (any-pointer: coarse))');
    const erwarteteQuery = '@media screen and (min-width: 80rem) and (min-height: 40rem) and (hover: hover) and (pointer: fine) and (not (any-pointer: coarse)) and (not (display-mode: standalone))';
    for (const datei of [
      'src/components/SprechhilfeRahmen.astro',
      'src/components/sprechhilfe/DesktopSpalte.astro',
      'src/components/sprechhilfe/SprechhilfeKopf.astro',
      'src/components/sprechhilfe/Installieren.astro',
    ]) {
      const quelle = lies(datei);
      expect(quelle, datei).toContain(erwarteteQuery);
      expect(quelle, datei).not.toMatch(/@media screen and \(min-width: 64rem\) and \(min-height: 40rem\) and \(pointer: fine\)/);
      expect(quelle, datei).not.toMatch(/@media screen and \(min-width: 64rem\) and \(min-height: 40rem\) and \(hover: hover\)/);
    }
    const startseiteTs = lies('src/lib/client/sprechhilfe-blatt.ts');
    expect(startseiteTs).toContain("from '../sprechhilfe-desktop'");
    expect(startseiteTs).not.toContain('const DESKTOP =');
    const rahmen = lies('src/components/SprechhilfeRahmen.astro');
    expect(rahmen).toContain('--sh-tablet-max:');
    expect(rahmen).toContain('--sh-tablet-lese:');
  });
});

describe('Voices by device region', () => {
  it('prefers the device region over the fixed order', async () => {
    const { lokaleStimmen: lokal, setzeGeraeteSprachen } = await import('../sprechhilfe-stimme');
    const stimmen = [
      { lang: 'en-GB', localService: true, name: 'Daniel', voiceURI: 'daniel' },
      { lang: 'en-US', localService: true, name: 'Samantha', voiceURI: 'samantha' },
    ];
    expect(lokal(stimmen, 'en')[0].voiceURI).toBe('samantha');
    setzeGeraeteSprachen(['en-GB', 'en']);
    expect(lokal(stimmen, 'en')[0].voiceURI).toBe('daniel');
    setzeGeraeteSprachen([]);
  });
});

describe('Sprechhilfe: Brazilian Portuguese', () => {
  it('contains no European forms', () => {
    const ohnePrompts = JSON.stringify(sprechhilfe('pt'), (k, v) => (k.startsWith('prompt') ? undefined : v));
    expect(ohnePrompts).not.toMatch(/ecrã|telemóvel|[Dd]efinições|[Gg]uard(ar|ada|e)\b|ligações|moradas/);
  });
});
