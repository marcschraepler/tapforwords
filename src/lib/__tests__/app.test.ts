import { languageTag } from '../bases';
import { describe, expect, it } from 'vitest';
import { aboutAppTexts, backgroundTexts } from '../about';
import { siteTexts } from '../site-shell';
import { WEB_TEXTS } from '../web-texts';
import { homeCapabilities, PUBLIC_TEXTS } from '../public-texts';
import { TERMS } from '../terms';
import { PROFESSIONAL_TEXTS, notEvaluated } from '../professional-texts';
import { voicesOf } from '../voice-data';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import sharp from 'sharp';
import { hreflangPair, LANGUAGES, sentenceFrom, appContent, previewImage, type Language } from '../app';
import { DESKTOP } from '../desktop';
import { buildBackup, readBackup, BACKUP_KIND } from '../backup';
import { installRoute, voicesDevice } from '../install';
import { boardsPath, boardsPrintPath } from '../board-templates';
import { BOARD_TEXTS } from '../board-texts';
import { DRAW_TEXTS } from '../draw-texts';
import { manifest, offlineImages, offlinePages, workerSource } from '../worker';
import { CUSTOM_MAX_COUNT, CUSTOM_MAX_LENGTH } from '../limits';
import {
  cleanSentence,
  decodeSentences,
  replaceSentence,
  addTo,
  addWithReport,
  encodeSentences,
  loadCustom,
  readImport,
  setAgainOn,
} from '../sentences';
import { TEMPO, localVoices, tempoName, chooseVoice } from '../voice';
import { PHOTO_MAX_COUNT, PHOTO_MAX_EDGE, cleanPhotoText, scale } from '../photos';
import { append, prepareForShow, FIELD_MAX_LENGTH, deleteLast } from '../write';
import { readingPaths } from '../reading-paths';

/**
 * Sprechhilfe (/sprechhilfe/, 02.12.2026): full-screen tool for people
 * with aphasia. Discovery and decisions are in the Notion roadmap entry „Aphasie:
 * schlanke Hilfe beim Sprechen und Verstehen“. The test pins down what carries the
 * interaction (yes and no everywhere, three tabs, grid without scrolling, offline for all pages)
 * and what protects the scope (only the person's own sentences, nothing is sent away).
 */
const root = resolve(__dirname, '../../..');
const dist = resolve(root, 'dist');
const read = (path: string) => readFileSync(resolve(root, path), 'utf8');

const { tafel: BOARD, situationen: SITUATIONEN, karte: CARD_COUNTERPART, skala: SCALE, satzanfaenge: SENTENCE_STARTERS, gespraechshilfe: CONVERSATION_AID } = appContent('de');
const sentencesFrom = (language: Language) => {
  const f = appContent(language);
  return [...f.antworten, ...f.tafel, ...f.esGehtUm, ...f.gespraechshilfe, ...f.skala, ...f.satzanfaenge.flatMap((a) => a.additions.map((e) => ({ text: sentenceFrom(a, e) }))), ...f.situationen.flatMap((s) => [...s.felder, ...s.saetze])].map((s) => s.text);
};
const allSentences = LANGUAGES.flatMap(sentencesFrom);
const components = () => readdirSync(resolve(root, 'src/components/app'), { recursive: true, encoding: 'utf8' }).filter((d) => d.endsWith('.astro')).map((d) => read(`src/components/app/${d}`)).join('\n');

describe('Sprechhilfe: content', () => {
  it('shows urgent items without choosing a place and sorts the rest into six places (expert feedback, 04.12.2026)', () => {
    expect(BOARD.map((s) => s.text)).toEqual(['Ich habe Schmerzen.', 'Ich habe Durst.', 'Ich muss auf die Toilette.', 'Ich brauche bitte Hilfe.']);
    expect(SITUATIONEN.map((s) => s.art)).toEqual(['zuhause', 'station', 'arzt', 'amt', 'einkauf', 'unterwegs']);
    for (const s of SITUATIONEN) {
      expect(s.saetze.length, s.slug).toBeGreaterThanOrEqual(6);
      expect(s.saetze.length, s.slug).toBeLessThanOrEqual(8);
      expect(s.felder.length, s.slug).toBeLessThanOrEqual(6);
      for (const field of s.felder) expect(field.symbol, field.text).toBeTruthy();
    }
    for (const s of SITUATIONEN.filter((o) => ['arzt', 'amt', 'einkauf', 'unterwegs'].includes(o.art))) expect(s.saetze[0].text, s.slug).toMatch(/^Ich habe eine Aphasie\./);
  });

  it('writes every sentence as a full sentence, without dash or slash forms', () => {
    for (const sentence of allSentences) {
      expect(sentence, sentence).toMatch(/[.?!。？！]$/);
      expect(sentence, sentence).not.toMatch(/[—–]/);
      expect(sentence, sentence).not.toMatch(/\w\/\w/);
      expect(sentence.length, sentence).toBeLessThanOrEqual(CUSTOM_MAX_LENGTH);
    }
  });

  it('never asks about wellbeing or symptoms (scope: only statements by the person)', () => {
    for (const sentence of allSentences) expect(sentence, sentence).not.toMatch(/\b(haben Sie|sind Sie|wie geht es|seit wann|avez-vous|êtes-vous|comment allez|depuis quand)\b/i);
  });

  it('has unique page titles and addresses', () => {
    expect(new Set(SITUATIONEN.map((s) => s.slug)).size).toBe(SITUATIONEN.length);
    expect(new Set(SITUATIONEN.map((s) => s.pageTitle)).size).toBe(SITUATIONEN.length);
  });
});

describe('Sprechhilfe: conversation', () => {
  it('carries the card for the conversation partner with the evidence-based strategies, neutral across all forms of aphasia', () => {
    const t = CARD_COUNTERPART.text;
    for (const handle of [/Aphasie/, /langsam/, /Ja oder Nein/, /Zeit/]) expect(t).toMatch(handle);
    expect(t).not.toMatch(/Ich verstehe mehr, als ich sagen kann/);
    expect(t).not.toMatch(/[—–]/);
  });

  it('shows the scale without numbers, three levels from little to much', () => {
    expect(SCALE.map((s) => s.level)).toEqual([0, 1, 2]);
    for (const s of SCALE) expect(s.wort + s.text).not.toMatch(/\d/);
  });

  it('offers twelve aids to repair and steer a conversation, including checking understanding, each with its own symbol', () => {
    const texts = CONVERSATION_AID.map((s) => s.text);
    expect(texts).toContain('Ich verstehe nicht.');
    expect(texts).toContain('Das meine ich nicht.');
    expect(texts).toContain('Bitte schreiben Sie es auf.');
    const symbols = CONVERSATION_AID.map((s) => s.symbol).filter(Boolean);
    expect(symbols).toHaveLength(CONVERSATION_AID.length);
    expect(new Set(symbols).size).toBe(CONVERSATION_AID.length);
  });
});

describe('Sprechhilfe: own sentences and link', () => {
  it('trims whitespace and cuts to the maximum length', () => {
    expect(cleanSentence('  Ich   trinke\nnur Tee.  ')).toBe('Ich trinke nur Tee.');
    expect(cleanSentence('x'.repeat(500))).toHaveLength(CUSTOM_MAX_LENGTH);
  });

  it('survives broken saved states', () => {
    expect(loadCustom(null)).toEqual([]);
    expect(loadCustom('kein json')).toEqual([]);
    expect(loadCustom('{"a":1}')).toEqual([]);
    expect(loadCustom('["Hallo.", 3, "", "  "]')).toEqual(['Hallo.']);
  });

  it('carries sentences with umlauts through the link without loss', () => {
    const sentences = ['Ich heiße Jürgen Müller.', 'Bitte nur stilles Wasser, kein Saft!', 'Größe 42 ß'];
    const encoded = encodeSentences(sentences);
    expect(encoded).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(decodeSentences(encoded)).toEqual(sentences);
    expect(decodeSentences('%%%')).toEqual([]);
  });

  it('adopts without duplicates and never beyond the maximum number', () => {
    expect(addTo(['A.'], ['A.', 'B.'])).toEqual(['A.', 'B.']);
    const full = Array.from({ length: CUSTOM_MAX_COUNT }, (_, i) => `Satz ${i}.`);
    expect(addTo(full, ['Neu.'])).toHaveLength(CUSTOM_MAX_COUNT);
  });

  it('reports the origin of every shown sentence as a category, never the sentence', () => {
    const client = read('src/lib/client/app.ts');
    expect(client).toContain("trackUmami('sprechhilfe-gross', { quelle: areaGroup(sourceFrom(from)), app: asApp() })");
    const pages = components() + '\n' + read('src/lib/library.ts');
    const areas = [...pages.matchAll(/(?:data-app-area="|area: ')([\w-]+)/g)].map((m) => m[1]);
    for (const b of ['dringend', 'gespraechshilfe', 'es-geht-um', 'skala', 'satzanfang', 'geschrieben', 'arzt', 'amt', 'einkauf', 'unterwegs']) expect(areas, b).toContain(b);
    expect(read('src/lib/client/custom-tiles.ts')).toContain("kind === 'satz' ? 'eigene' : 'foto'");
  });
});

describe('Sprechhilfe: import, change, undo', () => {
  it('reports shortened and surplus sentences in the link', () => {
    const lang = 'x'.repeat(CUSTOM_MAX_LENGTH + 10);
    const many = [lang, ...Array.from({ length: CUSTOM_MAX_COUNT + 1 }, (_, i) => `S${i}.`)];
    const e = readImport(encodeSentences(many));
    expect(e.total).toBe(CUSTOM_MAX_COUNT + 2);
    expect(e.saetze).toHaveLength(CUSTOM_MAX_COUNT);
    expect(e.shortened).toBe(1);
    expect(readImport('%%%')).toEqual({ saetze: [], total: 0, shortened: 0 });
  });

  it('counts on adoption what is not added', () => {
    const full = Array.from({ length: CUSTOM_MAX_COUNT - 1 }, (_, i) => `Satz ${i}.`);
    const b = addWithReport(full, ['Satz 0.', 'Neu.', 'Noch einer.']);
    expect(b).toMatchObject({ adopted: 1, alreadyThere: 1, noSlot: 1 });
    expect(b.liste).toHaveLength(CUSTOM_MAX_COUNT);
  });

  it('replaces a sentence, but never with a duplicate', () => {
    expect(replaceSentence(['A.', 'B.'], 0, ' Neu. ')).toEqual(['Neu.', 'B.']);
    expect(replaceSentence(['A.', 'B.'], 0, 'B.')).toBeNull();
    expect(replaceSentence(['A.'], 3, 'X.')).toBeNull();
  });

  it('puts a deleted sentence back in its place', () => {
    expect(setAgainOn(['A.', 'C.'], 'B.', 1)).toEqual(['A.', 'B.', 'C.']);
    expect(setAgainOn(['A.'], 'A.', 0)).toEqual(['A.']);
  });
});

describe('Sprechhilfe: writing', () => {
  it('writes from the board in lower case, capitalised at sentence start, without double spaces', () => {
    let t = '';
    for (const z of 'ich ') t = append(t, z, 'de');
    expect(t).toBe('Ich ');
    t = append(t, ' ', 'de');
    expect(t).toBe('Ich ');
    t = append(append(t, 'W', 'de'), 'o', 'de');
    expect(t).toBe('Ich wo');
    expect(append('Hallo. ', 'i', 'de')).toBe('Hallo. I');
    expect(append('x'.repeat(FIELD_MAX_LENGTH), 'a', 'de')).toHaveLength(FIELD_MAX_LENGTH);
  });

  it('deletes the last letter including umlauts', () => {
    expect(deleteLast('Gäste')).toBe('Gäst');
    expect(deleteLast('')).toBe('');
  });

  it('turns capitals into normal text without otherwise changing words', () => {
    expect(prepareForShow('  ICH   HABE DURST ', 'de')).toBe('Ich habe durst');
    expect(prepareForShow('ich möchte Tee', 'de')).toBe('Ich möchte Tee');
    expect(prepareForShow('   ', 'de')).toBe('');
    expect(prepareForShow('112', 'de')).toBe('112');
  });

  it('keeps the dotted and the dotless i apart in Turkish', () => {
    expect(append('', 'i', 'tr')).toBe('İ');
    expect(append('', 'ı', 'tr')).toBe('I');
    expect(append('x', 'İ', 'tr')).toBe('xi');
    expect(append('x', 'I', 'tr')).toBe('xı');
    expect(prepareForShow('ilaç istiyorum', 'tr')).toBe('İlaç istiyorum');
    expect(prepareForShow('IŞIK İSTİYORUM', 'tr')).toBe('Işık istiyorum');
  });

  it.each(LANGUAGES)('cases every letter of the board by the rules of the language (%s)', (language) => {
    for (const b of appContent(language).buchstaben) {
      expect(append('', b, language), b).toBe(b.toLocaleUpperCase(language));
      expect(append('x', b, language), b).toBe(`x${b.toLocaleLowerCase(language)}`);
    }
  });

  it('offers sentence starters whose completions each form a full sentence', () => {
    expect(SENTENCE_STARTERS.length).toBeGreaterThanOrEqual(6);
    for (const a of SENTENCE_STARTERS) {
      expect(a.additions.length, a.label).toBeGreaterThanOrEqual(6);
      expect(a.additions.length, a.label).toBeLessThanOrEqual(8);
      for (const e of a.additions) expect(sentenceFrom(a, e), a.label).toMatch(/^[A-ZÄÖÜ].*[.?]$/);
    }
  });
});

describe('Sprechhilfe: photos', () => {
  it('scales large photos down to the longest edge and leaves small ones untouched', () => {
    expect(scale(4000, 3000)).toEqual({ breite: PHOTO_MAX_EDGE, height: 900 });
    expect(scale(3000, 4000)).toEqual({ breite: 900, height: PHOTO_MAX_EDGE });
    expect(scale(800, 600)).toEqual({ breite: 800, height: 600 });
    expect(scale(0, 0)).toEqual({ breite: 1, height: 1 });
  });

  it('cleans the caption and limits the number', () => {
    expect(cleanPhotoText('  Unser   Garten \n')).toBe('Unser Garten');
    expect(cleanPhotoText('x'.repeat(300))).toHaveLength(200);
    expect(PHOTO_MAX_COUNT).toBeGreaterThanOrEqual(10);
  });

  it('sends no photo into a link or to analytics', () => {
    const photos = read('src/lib/client/photos.ts');
    expect(photos).not.toMatch(/fetch\(|sendBeacon|XMLHttpRequest|navigator\.share|clipboard/);
    const calls = [...photos.matchAll(/trackUmami\(([^)]*\))/g)].map((m) => m[1]);
    expect(calls).toEqual(["'sprechhilfe-foto-neu')"]);
    expect(photos).not.toMatch(/kodiere/);
  });
});

describe('Sprechhilfe: voice', () => {
  const voice = (lang: string, localService: boolean) => ({ lang, localService, name: `${lang}-${localService}` });

  it('uses only voices on the device, never one over the network', () => {
    expect(chooseVoice([voice('de-DE', false)])).toBeNull();
    expect(chooseVoice([voice('en-US', true), voice('de-DE', false)])).toBeNull();
    expect(chooseVoice([])).toBeNull();
  });

  it('prefers de-DE over other German voices and knows the Android spelling', () => {
    expect(chooseVoice([voice('de-AT', true), voice('de-DE', true)])?.lang).toBe('de-DE');
    expect(chooseVoice([voice('de_DE', true)])?.lang).toBe('de_DE');
    expect(chooseVoice([voice('de-CH', true)])?.lang).toBe('de-CH');
  });

  it('hides Apple’s novelty voices, including those with German names', () => {
    const voices = ['Samantha', 'Bahh', 'Boing', 'Cellos', 'Zarvox', 'Gute Neuigkeiten', 'Spaßvogel'].map((name) => ({ lang: 'en-US', localService: true, name }));
    expect(localVoices(voices, 'en').map((x) => x.name)).toEqual(['Samantha']);
  });

  it('takes the chosen voice, falls back without it and leaves out synthetic voices', () => {
    const withValue = (voiceURI: string, lang = 'de-DE', localService = true) => ({ voiceURI, lang, localService });
    const all = [withValue('com.apple.eloquence.de-DE.Eddy'), withValue('anna'), withValue('petra'), withValue('netz', 'de-DE', false)];
    expect(localVoices(all).map((s) => s.voiceURI)).toEqual(['anna', 'petra']);
    expect(chooseVoice(all, 'de', 'petra')?.voiceURI).toBe('petra');
    expect(chooseVoice(all, 'de', 'netz')?.voiceURI).toBe('anna');
    expect(localVoices([all[0]])).toHaveLength(1);
    const chrome = ['Anna', 'Eddy (Deutsch (Deutschland))'].map((name) => ({ ...withValue(name), name }));
    expect(localVoices(chrome).map((s) => s.name)).toEqual(['Anna']);
  });

  it('knows three speeds and falls back to normal on nonsense', () => {
    expect(TEMPO.normal).toBe(0.85);
    // Below about a quarter, the switch “Langsamer sprechen” cannot be heard in short sentences.
    expect(TEMPO.normal / TEMPO.langsam).toBeGreaterThanOrEqual(1.25);
    expect(tempoName('langsam')).toBe('langsam');
    expect(tempoName('wuppdich')).toBe('normal');
    expect(tempoName(null)).toBe('normal');
  });

  it('speaks only with the device voice (no call without a chosen voice)', () => {
    const source = read('src/lib/client/speak.ts');
    expect(source).toContain('chooseVoice');
    expect(source).toContain('return choice ? announcement(text, choice) : false');
    expect(source).toContain('utterance.voice = choice');
  });
});

describe('Sprechhilfe: further languages', () => {
  const d = appContent('de');
  const other = LANGUAGES.filter((s) => s !== 'de');

  it.each(other)('has as many entries in every list as the German version (%s)', (language) => {
    const f = appContent(language);
    for (const k of ['antworten', 'tafel', 'esGehtUm', 'gespraechshilfe', 'skala', 'situationen', 'satzanfaenge'] as const) {
      expect(f[k].length, k).toBe(d[k].length);
    }
    f.situationen.forEach((s, i) => {
      expect(s.art).toBe(d.situationen[i].art);
      expect(s.saetze.length, s.slug).toBe(d.situationen[i].saetze.length);
      expect(s.felder.length, s.slug).toBe(d.situationen[i].felder.length);
    });
    const withoutPlural = (o: object) => Object.keys(o).filter((k) => !['saetzeEinige', 'fotosEinige'].includes(k));
    expect(withoutPlural(f.client)).toEqual(withoutPlural(d.client));
  });

  it.each(other)('keeps the placeholders of every message (%s)', (language) => {
    const f = appContent(language);
    const placeholder = (t: string) => [...t.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort();
    for (const [k, v] of Object.entries(d.client)) expect(placeholder(f.client[k as keyof typeof f.client] ?? ''), k).toEqual(placeholder(v));
  });

  it.each(other)('contains no German word, no dash and no gender-marking characters (%s)', (language) => {
    const f = appContent(language);
    const { tabs, situationen, ...all } = f;
    const rest = Object.fromEntries(Object.entries(all).filter(([k]) => !['buchstaben', 'url', 'basis', 'pfade'].includes(k)));
    const texts = JSON.stringify([rest, situationen, tabs]);
    expect(texts).not.toMatch(language === 'sv' ? /[üÜß—–]/ : language === 'tr' ? /[äÄß—–]/ : /[äöüÄÖÜß—–]/);
    expect(texts).not.toMatch(/\w[·]\w|\(e\)/);
  });

  it('uses only local voices for French, fr-CH before fr-FR', () => {
    const voice = (lang: string, localService = true) => ({ lang, localService });
    expect(chooseVoice([voice('fr-FR'), voice('fr_CH')], 'fr')?.lang).toBe('fr_CH');
    expect(chooseVoice([voice('fr-CA'), voice('fr-FR')], 'fr')?.lang).toBe('fr-CA');
    expect(chooseVoice([voice('fr-CA')], 'fr')?.lang).toBe('fr-CA');
    expect(chooseVoice([voice('fr-FR', false), voice('de-DE')], 'fr')).toBeNull();
  });
});

describe('Sprechhilfe: offline', () => {
  it.each(LANGUAGES)('keeps every page available offline and stays within its own area (%s)', (language) => {
    const f = appContent(language);
    const pages = offlinePages(language);
    for (const path of [...Object.values(f.pfade), f.pfade.tafel]) {
      expect(pages, path).toContain(path);
    }
    const m = manifest(language);
    // Chrome on Android would paint the navigation bar with it, in dark mode too.
    expect(m).not.toHaveProperty('theme_color');
    expect(m.scope).toBe(f.basis);
    expect(m.start_url.startsWith(f.basis)).toBe(true);
    expect(m.lang).toBe(language);
    const worker = workerSource(language);
    expect(worker).toContain(`const BASIS = "${f.basis}";`);
    expect(worker).toContain('url.pathname.startsWith(BASIS)');
    expect(worker).toMatch(/const WARTEZEIT = \d+;/);
    expect(() => new Function(worker)).not.toThrow();
  });

  it('gives each area a cache name that the other worker does not delete', () => {
    const prefix = LANGUAGES.map((s) => workerSource(s).match(/const PRAEFIX = "([^"]+)"/)![1]);
    for (const a of prefix) expect(prefix.filter((b) => b.startsWith(a)), a).toEqual([a]);
    // The loaded voice survives every new worker.
    for (const a of prefix) expect('sh-stimmen-'.startsWith(a), a).toBe(false);
  });
});

// Own preview image when sharing (Marc, 04.12.2026): Sprechhilfe is passed on via WhatsApp and mail to groups
// and associations; on a phone every page shows the same sentence from the start page.
describe('Sprechhilfe preview image', () => {
  it.each(LANGUAGES)('delivers texts and image in its own language when shared (%s)', async (language) => {
    const f = appContent(language);
    const { bild: image } = previewImage(language);
    const html = readFileSync(resolve(root, 'dist', f.pfade.tafel.slice(1), 'index.html'), 'utf8');
    const meta = (name: string) => html.match(new RegExp(`<meta (?:property|name)="${name}" content="([^"]*)"`))?.[1];
    expect(meta('og:title')).toBe(f.previewImage.ogTitle);
    expect(meta('og:description')).toBe(f.previewImage.ogDescription);
    expect(meta('og:image')).toBe(`https://tapforwords.app${image}`);
    expect(meta('twitter:image')).toBe(meta('og:image'));
    expect(meta('og:image:alt')).toContain(f.previewImage.fuss);
    const { width, height } = await sharp(resolve(root, 'public', image.split('?')[0].slice(1))).metadata();
    expect([width, height]).toEqual([1200, 630]);
  });

  it.each(LANGUAGES)('has an image and a sentence from the page for every page (%s)', (language) => {
    const f = appContent(language);
    const { bild: image, alt } = previewImage(language);
    expect(existsSync(resolve(root, 'public', image.split('?')[0].replace(/^\//, ''))), image).toBe(true);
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
    expect(voicesDevice(IPHONE_SAFARI)).toBe('iphone');
    expect(voicesDevice(ANDROID_CHROME)).toBe('android');
    expect(voicesDevice(MAC)).toBe('mac');
    expect(voicesDevice(MAC, true)).toBe('iphone');
    expect(voicesDevice(COMPUTER)).toBe('windows');
    expect(voicesDevice('Mozilla/5.0 (X11; Linux x86_64)')).toBeNull();
  });

  it('shows exactly one path per device and nothing in the installed app', () => {
    const without = { asApp: false, offer: false };
    expect(installRoute(IPHONE_SAFARI, without)).toBe('iphone');
    expect(installRoute(ANDROID_CHROME, without)).toBe('android');
    expect(installRoute(ANDROID_CHROME, { asApp: false, offer: true })).toBe('knopf');
    expect(installRoute(INSTAGRAM, without)).toBe('app');
    expect(installRoute(ANDROID_WEBVIEW, without)).toBe('app');
    expect(installRoute(COMPUTER, without)).toBe('computer');
    expect(installRoute(IPHONE_SAFARI, { asApp: true, offer: false })).toBeNull();
    expect(installRoute(COMPUTER, { asApp: false, offer: false, touchMac: true })).toBe('iphone');
    expect(installRoute(ANDROID_CHROME, { asApp: false, offer: false, touchMac: true })).toBe('android');
  });

  it.each(LANGUAGES)('has its own app icon in the manifest instead of the Navigator compass (%s)', (language) => {
    for (const i of manifest(language).icons) {
      expect(i.src).toMatch(/^\/sprechhilfe-bilder\/app-icon-/);
      expect(existsSync(resolve(root, 'public', i.src.slice(1))), i.src).toBe(true);
    }
  });

  it.each(LANGUAGES)('shows three own screenshots in the stated size when installing (%s)', async (language) => {
    const { screenshots } = manifest(language);
    expect(screenshots).toHaveLength(3);
    for (const b of screenshots) {
      expect(b.src).toContain(`/bildschirme/${language}-`);
      const { width, height } = await sharp(resolve(root, 'public', b.src.slice(1))).metadata();
      expect(`${width}x${height}`, b.src).toBe(b.sizes);
    }
  });

  it.each(LANGUAGES)('offers shortcuts within its own area in the manifest, with icon (%s)', async (language) => {
    const f = appContent(language);
    const m = manifest(language);
    // Shared content could reach the server: docs/pwa-improvements-audit-2026-12-25.md.
    expect(m).not.toHaveProperty('share_target');
    expect(m.shortcuts.map((k) => [k.name, new URL(k.url, 'https://x').pathname])).toEqual([
      [f.boardPage.cardShort, f.pfade.karte],
      [f.writePage.messageWrite, f.pfade.schreiben],
      [DRAW_TEXTS[language].zeichnen, f.pfade.zeichnen],
      [BOARD_TEXTS[language].boards, boardsPath(language)],
    ]);
    for (const part of ['name', 'url'] as const) expect(new Set(m.shortcuts.map((k) => k[part])).size, part).toBe(4);
    for (const k of m.shortcuts) {
      const url = new URL(k.url, 'https://x');
      expect(k.url.startsWith(m.scope), k.url).toBe(true);
      expect(url.search).toBe('?von=kurzbefehl');
      expect(offlinePages(language)).toContain(url.pathname);
      expect(existsSync(resolve(dist, url.pathname.slice(1), 'index.html')), k.url).toBe(true);
      for (const i of k.icons) {
        const { width, height } = await sharp(resolve(root, 'public', i.src.slice(1))).metadata();
        expect(`${width}x${height}`, i.src).toBe(i.sizes);
      }
    }
  });

  it('restores sentences and photos from a backup and takes only what Sprechhilfe creates itself', () => {
    const photo = { id: 'a1', text: '  Meine   Tochter ', erstellt: 1, bild: 'data:image/jpeg;base64,/9j/4AAQ' };
    const file = JSON.stringify(buildBackup(['Ich heiße Marc.', 'Ich heiße Marc.'], [photo]));
    expect(readBackup(file)).toEqual({ saetze: ['Ich heiße Marc.', 'Ich heiße Marc.'], fotos: [{ ...photo, text: 'Meine Tochter' }], ordnung: {} });

    expect(readBackup('kein JSON')).toBeNull();
    expect(readBackup(JSON.stringify({ art: 'etwas anderes', version: 1 }))).toBeNull();
    expect(readBackup(JSON.stringify({ art: BACKUP_KIND, version: 2 }))).toBeNull();

    const foreign = [
      { ...photo, bild: 'https://example.org/bild.jpg' },
      { ...photo, bild: 'data:image/svg+xml;base64,PHN2Zz4=' },
      { ...photo, id: '' },
      { ...photo, erstellt: 'gestern' },
    ];
    const toMuch = Array.from({ length: CUSTOM_MAX_COUNT + 5 }, (_, i) => `Satz ${i}.`);
    const read = readBackup(JSON.stringify({ ...buildBackup(toMuch, []), fotos: foreign }))!;
    expect(read.fotos).toEqual([]);
    expect(read.saetze).toHaveLength(CUSTOM_MAX_COUNT);
  });

  it('carries order and hiding along, reads old files without order and skips broken ones', () => {
    const order = { arzt: { r: ['rezept', 'ausweis'], aus: ['langsamer'] } };
    expect(readBackup(JSON.stringify(buildBackup([], [], order)))!.ordnung).toEqual({
      arzt: { r: ['rezept-neu', 'ausweis'], aus: ['arzt-langsamer'] },
    });
    const alt = { art: BACKUP_KIND, version: 1, erstellt: '2026-12-01', saetze: ['A.'], fotos: [] };
    expect(readBackup(JSON.stringify(alt))).toEqual({ saetze: ['A.'], fotos: [], ordnung: {} });
    for (const broken of [null, 'x', [], { arzt: 3 }]) {
      expect(readBackup(JSON.stringify({ ...alt, ordnung: broken }))).toEqual({ saetze: ['A.'], fotos: [], ordnung: {} });
    }
    const tiles = { 't:hilfe': { w: 'Notfall', s: 'Bitte helfen!', b: 'schmerz' } };
    expect(readBackup(JSON.stringify(buildBackup([], [], {}, new Date(), undefined, {}, tiles)))?.kacheln).toEqual(tiles);
  });

  it.each(LANGUAGES)('starts with a card with three requests (%s)', (language) => {
    const f = appContent(language);
    expect(f.karte.notices).toHaveLength(3);
  });
});

describe.skipIf(!existsSync(resolve(dist, 'index.html')))('Sprechhilfe in the build', () => {
  const page = (path: string) => readFileSync(resolve(dist, path.replace(/^\//, ''), 'index.html'), 'utf8');
  const pathsFrom = (language: Language) => {
    const f = appContent(language);
    return [f.pfade.tafel, f.pfade.schreiben];
  };

  it.each(LANGUAGES)('links unambiguously between website, app pages and tool (%s)', (language) => {
    const f = appContent(language);
    const w = siteTexts(language);
    const about = page(w.pfade.ueber);
    const info = page(f.pfade.info);
    const background = page(w.pfade.forschung);
    expect(about).toContain(`href="${w.pfade.forschung}"`);
    expect(page(f.pfade.fachkraefte)).toContain(`href="${f.pfade.forschung}"`);
    expect(info).not.toContain(`href="${f.pfade.forschung}"`);
    expect(page(f.pfade.technik)).toContain(`href="${f.pfade.lizenzen}"`);
    expect(info).not.toContain('eSpeak NG');
    // Without recordings of its own a language names no voices: the device speaks.
    if (voicesOf(language).length > 0) expect(page(f.pfade.lizenzen)).toContain('eSpeak NG');
    else expect(page(f.pfade.lizenzen)).toContain(f.helpPage.licencesDevice);
    expect(background).toContain(`href="${f.basis}"`);
  });

  it.each(LANGUAGES)('keeps the app pages out of the index and the website pages in it (%s)', (language) => {
    const f = appContent(language);
    const w = siteTexts(language);
    for (const path of [f.pfade.info, f.pfade.fachkraefte, f.pfade.grundlagen, f.pfade.forschung, f.pfade.einsatz, f.pfade.technik, f.pfade.entstehung, f.pfade.kontakt, f.pfade.rueckmeldung]) {
      expect(page(path), path).toContain('content="noindex, follow"');
    }
    for (const path of [w.pfade.ueber, w.pfade.forschung, w.pfade.kontakt]) {
      expect(page(path), path).not.toContain('noindex');
      expect(page(path), path).toContain('hreflang="x-default"');
    }
  });

  /** Turkish, Ukrainian, Russian and Chinese came after these pages were removed: nobody has an old address. */
  const FORMER: Language[] = LANGUAGES.filter((s) => !['tr', 'uk', 'ru', 'zh'].includes(s));

  it.each(FORMER)('redirects removed pages (%s)', (language) => {
    const f = appContent(language);
    const rules = readFileSync(resolve(process.cwd(), 'public/_redirects'), 'utf8').split('\n');
    const targets: [string, string][] = [
      ...['conversation', 'ask', 'topic', 'how-much', ...appContent('en').situationen.map((o) => o.slug)].map((x): [string, string] => [x, f.pfade.schreiben]),
      ['help/print', f.pfade.hilfe],
      ['help/display', f.pfade.hilfe],
      ['poster', f.basis],
    ];
    for (const [alt, after] of targets) {
      expect(rules, alt).toContain(`${f.basis}${alt}/ ${after} 301`);
      expect(existsSync(resolve(dist, `${f.basis}${alt}`.slice(1), 'index.html')), alt).toBe(false);
    }
  });

  it.each(LANGUAGES)('redirects the former help pages (%s)', (language) => {
    const f = appContent(language);
    const rules = readFileSync(resolve(process.cwd(), 'public/_redirects'), 'utf8').split('\n');
    const alt = `${f.basis}help/information/`;
    if (FORMER.includes(language)) for (const [from, after] of [[alt, f.pfade.hilfe], [`${f.basis}help/how-to/`, f.pfade.hilfe], [`${f.basis}help/how-it-works/`, f.basis], [`${f.basis}help/board/`, f.pfade.hilfe], [`${f.basis}help/tile-size/`, f.basis]]) {
      expect(rules).toContain(`${from} ${after} 301`);
      expect(rules).toContain(`${from.slice(0, -1)} ${after} 301`);
    }
    expect(rules.filter((r) => /\/help\/(information|how-to|how-it-works|board|tile-size)/.test(r.split(' ')[1] ?? ''))).toEqual([]);
    for (const route of ['help/board', 'help/tile-size']) expect(existsSync(resolve(dist, `${f.basis}${route}`.slice(1), 'index.html')), route).toBe(false);
    for (const path of offlinePages(language)) expect(existsSync(resolve(dist, `.${path}index.html`)), path).toBe(true);
    expect(offlinePages(language)).not.toContain(alt);
    expect(offlinePages(language)).toEqual(expect.arrayContaining([f.pfade.info, f.pfade.fachkraefte, f.pfade.grundlagen, f.pfade.forschung, f.pfade.einsatz, f.pfade.technik, f.pfade.entstehung, f.pfade.kontakt]));
  });

  it.each(LANGUAGES)('shows the three answers only on the start page (%s)', (language) => {
    const f = appContent(language);
    const boards = new Set([f.pfade.tafel]);
    for (const path of pathsFrom(language)) expect(page(path).includes('class="app-yn"'), path).toBe(boards.has(path));
    for (const a of f.antworten) expect(page(f.pfade.tafel)).toContain(`data-sentence="${a.text}"`);
  });

  it('redirects the former /sprechhilfe/ and /en/ addresses with 301', () => {
    const rules = readFileSync(resolve(dist, '_redirects'), 'utf8');
    expect(rules).toContain('/en/* /:splat 301');
    expect(rules).toContain('/sprechhilfe/* /de/:splat 301');
    expect(rules).toContain('/fr/aide-a-la-communication/* /fr/:splat 301');
  });

  it.each(LANGUAGES)('shows the footer bar only on the board and no Navigator header (%s)', (language) => {
    const f = appContent(language);
    for (const path of pathsFrom(language)) {
      const html = page(path);
      const actions = html.match(/<nav\b[^>]*class="[^"]*\bapp-actions\b[^"]*"[\s\S]*?<\/nav>/)?.[0] ?? '';
      expect(html, path).not.toContain('class="app-tab"');
      if (path === f.pfade.tafel) {
        expect([...actions.matchAll(/<a href="([^"]+)"/g)].map((m) => m[1]), path).toEqual([f.pfade.schreiben, f.pfade.zeichnen, readingPaths(language).read, f.pfade.hilfe]);
        expect(html.match(/data-app-settings-link/g), path).toHaveLength(1);
        // Only tile management shows “Zurück” to the settings in the header, never the board itself.
        const settingsLinks = html.match(/<header[^>]*app-bar[\s\S]*?<\/header>/)![0].match(new RegExp(`<a[^>]*href="${f.pfade.hilfe}"[^>]*>`, 'g'));
        expect(settingsLinks, path).toHaveLength(1);
        expect(settingsLinks![0], path).toMatch(/data-app-arrange-leave[^>]* hidden/);
        // “Neue Kachel” has been in tile management since 21.12.2026, no longer in the bar.
        expect(actions, path).not.toContain('data-app-tile-new');
        expect(html, path).toMatch(/<button[^>]*app-arrange-new[^>]*data-app-tile-new[^>]*hidden/);
        expect(html, path).toMatch(/<button[^>]*data-app-large-edit[^>]*hidden/);
      } else {
        expect(actions, path).toBe('');
        expect(html, path).not.toContain('data-app-large-edit');
      }
      expect(html, path).not.toContain('id="werkzeugzeile"');
      expect(html, path).toContain(`href="${f.basis}manifest.webmanifest"`);
      expect(html, path).toContain('<link rel="apple-touch-icon" href="/sprechhilfe-bilder/app-icon-180.png"');
      expect(html, path).toContain(`<meta name="apple-mobile-web-app-title" content="${f.appShortName}"`);
      expect(html, path).toContain('<meta name="theme-color" content="#F2F2F7"');
      // No install prompt from Chrome on the first visit (Marc, 05.12.2026): intercepted before the first module.
      const head = html.slice(0, html.indexOf('</head>'));
      expect(head, path).toContain('beforeinstallprompt');
      expect(head.indexOf('beforeinstallprompt'), path).toBeLessThan(head.search(/<script type="module"/) === -1 ? Infinity : head.search(/<script type="module"/));
      expect(html, path).toContain(`<html lang="${languageTag(language)}"`);
    }
  });

  // On 05.12.2026 the lock screen image was missing offline: it lay outside the tiles and not in the worker's precache.
  it.each(LANGUAGES)('has every image of the offline pages in the worker’s precache (%s)', (language) => {
    const stock = new Set(offlineImages(language));
    for (const path of offlinePages(language)) {
      const images = [...page(path).matchAll(/<img[^>]*\ssrc="(\/sprechhilfe-bilder\/[^"]+)"/g)].map((m) => m[1].replace(/&amp;/g, '&'));
      expect(images.filter((b) => !stock.has(b)), path).toEqual([]);
    }
  });

  it.each(LANGUAGES)('does not lead out of the tool from the bar (Marc, 02.12.2026) (%s)', (language) => {
    const { basis: base, pfade: paths } = appContent(language);
    for (const path of [...pathsFrom(language), paths.karte, paths.ton, paths.info]) {
      const bar = page(path).match(/<header\b[^>]*class="[^"]*\bapp-bar\b[^"]*"[\s\S]*?<\/header>/)?.[0] ?? '';
      const targets = [...bar.matchAll(/<a href="([^"]+)"/g)].map((m) => m[1]);
      if ([paths.karte, paths.ton, paths.info].includes(path)) expect(targets.length, path).toBeGreaterThan(0);
      for (const target of targets) expect(target.startsWith(base), `${path} ${target}`).toBe(true);
    }
  });

  // That the worker answers the page requests of the ClientRouter is checked in worker.test.ts.
  it('uses the ClientRouter on every page', () => {
    for (const path of LANGUAGES.flatMap(pathsFrom)) expect(page(path), path).toContain('astro-view-transitions-enabled');
  });

  it('connects all versions reciprocally via hreflang', () => {
    const key = ['tafel', 'schreiben', 'hilfe', 'fachkraefte', 'technik', 'forschung', 'kontakt', 'ton', 'stimme', 'tonhilfe', 'install', 'sicherung', 'wortFinden', 'info', 'geschichte', 'lizenzen', 'rueckmeldung', 'ausweis'] as const;
    for (const k of key) {
      const pair = hreflangPair(k);
      for (const { href } of pair) {
        const html = page(new URL(href).pathname);
        for (const p of pair) expect(html, href).toContain(`hreflang="${p.hreflang}" href="${p.href}"`);
      }
    }
  });

  it('names start, about and research with UK/AAC in every language, unique and indexable', () => {
    const ABBREVIATION: Record<Language, string> = { de: 'Unterstützt|UK', en: 'AAC', fr: 'CAA', it: 'CAA', es: 'CAA', pt: 'CAA', nl: 'OC', sv: 'AKK', pl: 'AAC', tr: 'ADİ', uk: 'АДК', ru: 'АДК', zh: 'AAC' };
    const title: string[] = [];
    const descriptions: string[] = [];
    for (const language of LANGUAGES) {
      const base = appContent(language).pfade.tafel;
      for (const path of [base, `${base}about/`, `${base}background/`]) {
        const html = page(path);
        const t = html.match(/<title>([^<]*)<\/title>/)![1]!;
        const d = html.match(/<meta name="description" content="([^"]*)"/)![1]!;
        expect(`${t} ${d}`, path).toMatch(new RegExp(ABBREVIATION[language]));
        expect(t, path).toContain('Tap for Words');
        expect(d, path).not.toContain('…');
        expect(html, path).toContain(`<link rel="canonical" href="https://tapforwords.app${path}"`);
        expect(html, path).not.toContain('noindex');
        title.push(t);
        descriptions.push(d);
      }
    }
    expect(new Set(title).size).toBe(title.length);
    expect(new Set(descriptions).size).toBe(descriptions.length);
  });

  it('keeps app views out of search and sitemap, but not the landing pages', () => {
    const sitemap = readFileSync(resolve(dist, 'sitemap-0.xml'), 'utf8');
    for (const language of LANGUAGES) {
      const base = appContent(language).pfade.tafel;
      for (const [view, indexiert] of [['', true], ['about/', true], ['background/', true], ['contact/', true], ['write/', false], ['draw/', false], ['my-card/', true], ['my-card/edit/', false], ['my-card/print/', false], ['my-card/save/', false], ['help/my-card/', false], ['boards/', true], ['aphasia-card/', false], ['help/', false]] as const) {
        const path = `${base}${view}`;
        expect(page(path).includes('content="noindex'), path).toBe(!indexiert);
        expect(sitemap.includes(`<loc>https://tapforwords.app${path}</loc>`), path).toBe(indexiert);
      }
    }
  });

  it.each(LANGUAGES)('keeps professional terms off the communication screen (%s)', (language) => {
    const board = page(appContent(language).pfade.tafel);
    expect(board.split('<h1')).toHaveLength(2);
    // The desktop column beside the phone frame may name AAC; the board itself speaks to the person using it.
    const header = board.match(/<header[^>]*app-bar[\s\S]*?<\/header>/)![0].replace(/<[^>]+>/g, ' ');
    expect(header).not.toMatch(/AAC|CAA|\bUK\b|AKK|Unterstützte Kommunikation/);
    expect(board).not.toContain('app-subline');
  });

  it.each(LANGUAGES)('leads from “Über” to the pages for professionals and families, the boards and the card, with the word search last (%s)', (language) => {
    const f = appContent(language);
    const about = page(siteTexts(language).pfade.ueber);
    const [, , family] = WEB_TEXTS[language].ueber.begleitung;
    const section = about.match(/<details[^>]* id="us-begleitung"[\s\S]*?<\/details>/)![0];
    const title = (only: string) => section.match(new RegExp(`<h2[^>]*>.*?<span data-app-partner-only="${only}"[^>]*>([^<]*)</span>.*?</h2>`))?.[1];
    expect(title('neutral')).toBe(PUBLIC_TEXTS[language].about.families);
    expect(title('partner')).toBe(PUBLIC_TEXTS[language].professionals.families);
    expect([...section.matchAll(/<a [^>]*href="([^"]*)"[^>]*>([^<]*)<\/a>/g)].map((m) => [m[1], m[2]])).toEqual([[siteTexts(language).pfade.forschung, aboutAppTexts(language).nav.fachkraefte], [f.pfade.angehoerige, family], [boardsPrintPath(language), BOARD_TEXTS[language].printTitle], [f.pfade.karte, f.cardPage.heading]]);
    const list = about.match(/<ul class="us-welt-liste"[\s\S]*?<\/ul>/)![0];
    expect([...list.matchAll(/<h3[^>]*>([^<]*)<\/h3>/g)].map((m) => m[1])).toEqual(WEB_TEXTS[language].ueber.eintraege.map(([t]) => t));
  });

  it.each(LANGUAGES)('invites speech therapists and AAC professionals on the research page (%s)', (language) => {
    const html = page(`${appContent(language).pfade.tafel}background/`);
    const section = html.match(/<section class="uh-austausch"[\s\S]*?<\/section>/)![0];
    const { overview, contact } = PROFESSIONAL_TEXTS[language];
    for (const text of [PUBLIC_TEXTS[language].professionals.collaboration, PUBLIC_TEXTS[language].professionals.exchange, aboutAppTexts(language).nav.kontakt]) expect(section).toContain(text);
    const details = html.match(/<details[^>]* id="uh-einsatz"[\s\S]*?<\/details>/)![0];
    for (const text of [overview.exchange.title, ...overview.exchange.text, contact.topics, ...contact.topicsList]) expect(details).toContain(text);
    expect(section).toContain(`href="${siteTexts(language).pfade.kontakt}"`);
  });

  it('keeps the English start page title', () => {
    expect(page('/')).toContain('<title>Tap for Words | Free AAC App for Aphasia</title>');
  });

  it('points to no German content in the French settings, only to legal pages with a note', () => {
    const f = appContent('fr');
    // The companion column on desktop deliberately links the other languages; it has its own test.
    const content = [f.pfade.hilfe, f.pfade.rueckmeldung, f.pfade.info]
      .map((p) =>
        page(p)
          .match(/<main[\s\S]*<\/main>/)![0]
          .replace(/<header class="app-site-header[\s\S]*?<\/header>/, '')
          .replace(/<aside class="app-column"[\s\S]*?<\/aside>/, '')
          .replace(/<footer class="app-site-footer[\s\S]*?<\/footer>/, ''),
      )
      .join('');
    const beyond = [...content.matchAll(/<a href="([^"#]+)[^"]*"/g)].map((m) => m[1]).filter((z) => z.startsWith('/') && !z.startsWith(f.basis) && !LANGUAGES.some((s) => [appContent(s).pfade.hilfe, appContent(s).pfade.rueckmeldung, appContent(s).pfade.info].includes(z)));
    // Privacy policy and legal notice have also been available in French since 10.12.2026.
    expect(beyond).toEqual([]);
    expect(content).toContain('href="/fr/privacy/"');
    expect(content).toContain('href="/fr/legal-notice/"');
    expect(content).not.toContain('(en anglais)');
    expect(content).toContain(`href="${f.pfade.rueckmeldung}"`);
  });

  // Marc, 08.12.2026: The companion column on desktop answers what professionals want to know first.
  it.each(LANGUAGES)('names purpose, features and QR code in the companion column (%s)', (language) => {
    const f = appContent(language);
    const column = page(f.pfade.tafel).match(/<aside class="app-column"[\s\S]*?<\/aside>/)![0];
    const { tryIt: t, home } = PUBLIC_TEXTS[language];
    const features = [...column.match(/<ul class="app-column-features"[\s\S]*?<\/ul>/)![0].matchAll(/<li[^>]*>([^<]*)<\/li>/g)].map((m) => m[1]);
    expect(features).toEqual([...t.benefits, f.desktop.languages]);
    for (const text of [f.desktop.titel, t.subline, home.instruction, ...homeCapabilities(language, true), home.qr, home.scan]) expect(column.replace(/<\/?span[^>]*>/g, '').split(text), text).toHaveLength(2);
    // Explanations belong on the pages of the website, not beside the working app.
    const { overview } = PROFESSIONAL_TEXTS[language];
    for (const text of [aboutAppTexts(language).paragraph1, overview.research.text[0]!, notEvaluated(language)]) expect(column).not.toContain(text);
    const rows = column.match(/<ul class="app-column-rows"[\s\S]*?<\/ul>/)![0];
    expect([...rows.matchAll(/<a href="([^"]*)"[\s\S]*?<span[^>]*>([^<]*)<\/span>/g)].map((m) => [m[1], m[2]])).toEqual([[boardsPath(language), TERMS[language].topics], [f.pfade.zeichnen, t.draw], [f.pfade.karte, t.card]]);
    expect(column).toMatch(new RegExp(`href="${backgroundTexts(language).path}"[^>]*>${t.professionals}</a>`));
    expect(column).not.toContain(`href="${f.pfade.wortFinden}"`);
    // On the card the column says so itself.
    expect(page(f.pfade.karte).match(/<ul class="app-column-rows"[\s\S]*?<\/ul>/)![0]).not.toContain(`href="${f.pfade.karte}"`);
    expect(column).toContain('data-app-copy');
  });

  // Marc, 05.12.2026: “Ausweis und Druckvorlagen” hidden until the visitor test, the page stays. The backup is back since 07.12.2026 (Marc).
  // Marc, 08.12.2026: two groups following the sketch, the home screen is one row; without dock and gear.
  it.each(LANGUAGES)('leads from the settings into exactly these subpages and back (%s)', (language) => {
    const f = appContent(language);
    const overview = page(f.pfade.hilfe);
    const allRoutes = [...overview.matchAll(/<a href="([^"]+)" class="app-entry app-path-link[^"]*"/g)].map((m) => m[1]);
    const routes = allRoutes;
    // Ten entries; one for the card comes first, “Meine Startseite” opens the board’s tile management, “Meine Themen” follows, printing stands alone after “Meine Daten”, installing under “Hilfe”.
    expect(routes).toEqual([f.pfade.karteVerwalten, `${f.pfade.tafel}#kacheln-anordnen`, f.pfade.themen, f.pfade.ton, f.pfade.sprache, f.pfade.darstellung, f.pfade.sicherung, boardsPrintPath(language), f.pfade.anleitung, f.pfade.info]);
    // One row for the card; behind it edit and save, and nothing that belongs to showing or advertising the card.
    const manage = page(f.pfade.karteVerwalten);
    expect([...manage.matchAll(/<a href="([^"]+)" class="app-entry app-path-link[^"]*"/g)].map((m) => m[1])).toEqual([f.pfade.karteBearbeiten, f.pfade.karteSpeichern]);
    for (const other of ['data-app-card-read', 'data-app-card-preview', 'data-app-cardlanguage', 'data-app-recommend']) expect(manage, other).not.toContain(other);
    // Editor and “Save & share” belong to the card; opened from the settings, they lead back there (e2e/card.e2e.ts).
    for (const path of [f.pfade.karteBearbeiten, f.pfade.karteSpeichern]) expect(page(path), path).toContain(`data-app-back-too="${JSON.stringify([f.pfade.karteVerwalten]).replaceAll('"', '&quot;')}"`);
    expect(page(f.pfade.karteBearbeiten)).toContain(`href="${f.pfade.karte}" class="app-back"`);
    for (const path of [routes[0]!, ...routes.slice(2)]) expect(page(path), path).toContain(`href="${f.pfade.hilfe}" class="app-back"`);
    const infoRoutes = [...page(f.pfade.info).matchAll(/<a href="([^"]+)" class="app-entry app-path-link[^"]*"/g)].map((m) => m[1]);
    expect(infoRoutes.slice(0, 4)).toEqual([f.pfade.geschichte, f.pfade.fachkraefte, f.pfade.rueckmeldung, f.pfade.technik]);
    for (const path of infoRoutes.slice(0, 4)) expect(page(path), path).toContain(`href="${f.pfade.info}" class="app-back"`);
    const helpRoutes = [...page(f.pfade.anleitung).matchAll(/<a href="([^"]+)" class="app-entry app-path-link[^"]*"/g)].map((m) => m[1]);
    expect(helpRoutes).toEqual([f.pfade.hilfeKacheln, f.pfade.hilfeSchreiben, f.pfade.hilfeZeichnen, readingPaths(language).help, f.pfade.wortFinden, f.pfade.hilfeKarte, f.pfade.hilfeEigene, f.pfade.hilfeThemen, f.pfade.install, f.pfade.tonhilfe, f.pfade.angehoerige]);
    for (const path of helpRoutes.filter((w) => w !== f.pfade.tonhilfe)) expect(page(path), path).toContain(`href="${f.pfade.anleitung}" class="app-back"`);
    // “Kein Ton?” has three origins: without history to the sound page, otherwise back to where one came from.
    const soundBack = page(f.pfade.tonhilfe).match(/<a href="([^"]+)" class="app-back"[^>]*data-app-back-too="([^"]*)"/)!;
    expect(soundBack[1]).toBe(f.pfade.ton);
    expect(JSON.parse(soundBack[2]!.replaceAll('&quot;', '"'))).toEqual([f.pfade.stimme, f.pfade.anleitung]);
    expect(page(f.pfade.karte)).toContain(`href="${f.pfade.tafel}" class="app-back"`);
    const professionalRoutes = [...page(f.pfade.fachkraefte).matchAll(/<a href="([^"]+)" class="app-entry app-path-link[^"]*"/g)].map((m) => m[1]);
    expect(professionalRoutes).toEqual([f.pfade.forschung, boardsPrintPath(language), f.pfade.karte, f.pfade.angehoerige, f.pfade.kontakt]);
    for (const path of [f.pfade.forschung, f.pfade.kontakt]) expect(page(path), path).toContain(`href="${f.pfade.fachkraefte}" class="app-back"`);
    expect(page(f.pfade.lizenzen)).toContain(`href="${f.pfade.technik}" class="app-back"`);
    expect(overview).not.toContain('class="app-tab"');
    expect(overview).toContain(`href="${f.pfade.tafel}" class="app-back"`);
    expect(overview).not.toContain('data-app-settings-link');
    for (const path of [f.pfade.karteVerwalten, ...routes.slice(2), f.pfade.karteSpeichern, f.pfade.karte, f.pfade.install, f.pfade.fachkraefte, f.pfade.wortFinden, f.pfade.tonhilfe, f.pfade.kontakt]) {
      expect(page(path), path).not.toContain('class="app-tab"');
      expect(page(path), path).not.toContain('data-app-settings-link');
    }
    expect(overview).not.toContain('data-app-install-direct');
    expect(page(f.pfade.install)).toContain('data-app-install-button');
    // Lock screen and print are ways to save the card.
    for (const path of [f.pfade.ausweis, f.pfade.karteDrucken]) expect(page(path)).toContain(`href="${f.pfade.karteSpeichern}" class="app-back"`);
  });

  // 08.12.2026: the same image and word does the same everywhere; folders carry an arrow.
  it.each(LANGUAGES)('opens the aphasia card from the header of the board and marks folders (%s)', (language) => {
    const f = appContent(language);
    expect(page(f.pfade.tafel)).toContain(`<a href="${f.pfade.karte}" class="app-header-action app-idcard-banner"`);
    expect(page(f.pfade.tafel)).not.toContain('class="app-foldersign"');
  });

  it.each(LANGUAGES)('separates sound, voice choice and sound help onto own pages (%s)', (language) => {
    const f = appContent(language);
    expect(page(f.pfade.tonhilfe), f.pfade.stimme).toContain(`href="${f.pfade.stimme}"`);
    expect(page(f.pfade.stimme), f.pfade.stimme).toContain(`href="${f.pfade.ton}" class="app-back"`);
    expect(page(f.pfade.ton), f.pfade.ton).toContain(`href="${f.pfade.stimme}"`);
    expect(page(f.pfade.stimme), f.pfade.stimme).toContain(`href="${f.pfade.stimmenNeu}"`);
    // Adding voices is only reachable via the voice choice (task 15.12.2026), no longer directly from the sound help.
    expect(page(f.pfade.tonhilfe), f.pfade.tonhilfe).not.toContain(`href="${f.pfade.stimmenNeu}"`);
    expect(page(f.pfade.stimmenNeu), f.pfade.stimmenNeu).toContain(`href="${f.pfade.stimme}" class="app-back"`);
    expect(page(f.pfade.tonhilfe), f.pfade.tonhilfe).not.toContain('<section data-app-voices-device');
    expect(page(f.pfade.stimme), f.pfade.stimme).not.toContain('data-app-settings-link');
    expect(page(f.pfade.ton), f.pfade.tonhilfe).toContain(`href="${f.pfade.tonhilfe}"`);
    expect(page(f.pfade.tonhilfe), f.pfade.tonhilfe).toContain(`href="${f.pfade.ton}" class="app-back"`);
    expect(page(f.pfade.tonhilfe), f.pfade.tonhilfe).not.toContain('data-app-settings-link');
  });

  /** No accordions (Marc, 07.12.2026): navigation, selection, action and back are the only patterns.
   *  Exception: the card editor (Marc, 07.12.2026). */
  it.each(LANGUAGES)('expands nothing anywhere and leaves no placeholders (%s)', (language) => {
    for (const path of offlinePages(language)) {
      const content = page(path).match(/<main[\s\S]*<\/main>/)![0];
      const { karte: card } = appContent(language).pfade;
      // The research page is a page of the website that is only stored for offline use.
      if (path !== card && path !== backgroundTexts(language).path) expect(content, path).not.toMatch(/<details/);
      expect(content.replace(/<(script|style)[\s\S]*?<\/\1>/g, ''), path).not.toMatch(/>[^<]*\{(mehr|reiter|ton|an|name)\}/);
    }
  });

  it('rotates image and text together in the large display and protects safe areas', () => {
    const board = page('/');
    expect(board).toContain('data-app-large-stage');
    const cssLinks = [...board.matchAll(/href="(\/_astro\/[^"]+\.css)"/g)].map((m) => readFileSync(resolve(dist, m[1].replace(/^\//, '')), 'utf8')).join('\n');
    expect(cssLinks).toContain('env(safe-area-inset-top');
    expect(cssLinks).toContain('env(safe-area-inset-bottom');
  });
});

describe('Sprechhilfe: large display', () => {
  it('has no button for flipping; the phone is turned by hand (decision 04.12.2026)', () => {
    expect(read('src/components/AppLayout.astro')).not.toMatch(/umdrehen/i);
    expect(read('src/lib/client/app.ts')).not.toMatch(/umdrehen/i);
  });
});

describe('Sprechhilfe: tile images', () => {
  it('every language loads only images that exist', () => {
    for (const language of LANGUAGES) {
      const missing = offlineImages(language).filter((path) => !existsSync(`public${path.split('?')[0]}`));
      expect(missing, language).toEqual([]);
    }
  });
});

describe.skipIf(!existsSync(resolve(dist, 'index.html')))('Tap for Words: direct start without a blocking first-info popup', () => {
  it.each(LANGUAGES)('%s: start page omits the claim in the header and a first-info modal', (language) => {
    const html = readFileSync(resolve(dist, `.${appContent(language).basis}index.html`), 'utf8');
    expect(html).not.toContain('data-app-walkthrough');
    expect(html).not.toContain('data-app-firstinfo');
  });
});

describe.skipIf(!existsSync(dist))('Voice on the device', () => {
  it('caches exactly the computation files that its worker loads', () => {
    const astro = resolve(dist, '_astro');
    const scripts = readdirSync(astro).filter((n) => n.endsWith('.js'));
    const wasm = (name: string) => [...readFileSync(resolve(astro, name), 'utf8').matchAll(/\/_astro\/(?:ort-wasm|espeak-ng)[\w.-]*\.wasm/g)].map((t) => t[0]);
    const worker = scripts.filter((n) => n.startsWith('tts-worker')).flatMap(wasm);
    const page = new Set(scripts.filter((n) => !n.startsWith('tts-worker')).flatMap(wasm));
    expect(worker.length).toBeGreaterThanOrEqual(2);
    for (const path of worker) expect(page, path).toContain(path);
  });

  it('sets Cache-Control: no-cache for all 9 sw.js and links correctly in datenschutz.astro', () => {
    const headers = read('public/_headers');
    for (const s of LANGUAGES) {
      const sw = `${appContent(s).basis}sw.js`;
      expect(headers, sw).toContain(`${sw}\n  Cache-Control: no-cache`);
    }
    const ds = readFileSync(resolve(dist, 'de/privacy/index.html'), 'utf8');
    expect(ds).toContain('href="/de/help/feedback/"');
    expect(ds).not.toContain('href="/rueckmeldung/"');
  });

  it('uses Tap for Words consistently in navigation, about, research and contact pages', () => {
    for (const s of LANGUAGES) {
      const about = readFileSync(resolve(dist, siteTexts(s).pfade.ueber.slice(1), 'index.html'), 'utf8');
      expect(about, s).toContain('Tap for Words');
      expect(about, s).not.toContain('Über die Sprechhilfe');
      expect(about, s).not.toContain('Was die Sprechhilfe kann');
      expect(about, s).not.toContain('Forschung und Entwicklungsstand');
    }
    for (const s of ['de', 'fr', 'en'] as const) {
      const f = readFileSync(resolve(dist, backgroundTexts(s).path.slice(1), 'index.html'), 'utf8');
      expect(f, s).toContain('Tap for Words');
      expect(f, s).not.toContain('Angebot von Schlaganfall Navigator');
      expect(f, s).not.toContain('service de Schlaganfall Navigator');
      expect(f, s).not.toContain('provided by Schlaganfall Navigator');
    }
  });

  it.each(LANGUAGES)('shows the V2 aphasia card in the home banner, in the desktop column and in the settings (%s)', (language) => {
    const page = (path: string) => readFileSync(resolve(dist, path.replace(/^\//, ''), 'index.html'), 'utf8');
    const f = appContent(language);
    const board = page(f.pfade.tafel);
    expect(board).toContain('class="app-header-action app-idcard-banner"');
    expect(board).toContain(f.boardPage.cardShort);
    expect(board).toContain('class="app-column-rows"');
    expect(board).not.toContain('#uh-aphasia-card');
    const card = page(f.pfade.karte);
    expect(card).not.toContain('Card preview');
    expect(card).not.toContain('Kartenvorschau');
    expect(card).toContain(`href="${f.pfade.karteBearbeiten}"`);
    expect(card).toContain(`href="${f.pfade.karteSpeichern}"`);
    const save = page(f.pfade.karteSpeichern);
    for (const path of [f.pfade.ausweis, f.pfade.karteDrucken]) expect(save).toContain(`href="${path}"`);
    const edit = page(f.pfade.karteBearbeiten);
    expect(edit).not.toContain('<details');
    expect(edit).toContain(`href="${f.pfade.karte}"`);
    // The voice is back (Marc, 27.12.2026); lock screen and print have their own places (Marc, handover V2, 27.12.2026).
    for (const path of [f.pfade.ausweis, f.pfade.karteDrucken]) expect(edit.match(/<main[\s\S]*<\/main>/)![0]).not.toContain(`href="${path}"`);
    const print = page(f.pfade.karteDrucken);
    expect(print).toContain('data-app-card-print');
    expect(print).toContain('data-app-print');
  });

  it.each(['de', 'fr', 'en'] as const)('anchors #uh-aphasia-card and separate Simmons-Mackie sources on Research & evaluation (%s)', (language) => {
    const page = (path: string) => readFileSync(resolve(dist, path.replace(/^\//, ''), 'index.html'), 'utf8');
    const html = page(backgroundTexts(language).path);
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
    const expectedQuery = '@media screen and (min-width: 80rem) and (min-height: 40rem) and (hover: hover) and (pointer: fine) and (not (any-pointer: coarse)) and (not (display-mode: standalone))';
    for (const file of [
      'src/components/AppLayout.astro',
      'src/components/app/DesktopColumn.astro',
      'src/components/app/AppHeader.astro',
      'src/components/app/InstallSteps.astro',
    ]) {
      const source = read(file);
      expect(source, file).toContain(expectedQuery);
      expect(source, file).not.toMatch(/@media screen and \(min-width: 64rem\) and \(min-height: 40rem\) and \(pointer: fine\)/);
      expect(source, file).not.toMatch(/@media screen and \(min-width: 64rem\) and \(min-height: 40rem\) and \(hover: hover\)/);
    }
    const homePageTs = read('src/lib/client/sheet.ts');
    expect(homePageTs).toContain("from '../desktop'");
    expect(homePageTs).not.toContain('const DESKTOP =');
    const frame = read('src/components/AppLayout.astro');
    expect(frame).toContain('--app-tablet-max:');
    expect(frame).toContain('--app-tablet-reading:');
  });
});

describe('Voices by device region', () => {
  it('prefers the device region over the fixed order', async () => {
    const { localVoices: local, setDevicesLanguages } = await import('../voice');
    const voices = [
      { lang: 'en-GB', localService: true, name: 'Daniel', voiceURI: 'daniel' },
      { lang: 'en-US', localService: true, name: 'Samantha', voiceURI: 'samantha' },
    ];
    expect(local(voices, 'en')[0].voiceURI).toBe('samantha');
    setDevicesLanguages(['en-GB', 'en']);
    expect(local(voices, 'en')[0].voiceURI).toBe('daniel');
    setDevicesLanguages([]);
  });
});

describe('Sprechhilfe: Brazilian Portuguese', () => {
  it('contains no European forms', () => {
    const withoutPrompts = JSON.stringify(appContent('pt'), (k, v) => (k.startsWith('prompt') ? undefined : v));
    expect(withoutPrompts).not.toMatch(/ecrã|telemóvel|[Dd]efinições|[Gg]uard(ar|ada|e)\b|ligações|moradas/);
  });
});
