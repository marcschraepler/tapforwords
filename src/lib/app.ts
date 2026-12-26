/**
 * Sprechhilfe (/sprechhilfe/, 02.12.2026): full-screen tool for people with
 * aphasia. Tapping shows a phrase large and speaks it on request.
 * Discovery and rationale in the Notion roadmap entry „Aphasie: schlanke Hilfe
 * beim Sprechen und Verstehen“.
 *
 * Intended purpose: everyday aid for communication. No diagnosis, no therapy,
 * no exercise: hence only phrases a person wants to say themselves, never a
 * question about condition or symptoms that the tool evaluates.
 *
 * Texts per language are in texts/, here only symbols, order and paths.
 */
import { NUMBERS } from './communication-board';
import { languageAlternates, LANGUAGES, APP_BASES, type Language } from './bases';
import { buildLibrary } from './library';
import { de, type SituationText, type AppTexts } from './texts/de';
import { en } from './texts/en';
import { fr } from './texts/fr';
import { it } from './texts/it';
import { nl } from './texts/nl';
import { pl } from './texts/pl';
import { pt } from './texts/pt';
import { es } from './texts/es';
import { sv } from './texts/sv';
import { tr } from './texts/tr';
import { uk } from './texts/uk';
import { ru } from './texts/ru';
import { zh } from './texts/zh';

export { LANGUAGES, APP_BASES, type Language, type AppTexts };
import type { LibraryPhrase } from './library';
export { DEFAULT_START_IDS, TOPIC_IDS, SCALE_IDS, SITUATION_TO_CATEGORY, situationsPhrases, type PhrasesLibrary, type LibraryPhrase, type LibraryCategory, type CategoryId } from './library';

export interface Sentence {
  /** Short word on the field. */
  wort?: string;
  /** What is shown large and spoken. */
  text: string;
  symbol?: string;
}

const image = (...names: string[]) => names.map((n) => `bild:${n}`);
const APHASIA_CARD = 'bild:ausweis';

/** Painted pictograms (public/sprechhilfe-bilder/kacheln/, Marc 05.12.2026), the same per position in every language. */
const SYMBOLS = {
  tafel: [...image('schmerzen', 'durst'), 'bild:toilette', ...image('hilfe')],
  esGehtUm: image('person', 'ort', 'zeitpunkt', 'problem', 'frage', 'schoen'),
  gespraechshilfe: image('verstehe', 'noch-einmal', 'langsamer', 'warten', 'zeit', 'nicht-das', 'fast-richtig', 'ja-oder-nein', 'zeigen', 'aufschreiben', 'thema', 'aufhoeren'),
};

/** Symbols per place; `felder` and `saetze` per position, where the place has them. */
const PLACES: Record<SituationText['art'], { symbol: string; felder?: string[]; saetze?: string[] }> = {
  zuhause: {
    symbol: 'bild:zuhause',
    felder: image('freude', 'traurig', 'wuetend', 'angst', 'gefaellt', 'gefaellt-nicht'),
    saetze: image('mitreden', 'entscheiden', 'erzaehlen', 'wiedersehen', 'danke', 'zusammen', 'gespraech', 'andere-meinung'),
  },
  station: {
    symbol: 'bild:station',
    felder: image('hunger', 'kalt', 'warm', 'muede'),
    saetze: image('aufstehen', 'hinlegen', 'waschen', 'licht-aus', 'nicht-schlafen', 'familie-anrufen', 'erklaeren', 'ruhe'),
  },
  arzt: { symbol: 'bild:arzt', saetze: [APHASIA_CARD, ...image('langsamer', 'aufschreiben', 'mit-mir-reden', 'rezept', 'ueberweisung', 'therapie', 'was-nun')] },
  amt: { symbol: 'bild:amt', saetze: [APHASIA_CARD, ...image('zeit', 'einfach', 'schriftlich', 'antrag', 'brief', 'begleitung', 'termin')] },
  einkauf: { symbol: 'bild:einkauf', saetze: [APHASIA_CARD, ...image('rezept', 'abholen', 'suche', 'preis', 'karte', 'betrag', 'danke')] },
  unterwegs: { symbol: 'bild:unterwegs', saetze: [APHASIA_CARD, ...image('verlaufen', 'weg-zeigen', 'haltestelle', 'toilette', 'zuhause', 'taxi', 'danke')] },
};

export type SentenceStarter = AppTexts['satzanfaenge'][number];
export { sentenceFrom } from './library';

export const PAGE_KEYS = ['tafel', 'schreiben', 'zeichnen', 'hilfe', 'sprache', 'darstellung', 'ton', 'stimme', 'stimmenNeu', 'tonhilfe', 'install', 'sicherung', 'tafelDrucken', 'wortFinden', 'info', 'geschichte', 'fachkraefte', 'grundlagen', 'forschung', 'einsatz', 'technik', 'entstehung', 'zuruecksetzen', 'kontakt', 'anleitung', 'hilfeKacheln', 'hilfeEigene', 'hilfeAnordnen', 'hilfeSchreiben', 'hilfeZeichnen', 'hilfeKarte', 'angehoerige', 'lizenzen', 'rueckmeldung', 'datenschutz', 'impressum', 'ausweis', 'karte', 'karteBearbeiten', 'karteDrucken'] as const;
export type PageKey = (typeof PAGE_KEYS)[number];

function build(language: Language, t: AppTexts) {
  const base = APP_BASES[language];
  const slugs = en.slugs;
  const paths: Record<PageKey, string> = {
    tafel: base,
    schreiben: `${base}${slugs.schreiben}/`,
    zeichnen: `${base}${slugs.zeichnen}/`,
    hilfe: `${base}${slugs.hilfe}/`,
    ...(Object.fromEntries((['sprache', 'darstellung', 'ton', 'stimme', 'stimmenNeu', 'tonhilfe', 'install', 'sicherung', 'tafelDrucken', 'wortFinden', 'info', 'geschichte', 'lizenzen', 'rueckmeldung', 'forschung', 'kontakt', 'fachkraefte', 'grundlagen', 'einsatz', 'technik', 'entstehung', 'zuruecksetzen', 'anleitung', 'hilfeKacheln', 'hilfeEigene', 'hilfeAnordnen', 'hilfeSchreiben', 'hilfeZeichnen', 'hilfeKarte', 'angehoerige'] as const).map((k) => [k, `${base}${slugs.hilfe}/${slugs[k]}/`])) as Record<'sprache' | 'darstellung' | 'ton' | 'stimme' | 'stimmenNeu' | 'tonhilfe' | 'install' | 'sicherung' | 'tafelDrucken' | 'wortFinden' | 'info' | 'geschichte' | 'lizenzen' | 'rueckmeldung' | 'forschung' | 'kontakt' | 'fachkraefte' | 'grundlagen' | 'einsatz' | 'technik' | 'entstehung' | 'zuruecksetzen' | 'anleitung' | 'hilfeKacheln' | 'hilfeEigene' | 'hilfeAnordnen' | 'hilfeSchreiben' | 'hilfeZeichnen' | 'hilfeKarte' | 'angehoerige', string>),
    datenschutz: `${base}privacy/`,
    impressum: `${base}legal-notice/`,
    ausweis: `${base}${slugs.ausweis}/`,
    karte: `${base}${slugs.karte}/`,
    karteBearbeiten: `${base}${slugs.karte}/${slugs.karteBearbeiten}/`,
    karteDrucken: `${base}${slugs.karte}/${slugs.karteDrucken}/`,
  };
  const withSymbol = <T extends object>(list: T[], symbols: string[]) => list.map((s, i) => ({ ...s, symbol: symbols[i] }));
  const situationen = t.situationen.map((s) => {
    const ort = PLACES[s.art];
    return {
      ...s,
      symbol: ort.symbol,
      felder: withSymbol(s.felder ?? [], ort.felder ?? []) as Sentence[],
      saetze: withSymbol(s.saetze, ort.saetze ?? []) as Sentence[],
    };
  });

  const library = buildLibrary(t, language);

  return {
    ...t,
    sprache: language,
    basis: base,
    url: `https://tapforwords.app${base}`,
    pfade: paths,
    library,
    /**
     * „Ja“, „Nein“ and „Weiß nicht“ sit at the top of Start (Marc, 08.12.2026). The third answer
     * belongs there because Yes and No alone make „Weiß nicht“ look like agreement
     * or refusal (Supported Conversation, Kagan 2001, PMID 11407567).
     * A Yes does not count as reliable consent: the tool does not quiz anyone.
     */
    antworten: t.antworten as Sentence[],
    /** What cannot wait comes before any choice of place. */
    tafel: withSymbol(t.tafel, SYMBOLS.tafel),
    /** „Es geht um …“: so that the other person can guess and ask in a targeted way (Chat Help in Aphasia Duo). */
    esGehtUm: withSymbol(t.esGehtUm, SYMBOLS.esGehtUm),
    /** Repairing misunderstandings: secure understanding, control the pace, ask for help. */
    gespraechshilfe: withSymbol(t.gespraechshilfe, SYMBOLS.gespraechshilfe),
    /**
     * Three levels as growing circles with a word, without numbers: someone unsure with numbers
     * can still show „wenig“ or „sehr“. Nothing is stored or evaluated;
     * the scale does not replace a pain or well-being instrument.
     */
    skala: t.skala.map((s, level) => ({ ...s, level })),
    /**
     * The board is organised by places instead of parts of speech (professional feedback 04.12.2026,
     * modelled on the Swedish aphasia association). „Zuhause“ carries feelings and
     * joining in: people with aphasia do not only want to be cared for (Fried-Oken
     * 2015); the other person there is the family, hence „du“.
     */
    situationen,
    buchstaben: t.buchstaben.split(''),
    zahlen: NUMBERS,
  };
}

const VERSIONS = {
  de: build('de', de),
  fr: build('fr', fr),
  it: build('it', it),
  en: build('en', en),
  sv: build('sv', sv),
  es: build('es', es),
  pt: build('pt', pt),
  nl: build('nl', nl),
  pl: build('pl', pl),
  tr: build('tr', tr),
  uk: build('uk', uk),
  ru: build('ru', ru),
  zh: build('zh', zh),
};

/**
 * The card for the other person (`karte`) uses the well-evidenced techniques of
 * conversation partner support (Kagan 2001, PMID 11407567; Simmons-Mackie
 * 2010, PMID 21112422; 2016, PMID 27117383): speak slowly, ask yes-or-no
 * questions, allow time; cut down to three requests (Marc, 05.12.2026). Sentence starters with
 * few completions: two taps instead of one sentence (Aphasia Duo, Speech Assistant AAC).
 */
export const appContent = (language: Language) => VERSIONS[language];

/**
 * The sentence a picture stands for, by ID and never by its text. Sentence templates (`vorlage-…`) mostly borrow a
 * picture drawn for another sentence, so they only count where nothing else uses it. Pictures shared by equals, such as
 * “Rezept” (needing or having one), get no sentence: the person decides what they mean.
 */
export function phraseOfSymbol(phrases: readonly LibraryPhrase[], name: string): LibraryPhrase | undefined {
  const all = phrases.filter((p) => p.symbol === `bild:${name}`);
  const own = all.filter((p) => !p.id.startsWith('vorlage-'));
  const candidates = own.length > 0 ? own : all;
  return candidates.find((p) => p.id === name) ?? (candidates.length === 1 ? candidates[0] : undefined);
}

/** Painted pictures for own tiles, named after the word of a built-in tile with the same picture. */
export function imageChoice(language: Language): { name: string; wort: string; text?: string }[] {
  const f = appContent(language);
  const tiles = [
    ...f.library.phrases,
    ...f.situationen.map((s) => ({ wort: s.kurz, symbol: s.symbol })),
    ...f.esGehtUm,
  ];
  const names = new Map<string, string>();
  for (const { symbol, wort: word } of tiles) {
    if (!symbol || !word || symbol === APHASIA_CARD) continue;
    const name = symbol.replace(/^bild:/, '');
    if (!names.has(name)) names.set(name, word);
  }
  // The template word is telegraphic (“Wo ist Arzt”); under the picture, the name of the place reads better.
  const doctor = f.situationen.find((s) => s.art === 'arzt');
  if (doctor && names.has('arzt')) names.set('arzt', doctor.kurz);
  return [...names].map(([name, word]) => ({ name, wort: word, text: phraseOfSymbol(f.library.phrases, name)?.text }));
}

/** Background picture for the lock screen (scripts/generate-og.mjs). */
export function aphasiaCardImage(language: Language) {
  const file = `${appContent(language).aphasiaCardPage.datei}.png`;
  return { src: `/sprechhilfe-bilder/sperrbildschirm-${language}.png?v=${APP_OG_VERSION}`, datei: file };
}

export function pagePath(language: Language, page: PageKey): string {
  return appContent(language).pfade[page];
}

export const hreflangPair = (page: PageKey) => languageAlternates((language) => pagePath(language, page));

/** Increment after every run of scripts/generate-og.mjs: messengers keep preview images for weeks. */
export const APP_OG_VERSION = '2026-12-26';

/** Preview image when sharing. */
export function previewImage(language: Language) {
  const f = appContent(language);
  return {
    bild: `/og/sprechhilfe-${language}.png?v=${APP_OG_VERSION}`,
    alt: `${f.previewImage.fuss}. ${f.previewImage.alt.replace('{satz}', f.tafel[1].text)}`,
  };
}

/** Preview image of the card page: shows the card itself instead of the board. */
export function cardPreviewImage(language: Language) {
  const { karte } = appContent(language);
  return { bild: `/og/aphasia-card-${language}.png?v=${APP_OG_VERSION}`, alt: `${karte.aphasiaCardTitle}: ${karte.titel} ${karte.kurz}` };
}

export { CUSTOM_MAX_COUNT, CUSTOM_MAX_LENGTH } from './limits';
