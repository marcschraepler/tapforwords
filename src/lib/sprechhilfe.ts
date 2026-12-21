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
 * Texts per language are in sprechhilfe-texte/, here only symbols, order and paths.
 */
import { ZAHLEN } from './kommunikationstafel';
import { SPRACHEN, SPRECHHILFE_BASEN, type Sprache } from './sprechhilfe-basen';
import { baueBibliothek } from './sprechhilfe-bibliothek';
import { de, type SituationText, type SprechhilfeTexte } from './sprechhilfe-texte/de';
import { en } from './sprechhilfe-texte/en';
import { fr } from './sprechhilfe-texte/fr';
import { it } from './sprechhilfe-texte/it';
import { nl } from './sprechhilfe-texte/nl';
import { pl } from './sprechhilfe-texte/pl';
import { pt } from './sprechhilfe-texte/pt';
import { es } from './sprechhilfe-texte/es';
import { sv } from './sprechhilfe-texte/sv';

export { SPRACHEN, SPRECHHILFE_BASEN, type Sprache, type SprechhilfeTexte };
export { STANDARD_START_IDS, THEMA_IDS, SKALA_IDS, SITUATION_ZU_KATEGORIE, situationsAussagen, type AussagenBibliothek, type BibliothekAussage, type BibliothekKategorie, type KategorieId } from './sprechhilfe-bibliothek';

export interface Satz {
  /** Short word on the field. */
  wort?: string;
  /** What is shown large and spoken. */
  text: string;
  symbol?: string;
}

const bild = (...namen: string[]) => namen.map((n) => `bild:${n}`);
const AUSWEIS = 'bild:ausweis';

/** Painted pictograms (public/sprechhilfe-bilder/kacheln/, Marc 05.12.2026), the same per position in every language. */
const SYMBOLE = {
  tafel: [...bild('schmerzen', 'durst'), 'bild:toilette', ...bild('hilfe')],
  esGehtUm: bild('person', 'ort', 'zeitpunkt', 'problem', 'frage', 'schoen'),
  gespraechshilfe: bild('verstehe', 'noch-einmal', 'langsamer', 'warten', 'zeit', 'nicht-das', 'fast-richtig', 'ja-oder-nein', 'zeigen', 'aufschreiben'),
};

/** Symbols per place; `felder` and `saetze` per position, where the place has them. */
const ORTE: Record<SituationText['art'], { symbol: string; felder?: string[]; saetze?: string[] }> = {
  zuhause: {
    symbol: 'bild:zuhause',
    felder: bild('freude', 'traurig', 'wuetend', 'angst', 'gefaellt', 'gefaellt-nicht'),
    saetze: bild('mitreden', 'entscheiden', 'erzaehlen', 'wiedersehen', 'danke', 'zusammen'),
  },
  station: {
    symbol: 'bild:station',
    felder: bild('hunger', 'kalt', 'warm', 'muede'),
    saetze: bild('aufstehen', 'hinlegen', 'waschen', 'licht-aus', 'nicht-schlafen', 'familie-anrufen', 'erklaeren', 'ruhe'),
  },
  arzt: { symbol: 'bild:arzt', saetze: [AUSWEIS, ...bild('langsamer', 'aufschreiben', 'mit-mir-reden', 'rezept', 'ueberweisung', 'therapie', 'was-nun')] },
  amt: { symbol: 'bild:amt', saetze: [AUSWEIS, ...bild('zeit', 'einfach', 'schriftlich', 'antrag', 'brief', 'begleitung', 'termin')] },
  einkauf: { symbol: 'bild:einkauf', saetze: [AUSWEIS, ...bild('rezept', 'abholen', 'suche', 'preis', 'karte', 'betrag', 'danke')] },
  unterwegs: { symbol: 'bild:unterwegs', saetze: [AUSWEIS, ...bild('verlaufen', 'weg-zeigen', 'haltestelle', 'toilette', 'zuhause', 'taxi', 'danke')] },
};

export type Satzanfang = SprechhilfeTexte['satzanfaenge'][number];
export const satzVon = (a: Satzanfang, ergaenzung: string) => `${a.anfang} ${ergaenzung}${a.ende}`;

export const SEITEN_SCHLUESSEL = ['tafel', 'schreiben', 'zeichnen', 'hilfe', 'sprache', 'darstellung', 'ton', 'stimme', 'stimmenNeu', 'tonhilfe', 'install', 'sicherung', 'tafelDrucken', 'wortFinden', 'info', 'geschichte', 'fachkraefte', 'grundlagen', 'forschung', 'einsatz', 'technik', 'entstehung', 'zuruecksetzen', 'kontakt', 'anleitung', 'hilfeKacheln', 'hilfeEigene', 'hilfeAnordnen', 'hilfeSchreiben', 'hilfeZeichnen', 'hilfeKarte', 'angehoerige', 'lizenzen', 'rueckmeldung', 'ausweis', 'karte', 'karteBearbeiten', 'karteDrucken'] as const;
export type SeitenSchluessel = (typeof SEITEN_SCHLUESSEL)[number];

function baue(sprache: Sprache, t: SprechhilfeTexte) {
  const basis = SPRECHHILFE_BASEN[sprache];
  const slugs = en.slugs;
  const pfade: Record<SeitenSchluessel, string> = {
    tafel: basis,
    schreiben: `${basis}${slugs.schreiben}/`,
    zeichnen: `${basis}${slugs.zeichnen}/`,
    hilfe: `${basis}${slugs.hilfe}/`,
    ...(Object.fromEntries((['sprache', 'darstellung', 'ton', 'stimme', 'stimmenNeu', 'tonhilfe', 'install', 'sicherung', 'tafelDrucken', 'wortFinden', 'info', 'geschichte', 'lizenzen', 'rueckmeldung', 'forschung', 'kontakt', 'fachkraefte', 'grundlagen', 'einsatz', 'technik', 'entstehung', 'zuruecksetzen', 'anleitung', 'hilfeKacheln', 'hilfeEigene', 'hilfeAnordnen', 'hilfeSchreiben', 'hilfeZeichnen', 'hilfeKarte', 'angehoerige'] as const).map((k) => [k, `${basis}${slugs.hilfe}/${slugs[k]}/`])) as Record<'sprache' | 'darstellung' | 'ton' | 'stimme' | 'stimmenNeu' | 'tonhilfe' | 'install' | 'sicherung' | 'tafelDrucken' | 'wortFinden' | 'info' | 'geschichte' | 'lizenzen' | 'rueckmeldung' | 'forschung' | 'kontakt' | 'fachkraefte' | 'grundlagen' | 'einsatz' | 'technik' | 'entstehung' | 'zuruecksetzen' | 'anleitung' | 'hilfeKacheln' | 'hilfeEigene' | 'hilfeAnordnen' | 'hilfeSchreiben' | 'hilfeZeichnen' | 'hilfeKarte' | 'angehoerige', string>),
    ausweis: `${basis}${slugs.ausweis}/`,
    karte: `${basis}${slugs.karte}/`,
    karteBearbeiten: `${basis}${slugs.karte}/${slugs.karteBearbeiten}/`,
    karteDrucken: `${basis}${slugs.karte}/${slugs.karteDrucken}/`,
  };
  const mitSymbol = <T extends object>(liste: T[], symbole: string[]) => liste.map((s, i) => ({ ...s, symbol: symbole[i] }));
  const situationen = t.situationen.map((s) => {
    const ort = ORTE[s.art];
    return {
      ...s,
      symbol: ort.symbol,
      felder: mitSymbol(s.felder ?? [], ort.felder ?? []) as Satz[],
      saetze: mitSymbol(s.saetze, ort.saetze ?? []) as Satz[],
    };
  });

  const bibliothek = baueBibliothek(t, sprache);

  return {
    ...t,
    sprache,
    basis,
    url: `https://tapforwords.app${basis}`,
    pfade,
    bibliothek,
    /**
     * „Ja“, „Nein“ and „Weiß nicht“ sit at the top of Start (Marc, 08.12.2026). The third answer
     * belongs there because Yes and No alone make „Weiß nicht“ look like agreement
     * or refusal (Supported Conversation, Kagan 2001, PMID 11407567).
     * A Yes does not count as reliable consent: the tool does not quiz anyone.
     */
    antworten: t.antworten as Satz[],
    /** What cannot wait comes before any choice of place. */
    tafel: mitSymbol(t.tafel, SYMBOLE.tafel),
    /** „Es geht um …“: so that the other person can guess and ask in a targeted way (Chat Help in Aphasia Duo). */
    esGehtUm: mitSymbol(t.esGehtUm, SYMBOLE.esGehtUm),
    /** Repairing misunderstandings: secure understanding, control the pace, ask for help. */
    gespraechshilfe: mitSymbol(t.gespraechshilfe, SYMBOLE.gespraechshilfe),
    /**
     * Three levels as growing circles with a word, without numbers: someone unsure with numbers
     * can still show „wenig“ or „sehr“. Nothing is stored or evaluated;
     * the scale does not replace a pain or well-being instrument.
     */
    skala: t.skala.map((s, stufe) => ({ ...s, stufe })),
    /**
     * The board is organised by places instead of parts of speech (professional feedback 04.12.2026,
     * modelled on the Swedish aphasia association). „Zuhause“ carries feelings and
     * joining in: people with aphasia do not only want to be cared for (Fried-Oken
     * 2015); the other person there is the family, hence „du“.
     */
    situationen,
    buchstaben: t.buchstaben.split(''),
    zahlen: ZAHLEN,
  };
}

const FASSUNGEN = {
  de: baue('de', de),
  fr: baue('fr', fr),
  it: baue('it', it),
  en: baue('en', en),
  sv: baue('sv', sv),
  es: baue('es', es),
  pt: baue('pt', pt),
  nl: baue('nl', nl),
  pl: baue('pl', pl),
};

/**
 * The card for the other person (`karte`) uses the well-evidenced techniques of
 * conversation partner support (Kagan 2001, PMID 11407567; Simmons-Mackie
 * 2010, PMID 21112422; 2016, PMID 27117383): speak slowly, ask yes-or-no
 * questions, allow time; cut down to three requests (Marc, 05.12.2026). Sentence starters with
 * few completions: two taps instead of one sentence (Aphasia Duo, Speech Assistant AAC).
 */
export const sprechhilfe = (sprache: Sprache) => FASSUNGEN[sprache];

/** Painted pictures for own tiles, named after the word of a built-in tile with the same picture. */
export function bildwahl(sprache: Sprache): { name: string; wort: string }[] {
  const f = sprechhilfe(sprache);
  const kacheln = [
    ...f.bibliothek.aussagen,
    ...f.situationen.map((s) => ({ wort: s.kurz, symbol: s.symbol })),
    ...f.esGehtUm,
  ];
  const namen = new Map<string, string>();
  for (const { symbol, wort } of kacheln) {
    if (!symbol || !wort || symbol === AUSWEIS) continue;
    const name = symbol.replace(/^bild:/, '');
    if (!namen.has(name)) namen.set(name, wort);
  }
  return [...namen].map(([name, wort]) => ({ name, wort }));
}

/** Background picture for the lock screen (scripts/generate-sprechhilfe-og.mjs). */
export function ausweisBild(sprache: Sprache) {
  const datei = `${sprechhilfe(sprache).ausweisseite.datei}.png`;
  return { src: `/sprechhilfe-bilder/sperrbildschirm-${sprache}.png?v=${SPRECHHILFE_OG_VERSION}`, datei };
}

export function seitenPfad(sprache: Sprache, seite: SeitenSchluessel): string {
  return sprechhilfe(sprache).pfade[seite];
}

/** Counterparts of the same page per language for `hreflang`; German is the fallback. */
export function hreflangPaar(seite: SeitenSchluessel) {
  const url = (s: Sprache) => `https://tapforwords.app${seitenPfad(s, seite)}`;
  return [
    ...SPRACHEN.map((s) => ({ hreflang: s as string, href: url(s) })),
    { hreflang: 'x-default', href: url('en') },
  ];
}

/** Increment after every run of scripts/generate-sprechhilfe-og.mjs: messengers keep preview images for weeks. */
export const SPRECHHILFE_OG_VERSION = '2026-12-17';

/** Preview image when sharing. */
export function vorschaubild(sprache: Sprache) {
  const f = sprechhilfe(sprache);
  return {
    bild: `/og/sprechhilfe-${sprache}.png?v=${SPRECHHILFE_OG_VERSION}`,
    alt: `${f.vorschaubild.fuss}. ${f.vorschaubild.alt.replace('{satz}', f.tafel[1].text)}`,
  };
}

export { EIGENE_MAX_ANZAHL, EIGENE_MAX_LAENGE } from './sprechhilfe-grenzen';
