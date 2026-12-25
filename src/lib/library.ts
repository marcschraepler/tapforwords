/**
 * Central statement library of Tap for Words:
 * Decouples all 111 regular communication statements (incl. topics, intensity and
 * complete sentence templates) from place and page structures.
 * Every statement has a stable, language-independent ID, a pictogram or a
 * visual intensity level, an area of origin for data-minimal statistics and
 * any number of categories.
 */
import type { Language } from './bases';
import type { SituationText, AppTexts } from './texts/de';

export const CATEGORY_IDS = [
  'beduerfnisse',
  'verstaendigung',
  'gefuehle',
  'miteinander',
  'pflege',
  'zuhause',
  'arzt',
  'unterwegs',
  'einkaufen',
  'amt',
] as const;

export type CategoryId = (typeof CATEGORY_IDS)[number];

export interface LibraryCategory {
  id: CategoryId;
  titel: string;
}

export interface LibraryPhrase {
  id: string;
  wort: string;
  text: string;
  symbol?: string;
  level?: 0 | 1 | 2;
  area: string;
  categories: readonly CategoryId[];
  defaultOnStartPage?: boolean;
}

export interface PhrasesLibrary {
  categories: readonly LibraryCategory[];
  phrases: readonly LibraryPhrase[];
  byId: ReadonlyMap<string, LibraryPhrase>;
}

/**
 * Binding default layout of the board (3 × 6 tiles, direct statements only).
 * Page 1: immediate communication & basic needs
 * Page 2: needs, time & feelings/rating
 * Page 3: conversation sentences
 */
export const DEFAULT_START_IDS: readonly string[] = [
  'hilfe',
  'toilette',
  'durst',
  'schmerzen',
  'verstehe',
  'noch-einmal',
  'hunger',
  'zeit',
  'traurig',
  'freude',
  'gefaellt',
  'gefaellt-nicht',
  'langsamer',
  'ja-oder-nein',
  'nicht-das',
  'entscheiden',
  'mitreden',
  'mit-mir-reden',
];

type Source =
  | { origin: 'tafel'; index: number }
  | { origin: 'gespraechshilfe'; index: number }
  | { origin: 'esGehtUm'; index: number }
  | { origin: 'skala'; level: 0 | 1 | 2 }
  | { origin: 'vorlage'; group: number; index: number; indexByLanguage?: Partial<Record<Language, number>> }
  | { origin: 'situation'; ort: SituationText['art']; group: 'felder' | 'saetze'; index: number };

interface PhraseMeta {
  id: string;
  symbol?: string;
  level?: 0 | 1 | 2;
  area: string;
  categories: readonly CategoryId[];
  quelle: Source;
}

export const TOPIC_IDS: readonly string[] = [
  'thema-person',
  'thema-ort',
  'thema-zeit',
  'thema-problem',
  'thema-frage',
  'thema-schoen',
];

export const SCALE_IDS: readonly string[] = ['skala-wenig', 'skala-mittel', 'skala-viel'];

const DEFAULT_START_SET = new Set(DEFAULT_START_IDS);

const PHRASES_META: readonly PhraseMeta[] = [
  // --- Start default & immediate communication ---
  { id: 'hilfe', symbol: 'bild:hilfe', area: 'dringend', categories: ['beduerfnisse', 'pflege', 'unterwegs'], quelle: { origin: 'tafel', index: 3 } },
  { id: 'toilette', symbol: 'bild:toilette', area: 'dringend', categories: ['beduerfnisse', 'pflege', 'zuhause'], quelle: { origin: 'tafel', index: 2 } },
  { id: 'durst', symbol: 'bild:durst', area: 'dringend', categories: ['beduerfnisse', 'pflege', 'zuhause'], quelle: { origin: 'tafel', index: 1 } },
  { id: 'schmerzen', symbol: 'bild:schmerzen', area: 'dringend', categories: ['beduerfnisse', 'pflege', 'arzt'], quelle: { origin: 'tafel', index: 0 } },
  { id: 'verstehe', symbol: 'bild:verstehe', area: 'gespraechshilfe', categories: ['verstaendigung', 'arzt', 'amt'], quelle: { origin: 'gespraechshilfe', index: 0 } },
  { id: 'noch-einmal', symbol: 'bild:noch-einmal', area: 'gespraechshilfe', categories: ['verstaendigung', 'arzt', 'amt'], quelle: { origin: 'gespraechshilfe', index: 1 } },
  { id: 'hunger', symbol: 'bild:hunger', area: 'station', categories: ['beduerfnisse', 'pflege', 'zuhause'], quelle: { origin: 'situation', ort: 'station', group: 'felder', index: 0 } },
  { id: 'zeit', symbol: 'bild:zeit', area: 'gespraechshilfe', categories: ['verstaendigung', 'miteinander'], quelle: { origin: 'gespraechshilfe', index: 4 } },
  { id: 'traurig', symbol: 'bild:traurig', area: 'zuhause', categories: ['gefuehle', 'zuhause'], quelle: { origin: 'situation', ort: 'zuhause', group: 'felder', index: 1 } },
  { id: 'freude', symbol: 'bild:freude', area: 'zuhause', categories: ['gefuehle', 'zuhause'], quelle: { origin: 'situation', ort: 'zuhause', group: 'felder', index: 0 } },
  { id: 'gefaellt', symbol: 'bild:gefaellt', area: 'zuhause', categories: ['gefuehle', 'miteinander', 'zuhause'], quelle: { origin: 'situation', ort: 'zuhause', group: 'felder', index: 4 } },
  { id: 'gefaellt-nicht', symbol: 'bild:gefaellt-nicht', area: 'zuhause', categories: ['gefuehle', 'miteinander', 'zuhause'], quelle: { origin: 'situation', ort: 'zuhause', group: 'felder', index: 5 } },

  // --- Further communication & conversation ---
  { id: 'langsamer', symbol: 'bild:langsamer', area: 'gespraechshilfe', categories: ['verstaendigung', 'amt'], quelle: { origin: 'gespraechshilfe', index: 2 } },
  { id: 'warten', symbol: 'bild:warten', area: 'gespraechshilfe', categories: ['verstaendigung', 'miteinander'], quelle: { origin: 'gespraechshilfe', index: 3 } },
  { id: 'nicht-das', symbol: 'bild:nicht-das', area: 'gespraechshilfe', categories: ['verstaendigung'], quelle: { origin: 'gespraechshilfe', index: 5 } },
  { id: 'fast-richtig', symbol: 'bild:fast-richtig', area: 'gespraechshilfe', categories: ['verstaendigung'], quelle: { origin: 'gespraechshilfe', index: 6 } },
  { id: 'ja-oder-nein', symbol: 'bild:ja-oder-nein', area: 'gespraechshilfe', categories: ['verstaendigung', 'arzt'], quelle: { origin: 'gespraechshilfe', index: 7 } },
  { id: 'zeigen', symbol: 'bild:zeigen', area: 'gespraechshilfe', categories: ['verstaendigung'], quelle: { origin: 'gespraechshilfe', index: 8 } },
  { id: 'aufschreiben', symbol: 'bild:aufschreiben', area: 'gespraechshilfe', categories: ['verstaendigung', 'amt'], quelle: { origin: 'gespraechshilfe', index: 9 } },
  { id: 'anderes-thema', symbol: 'bild:thema', area: 'gespraechshilfe', categories: ['verstaendigung', 'miteinander'], quelle: { origin: 'gespraechshilfe', index: 10 } },
  { id: 'aufhoeren', symbol: 'bild:aufhoeren', area: 'gespraechshilfe', categories: ['verstaendigung', 'miteinander', 'pflege'], quelle: { origin: 'gespraechshilfe', index: 11 } },

  // --- Feelings & togetherness (formerly Home) ---
  { id: 'wuetend', symbol: 'bild:wuetend', area: 'zuhause', categories: ['gefuehle', 'zuhause'], quelle: { origin: 'situation', ort: 'zuhause', group: 'felder', index: 2 } },
  { id: 'angst', symbol: 'bild:angst', area: 'zuhause', categories: ['gefuehle', 'zuhause', 'pflege'], quelle: { origin: 'situation', ort: 'zuhause', group: 'felder', index: 3 } },
  { id: 'mitreden', symbol: 'bild:mitreden', area: 'zuhause', categories: ['miteinander', 'zuhause'], quelle: { origin: 'situation', ort: 'zuhause', group: 'saetze', index: 0 } },
  { id: 'entscheiden', symbol: 'bild:entscheiden', area: 'zuhause', categories: ['miteinander', 'zuhause', 'pflege'], quelle: { origin: 'situation', ort: 'zuhause', group: 'saetze', index: 1 } },
  { id: 'erzaehlen', symbol: 'bild:erzaehlen', area: 'zuhause', categories: ['miteinander', 'zuhause'], quelle: { origin: 'situation', ort: 'zuhause', group: 'saetze', index: 2 } },
  { id: 'wiedersehen', symbol: 'bild:wiedersehen', area: 'zuhause', categories: ['miteinander', 'gefuehle', 'zuhause'], quelle: { origin: 'situation', ort: 'zuhause', group: 'saetze', index: 3 } },
  { id: 'danke-familie', symbol: 'bild:danke', area: 'zuhause', categories: ['miteinander', 'zuhause'], quelle: { origin: 'situation', ort: 'zuhause', group: 'saetze', index: 4 } },
  { id: 'zusammen', symbol: 'bild:zusammen', area: 'zuhause', categories: ['miteinander', 'zuhause'], quelle: { origin: 'situation', ort: 'zuhause', group: 'saetze', index: 5 } },
  { id: 'neues', symbol: 'bild:gespraech', area: 'zuhause', categories: ['miteinander', 'zuhause'], quelle: { origin: 'situation', ort: 'zuhause', group: 'saetze', index: 6 } },
  { id: 'andere-meinung', symbol: 'bild:andere-meinung', area: 'zuhause', categories: ['miteinander', 'zuhause'], quelle: { origin: 'situation', ort: 'zuhause', group: 'saetze', index: 7 } },

  // --- Physical needs, health & care (formerly Ward) ---
  { id: 'kalt', symbol: 'bild:kalt', area: 'station', categories: ['beduerfnisse', 'pflege', 'zuhause'], quelle: { origin: 'situation', ort: 'station', group: 'felder', index: 1 } },
  { id: 'warm', symbol: 'bild:warm', area: 'station', categories: ['beduerfnisse', 'pflege', 'zuhause'], quelle: { origin: 'situation', ort: 'station', group: 'felder', index: 2 } },
  { id: 'muede', symbol: 'bild:muede', area: 'station', categories: ['beduerfnisse', 'gefuehle', 'pflege', 'zuhause'], quelle: { origin: 'situation', ort: 'station', group: 'felder', index: 3 } },
  { id: 'aufstehen', symbol: 'bild:aufstehen', area: 'station', categories: ['pflege', 'zuhause'], quelle: { origin: 'situation', ort: 'station', group: 'saetze', index: 0 } },
  { id: 'hinlegen', symbol: 'bild:hinlegen', area: 'station', categories: ['pflege', 'beduerfnisse', 'zuhause'], quelle: { origin: 'situation', ort: 'station', group: 'saetze', index: 1 } },
  { id: 'waschen', symbol: 'bild:waschen', area: 'station', categories: ['pflege', 'zuhause'], quelle: { origin: 'situation', ort: 'station', group: 'saetze', index: 2 } },
  { id: 'licht-aus', symbol: 'bild:licht-aus', area: 'station', categories: ['pflege', 'beduerfnisse', 'zuhause'], quelle: { origin: 'situation', ort: 'station', group: 'saetze', index: 3 } },
  { id: 'nicht-schlafen', symbol: 'bild:nicht-schlafen', area: 'station', categories: ['pflege', 'beduerfnisse'], quelle: { origin: 'situation', ort: 'station', group: 'saetze', index: 4 } },
  { id: 'familie-anrufen', symbol: 'bild:familie-anrufen', area: 'station', categories: ['pflege', 'miteinander'], quelle: { origin: 'situation', ort: 'station', group: 'saetze', index: 5 } },
  { id: 'erklaeren', symbol: 'bild:erklaeren', area: 'station', categories: ['pflege', 'verstaendigung', 'arzt'], quelle: { origin: 'situation', ort: 'station', group: 'saetze', index: 6 } },
  { id: 'ruhe', symbol: 'bild:ruhe', area: 'station', categories: ['beduerfnisse', 'pflege', 'zuhause'], quelle: { origin: 'situation', ort: 'station', group: 'saetze', index: 7 } },

  // --- At the doctor ---
  { id: 'arzt-langsamer', symbol: 'bild:langsamer', area: 'arzt', categories: ['arzt', 'verstaendigung'], quelle: { origin: 'situation', ort: 'arzt', group: 'saetze', index: 1 } },
  { id: 'arzt-aufschreiben', symbol: 'bild:aufschreiben', area: 'arzt', categories: ['arzt', 'verstaendigung'], quelle: { origin: 'situation', ort: 'arzt', group: 'saetze', index: 2 } },
  { id: 'mit-mir-reden', symbol: 'bild:mit-mir-reden', area: 'arzt', categories: ['arzt', 'miteinander', 'verstaendigung'], quelle: { origin: 'situation', ort: 'arzt', group: 'saetze', index: 3 } },
  { id: 'rezept-neu', symbol: 'bild:rezept', area: 'arzt', categories: ['arzt', 'pflege'], quelle: { origin: 'situation', ort: 'arzt', group: 'saetze', index: 4 } },
  { id: 'ueberweisung', symbol: 'bild:ueberweisung', area: 'arzt', categories: ['arzt', 'pflege'], quelle: { origin: 'situation', ort: 'arzt', group: 'saetze', index: 5 } },
  { id: 'therapie', symbol: 'bild:therapie', area: 'arzt', categories: ['arzt', 'pflege'], quelle: { origin: 'situation', ort: 'arzt', group: 'saetze', index: 6 } },
  { id: 'was-nun', symbol: 'bild:was-nun', area: 'arzt', categories: ['arzt', 'verstaendigung'], quelle: { origin: 'situation', ort: 'arzt', group: 'saetze', index: 7 } },

  // --- At a public office ---
  { id: 'amt-zeit', symbol: 'bild:zeit', area: 'amt', categories: ['amt', 'verstaendigung'], quelle: { origin: 'situation', ort: 'amt', group: 'saetze', index: 1 } },
  { id: 'einfach', symbol: 'bild:einfach', area: 'amt', categories: ['amt', 'verstaendigung'], quelle: { origin: 'situation', ort: 'amt', group: 'saetze', index: 2 } },
  { id: 'schriftlich', symbol: 'bild:schriftlich', area: 'amt', categories: ['amt', 'verstaendigung'], quelle: { origin: 'situation', ort: 'amt', group: 'saetze', index: 3 } },
  { id: 'antrag', symbol: 'bild:antrag', area: 'amt', categories: ['amt'], quelle: { origin: 'situation', ort: 'amt', group: 'saetze', index: 4 } },
  { id: 'brief', symbol: 'bild:brief', area: 'amt', categories: ['amt', 'verstaendigung'], quelle: { origin: 'situation', ort: 'amt', group: 'saetze', index: 5 } },
  { id: 'begleitung', symbol: 'bild:begleitung', area: 'amt', categories: ['amt', 'miteinander'], quelle: { origin: 'situation', ort: 'amt', group: 'saetze', index: 6 } },
  { id: 'termin', symbol: 'bild:termin', area: 'amt', categories: ['amt', 'arzt'], quelle: { origin: 'situation', ort: 'amt', group: 'saetze', index: 7 } },

  // --- Shopping & pharmacy ---
  { id: 'rezept-haben', symbol: 'bild:rezept', area: 'einkauf', categories: ['einkaufen'], quelle: { origin: 'situation', ort: 'einkauf', group: 'saetze', index: 1 } },
  { id: 'abholen', symbol: 'bild:abholen', area: 'einkauf', categories: ['einkaufen'], quelle: { origin: 'situation', ort: 'einkauf', group: 'saetze', index: 2 } },
  { id: 'suche', symbol: 'bild:suche', area: 'einkauf', categories: ['einkaufen'], quelle: { origin: 'situation', ort: 'einkauf', group: 'saetze', index: 3 } },
  { id: 'preis', symbol: 'bild:preis', area: 'einkauf', categories: ['einkaufen'], quelle: { origin: 'situation', ort: 'einkauf', group: 'saetze', index: 4 } },
  { id: 'karte', symbol: 'bild:karte', area: 'einkauf', categories: ['einkaufen'], quelle: { origin: 'situation', ort: 'einkauf', group: 'saetze', index: 5 } },
  { id: 'betrag', symbol: 'bild:betrag', area: 'einkauf', categories: ['einkaufen', 'verstaendigung'], quelle: { origin: 'situation', ort: 'einkauf', group: 'saetze', index: 6 } },
  { id: 'danke-geduld', symbol: 'bild:danke', area: 'einkauf', categories: ['miteinander', 'einkaufen', 'unterwegs'], quelle: { origin: 'situation', ort: 'einkauf', group: 'saetze', index: 7 } },

  // --- Out and about ---
  { id: 'verlaufen', symbol: 'bild:verlaufen', area: 'unterwegs', categories: ['unterwegs', 'beduerfnisse'], quelle: { origin: 'situation', ort: 'unterwegs', group: 'saetze', index: 1 } },
  { id: 'weg-zeigen', symbol: 'bild:weg-zeigen', area: 'unterwegs', categories: ['unterwegs', 'verstaendigung'], quelle: { origin: 'situation', ort: 'unterwegs', group: 'saetze', index: 2 } },
  { id: 'haltestelle', symbol: 'bild:haltestelle', area: 'unterwegs', categories: ['unterwegs'], quelle: { origin: 'situation', ort: 'unterwegs', group: 'saetze', index: 3 } },
  { id: 'wo-toilette', symbol: 'bild:toilette', area: 'unterwegs', categories: ['unterwegs', 'beduerfnisse'], quelle: { origin: 'situation', ort: 'unterwegs', group: 'saetze', index: 4 } },
  { id: 'nach-hause', symbol: 'bild:zuhause', area: 'unterwegs', categories: ['unterwegs', 'beduerfnisse'], quelle: { origin: 'situation', ort: 'unterwegs', group: 'saetze', index: 5 } },
  { id: 'taxi', symbol: 'bild:taxi', area: 'unterwegs', categories: ['unterwegs'], quelle: { origin: 'situation', ort: 'unterwegs', group: 'saetze', index: 6 } },

  // --- Topic („Es geht um …“) ---
  { id: 'thema-person', symbol: 'bild:person', area: 'es-geht-um', categories: ['verstaendigung'], quelle: { origin: 'esGehtUm', index: 0 } },
  { id: 'thema-ort', symbol: 'bild:ort', area: 'es-geht-um', categories: ['verstaendigung'], quelle: { origin: 'esGehtUm', index: 1 } },
  { id: 'thema-zeit', symbol: 'bild:zeitpunkt', area: 'es-geht-um', categories: ['verstaendigung'], quelle: { origin: 'esGehtUm', index: 2 } },
  { id: 'thema-problem', symbol: 'bild:problem', area: 'es-geht-um', categories: ['verstaendigung'], quelle: { origin: 'esGehtUm', index: 3 } },
  { id: 'thema-frage', symbol: 'bild:frage', area: 'es-geht-um', categories: ['verstaendigung'], quelle: { origin: 'esGehtUm', index: 4 } },
  { id: 'thema-schoen', symbol: 'bild:schoen', area: 'es-geht-um', categories: ['verstaendigung'], quelle: { origin: 'esGehtUm', index: 5 } },

  // --- Intensity („Wie sehr?“) ---
  { id: 'skala-wenig', level: 0, area: 'skala', categories: ['verstaendigung', 'beduerfnisse'], quelle: { origin: 'skala', level: 0 } },
  { id: 'skala-mittel', level: 1, area: 'skala', categories: ['verstaendigung', 'beduerfnisse'], quelle: { origin: 'skala', level: 1 } },
  { id: 'skala-viel', level: 2, area: 'skala', categories: ['verstaendigung', 'beduerfnisse'], quelle: { origin: 'skala', level: 2 } },

  // --- Sentence templates (deduplicated complete everyday sentences) ---
  { id: 'vorlage-spazieren', symbol: 'bild:unterwegs', area: 'satzanfang', categories: ['unterwegs', 'zuhause'], quelle: { origin: 'vorlage', group: 0, index: 3 } },
  { id: 'vorlage-telefonieren', symbol: 'bild:familie-anrufen', area: 'satzanfang', categories: ['miteinander', 'zuhause'], quelle: { origin: 'vorlage', group: 0, index: 4 } },
  { id: 'vorlage-fernsehen', symbol: 'bild:zuhause', area: 'satzanfang', categories: ['zuhause'], quelle: { origin: 'vorlage', group: 0, index: 5 } },
  { id: 'vorlage-schlafen', symbol: 'bild:hinlegen', area: 'satzanfang', categories: ['beduerfnisse', 'pflege', 'zuhause'], quelle: { origin: 'vorlage', group: 0, index: 6 } },
  { id: 'vorlage-allein', symbol: 'bild:ruhe', area: 'satzanfang', categories: ['beduerfnisse', 'zuhause'], quelle: { origin: 'vorlage', group: 0, index: 7 } },

  { id: 'vorlage-brille', symbol: 'bild:zeigen', area: 'satzanfang', categories: ['beduerfnisse', 'zuhause', 'pflege'], quelle: { origin: 'vorlage', group: 1, index: 4 } },
  { id: 'vorlage-handy', symbol: 'bild:familie-anrufen', area: 'satzanfang', categories: ['beduerfnisse', 'zuhause'], quelle: { origin: 'vorlage', group: 1, index: 5 } },
  { id: 'vorlage-pause', symbol: 'bild:zeit', area: 'satzanfang', categories: ['beduerfnisse', 'verstaendigung'], quelle: { origin: 'vorlage', group: 1, index: 6 } },
  { id: 'vorlage-stift', symbol: 'bild:aufschreiben', area: 'satzanfang', categories: ['verstaendigung', 'amt'], quelle: { origin: 'vorlage', group: 1, index: 7 } },

  { id: 'vorlage-nicht-essen', symbol: 'bild:gefaellt-nicht', area: 'satzanfang', categories: ['beduerfnisse', 'pflege', 'zuhause'], quelle: { origin: 'vorlage', group: 2, index: 0 } },
  { id: 'vorlage-nicht-trinken', symbol: 'bild:gefaellt-nicht', area: 'satzanfang', categories: ['beduerfnisse', 'pflege', 'zuhause'], quelle: { origin: 'vorlage', group: 2, index: 1 } },
  { id: 'vorlage-nicht-telefonieren', symbol: 'bild:nicht-das', area: 'satzanfang', categories: ['miteinander', 'zuhause'], quelle: { origin: 'vorlage', group: 2, index: 2 } },
  { id: 'vorlage-nicht-allein', symbol: 'bild:zusammen', area: 'satzanfang', categories: ['gefuehle', 'miteinander', 'zuhause'], quelle: { origin: 'vorlage', group: 2, index: 3 } },
  { id: 'vorlage-nicht-sprechen', symbol: 'bild:nicht-das', area: 'satzanfang', categories: ['verstaendigung', 'miteinander'], quelle: { origin: 'vorlage', group: 2, index: 4 } },
  { id: 'vorlage-nicht-stoeren', symbol: 'bild:ruhe', area: 'satzanfang', categories: ['beduerfnisse', 'pflege', 'zuhause'], quelle: { origin: 'vorlage', group: 2, index: 5 } },

  { id: 'vorlage-suche-schluessel', symbol: 'bild:suche', area: 'satzanfang', categories: ['zuhause', 'unterwegs'], quelle: { origin: 'vorlage', group: 3, index: 2 } },
  { id: 'vorlage-suche-tasche', symbol: 'bild:suche', area: 'satzanfang', categories: ['zuhause', 'unterwegs', 'einkaufen'], quelle: { origin: 'vorlage', group: 3, index: 3 } },
  { id: 'vorlage-suche-familie', symbol: 'bild:person', area: 'satzanfang', categories: ['miteinander', 'unterwegs'], quelle: { origin: 'vorlage', group: 3, index: 5 } },

  { id: 'vorlage-fuehle-gut', symbol: 'bild:freude', area: 'satzanfang', categories: ['gefuehle', 'pflege', 'zuhause'], quelle: { origin: 'vorlage', group: 4, index: 0 } },
  { id: 'vorlage-fuehle-nicht-gut', symbol: 'bild:schmerzen', area: 'satzanfang', categories: ['gefuehle', 'pflege', 'arzt'], quelle: { origin: 'vorlage', group: 4, index: 1 } },
  { id: 'vorlage-fuehle-allein', symbol: 'bild:traurig', area: 'satzanfang', categories: ['gefuehle', 'zuhause'], quelle: { origin: 'vorlage', group: 4, index: 3 } },
  { id: 'vorlage-fuehle-unsicher', symbol: 'bild:angst', area: 'satzanfang', categories: ['gefuehle', 'verstaendigung'], quelle: { origin: 'vorlage', group: 4, index: 4 } },
  { id: 'vorlage-fuehle-ruhig', symbol: 'bild:schoen', area: 'satzanfang', categories: ['gefuehle', 'zuhause'], quelle: { origin: 'vorlage', group: 4, index: 5 } },

  { id: 'vorlage-wo-tochter', symbol: 'bild:person', area: 'satzanfang', categories: ['miteinander', 'zuhause'], quelle: { origin: 'vorlage', group: 5, index: 1, indexByLanguage: { fr: 0 } } },
  { id: 'vorlage-wo-sohn', symbol: 'bild:person', area: 'satzanfang', categories: ['miteinander', 'zuhause'], quelle: { origin: 'vorlage', group: 5, index: 2, indexByLanguage: { fr: 1 } } },
  { id: 'vorlage-wo-arzt', symbol: 'bild:arzt', area: 'satzanfang', categories: ['arzt', 'pflege'], quelle: { origin: 'vorlage', group: 5, index: 3, indexByLanguage: { fr: 2 } } },
  { id: 'vorlage-wo-ausgang', symbol: 'bild:weg-zeigen', area: 'satzanfang', categories: ['unterwegs'], quelle: { origin: 'vorlage', group: 5, index: 5, indexByLanguage: { fr: 4 } } },

  { id: 'vorlage-ueber-familie', symbol: 'bild:erzaehlen', area: 'satzanfang', categories: ['miteinander', 'zuhause'], quelle: { origin: 'vorlage', group: 6, index: 0 } },
  { id: 'vorlage-ueber-hobby', symbol: 'bild:erzaehlen', area: 'satzanfang', categories: ['miteinander', 'zuhause'], quelle: { origin: 'vorlage', group: 6, index: 1 } },
  { id: 'vorlage-ueber-wetter', symbol: 'bild:erzaehlen', area: 'satzanfang', categories: ['miteinander'], quelle: { origin: 'vorlage', group: 6, index: 2 } },
  { id: 'vorlage-ueber-arbeit', symbol: 'bild:erzaehlen', area: 'satzanfang', categories: ['miteinander'], quelle: { origin: 'vorlage', group: 6, index: 3 } },
  { id: 'vorlage-ueber-urlaub', symbol: 'bild:erzaehlen', area: 'satzanfang', categories: ['miteinander'], quelle: { origin: 'vorlage', group: 6, index: 4 } },
  { id: 'vorlage-ueber-essen', symbol: 'bild:erzaehlen', area: 'satzanfang', categories: ['miteinander', 'zuhause'], quelle: { origin: 'vorlage', group: 6, index: 5 } },
];

export const SITUATION_TO_CATEGORY: Record<SituationText['art'], CategoryId> = {
  zuhause: 'zuhause',
  station: 'pflege',
  arzt: 'arzt',
  amt: 'amt',
  einkauf: 'einkaufen',
  unterwegs: 'unterwegs',
};

function readSource(t: AppTexts, language: Language, id: string, q: Source): { wort: string; text: string } {
  if (q.origin === 'tafel') return t.tafel[q.index];
  if (q.origin === 'gespraechshilfe') return t.gespraechshilfe[q.index];
  if (q.origin === 'esGehtUm') return t.esGehtUm[q.index];
  if (q.origin === 'skala') return t.skala[q.level];
  if (q.origin === 'vorlage') {
    const group = t.satzanfaenge[q.group];
    const index = q.indexByLanguage?.[language] ?? q.index;
    const addition = group.additions[index];
    return {
      wort: t.templatesWords[id as keyof typeof t.templatesWords],
      text: sentenceFrom(group, addition),
    };
  }
  const ort = t.situationen.find((s) => s.art === q.ort)!;
  const list = q.group === 'felder' ? (ort.felder ?? []) : ort.saetze;
  return list[q.index];
}

/** All built-in identifiers in library order, without texts; the browser needs only this list. */
export const ALL_PHRASES_IDS: readonly string[] = PHRASES_META.map((m) => m.id);

/** `start` is empty where the verb comes last (Turkish) or the form changes with the noun. An addition may bring its own comma (Polish). */
export const sentenceFrom = (a: { start: string; ende: string }, addition: string) => `${a.start} ${addition}${a.ende}`.replace(' ,', ',').trimStart();

export function buildLibrary(t: AppTexts, language: Language): PhrasesLibrary {
  const categories: LibraryCategory[] = CATEGORY_IDS.map((id) => ({
    id,
    titel: t.categories[id],
  }));
  const phrases: LibraryPhrase[] = PHRASES_META.map((meta) => {
    const entry = readSource(t, language, meta.id, meta.quelle);
    return {
      id: meta.id,
      wort: entry.wort,
      text: entry.text,
      ...(meta.symbol !== undefined && { symbol: meta.symbol }),
      ...(meta.level !== undefined && { level: meta.level }),
      area: meta.area,
      categories: meta.categories,
      ...(DEFAULT_START_SET.has(meta.id) && { defaultOnStartPage: true }),
    };
  });
  const byId = new Map<string, LibraryPhrase>();
  for (const a of phrases) {
    if (byId.has(a.id)) throw new Error(`Duplicate library ID: ${a.id}`);
    byId.set(a.id, a);
  }
  return { categories, phrases, byId };
}

/**
 * Returns all statements of an everyday situation directly from the central library,
 * so that situations do not have to maintain redundant vocabularies.
 */
export function situationsPhrases(library: PhrasesLibrary, kind: SituationText['art']): readonly LibraryPhrase[] {
  const kat = SITUATION_TO_CATEGORY[kind];
  return library.phrases.filter((a) => a.categories.includes(kat));
}
