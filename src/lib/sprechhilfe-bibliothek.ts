/**
 * Zentrale Aussagenbibliothek von Tap for Words:
 * Entkoppelt alle 107 regulären Kommunikationsaussagen (inkl. Themen, Intensität und
 * vollständiger Satzvorlagen) von Orts- und Seitenstrukturen.
 * Jede Aussage besitzt eine stabile, sprachunabhängige ID, ein Piktogramm oder eine
 * visuelle Intensitätsstufe, einen Herkunftsbereich für die datensparsame Statistik sowie
 * beliebig viele Kategorien.
 */
import type { Sprache } from './sprechhilfe-basen';
import type { SituationText, SprechhilfeTexte } from './sprechhilfe-texte/de';

export const KATEGORIE_IDS = [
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

export type KategorieId = (typeof KATEGORIE_IDS)[number];

export interface BibliothekKategorie {
  id: KategorieId;
  titel: string;
}

export interface BibliothekAussage {
  id: string;
  wort: string;
  text: string;
  symbol?: string;
  stufe?: 0 | 1 | 2;
  bereich: string;
  kategorien: readonly KategorieId[];
  standardAufStart?: boolean;
}

export interface AussagenBibliothek {
  kategorien: readonly BibliothekKategorie[];
  aussagen: readonly BibliothekAussage[];
  nachId: ReadonlyMap<string, BibliothekAussage>;
}

/**
 * Verbindliche Standardbelegung der Tafel (3 × 6 Kacheln, nur direkte Aussagen).
 * Seite 1: Unmittelbare Verständigung & Grundbedürfnisse
 * Seite 2: Bedürfnisse, Zeit & Gefühle/Bewertung
 * Seite 3: Gesprächssätze
 */
export const STANDARD_START_IDS: readonly string[] = [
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

type Quelle =
  | { herkunft: 'tafel'; index: number }
  | { herkunft: 'gespraechshilfe'; index: number }
  | { herkunft: 'esGehtUm'; index: number }
  | { herkunft: 'skala'; stufe: 0 | 1 | 2 }
  | { herkunft: 'vorlage'; gruppe: number; index: number; indexNachSprache?: Partial<Record<Sprache, number>> }
  | { herkunft: 'situation'; ort: SituationText['art']; gruppe: 'felder' | 'saetze'; index: number };

interface AussageMeta {
  id: string;
  symbol?: string;
  stufe?: 0 | 1 | 2;
  bereich: string;
  kategorien: readonly KategorieId[];
  quelle: Quelle;
}

export const THEMA_IDS: readonly string[] = [
  'thema-person',
  'thema-ort',
  'thema-zeit',
  'thema-problem',
  'thema-frage',
  'thema-schoen',
];

export const SKALA_IDS: readonly string[] = ['skala-wenig', 'skala-mittel', 'skala-viel'];

const STANDARD_START_SET = new Set(STANDARD_START_IDS);

const AUSSAGEN_META: readonly AussageMeta[] = [
  // --- Start-Standard & unmittelbare Verständigung ---
  { id: 'hilfe', symbol: 'bild:hilfe', bereich: 'dringend', kategorien: ['beduerfnisse', 'pflege', 'unterwegs'], quelle: { herkunft: 'tafel', index: 3 } },
  { id: 'toilette', symbol: 'bild:toilette', bereich: 'dringend', kategorien: ['beduerfnisse', 'pflege', 'zuhause'], quelle: { herkunft: 'tafel', index: 2 } },
  { id: 'durst', symbol: 'bild:durst', bereich: 'dringend', kategorien: ['beduerfnisse', 'pflege', 'zuhause'], quelle: { herkunft: 'tafel', index: 1 } },
  { id: 'schmerzen', symbol: 'bild:schmerzen', bereich: 'dringend', kategorien: ['beduerfnisse', 'pflege', 'arzt'], quelle: { herkunft: 'tafel', index: 0 } },
  { id: 'verstehe', symbol: 'bild:verstehe', bereich: 'gespraechshilfe', kategorien: ['verstaendigung', 'arzt', 'amt'], quelle: { herkunft: 'gespraechshilfe', index: 0 } },
  { id: 'noch-einmal', symbol: 'bild:noch-einmal', bereich: 'gespraechshilfe', kategorien: ['verstaendigung', 'arzt', 'amt'], quelle: { herkunft: 'gespraechshilfe', index: 1 } },
  { id: 'hunger', symbol: 'bild:hunger', bereich: 'station', kategorien: ['beduerfnisse', 'pflege', 'zuhause'], quelle: { herkunft: 'situation', ort: 'station', gruppe: 'felder', index: 0 } },
  { id: 'zeit', symbol: 'bild:zeit', bereich: 'gespraechshilfe', kategorien: ['verstaendigung', 'miteinander'], quelle: { herkunft: 'gespraechshilfe', index: 4 } },
  { id: 'traurig', symbol: 'bild:traurig', bereich: 'zuhause', kategorien: ['gefuehle', 'zuhause'], quelle: { herkunft: 'situation', ort: 'zuhause', gruppe: 'felder', index: 1 } },
  { id: 'freude', symbol: 'bild:freude', bereich: 'zuhause', kategorien: ['gefuehle', 'zuhause'], quelle: { herkunft: 'situation', ort: 'zuhause', gruppe: 'felder', index: 0 } },
  { id: 'gefaellt', symbol: 'bild:gefaellt', bereich: 'zuhause', kategorien: ['gefuehle', 'miteinander', 'zuhause'], quelle: { herkunft: 'situation', ort: 'zuhause', gruppe: 'felder', index: 4 } },
  { id: 'gefaellt-nicht', symbol: 'bild:gefaellt-nicht', bereich: 'zuhause', kategorien: ['gefuehle', 'miteinander', 'zuhause'], quelle: { herkunft: 'situation', ort: 'zuhause', gruppe: 'felder', index: 5 } },

  // --- Weitere Verständigung & Gespräch ---
  { id: 'langsamer', symbol: 'bild:langsamer', bereich: 'gespraechshilfe', kategorien: ['verstaendigung', 'amt'], quelle: { herkunft: 'gespraechshilfe', index: 2 } },
  { id: 'warten', symbol: 'bild:warten', bereich: 'gespraechshilfe', kategorien: ['verstaendigung', 'miteinander'], quelle: { herkunft: 'gespraechshilfe', index: 3 } },
  { id: 'nicht-das', symbol: 'bild:nicht-das', bereich: 'gespraechshilfe', kategorien: ['verstaendigung'], quelle: { herkunft: 'gespraechshilfe', index: 5 } },
  { id: 'fast-richtig', symbol: 'bild:fast-richtig', bereich: 'gespraechshilfe', kategorien: ['verstaendigung'], quelle: { herkunft: 'gespraechshilfe', index: 6 } },
  { id: 'ja-oder-nein', symbol: 'bild:ja-oder-nein', bereich: 'gespraechshilfe', kategorien: ['verstaendigung', 'arzt'], quelle: { herkunft: 'gespraechshilfe', index: 7 } },
  { id: 'zeigen', symbol: 'bild:zeigen', bereich: 'gespraechshilfe', kategorien: ['verstaendigung'], quelle: { herkunft: 'gespraechshilfe', index: 8 } },
  { id: 'aufschreiben', symbol: 'bild:aufschreiben', bereich: 'gespraechshilfe', kategorien: ['verstaendigung', 'amt'], quelle: { herkunft: 'gespraechshilfe', index: 9 } },

  // --- Gefühle & Miteinander (ehemals Zuhause) ---
  { id: 'wuetend', symbol: 'bild:wuetend', bereich: 'zuhause', kategorien: ['gefuehle', 'zuhause'], quelle: { herkunft: 'situation', ort: 'zuhause', gruppe: 'felder', index: 2 } },
  { id: 'angst', symbol: 'bild:angst', bereich: 'zuhause', kategorien: ['gefuehle', 'zuhause', 'pflege'], quelle: { herkunft: 'situation', ort: 'zuhause', gruppe: 'felder', index: 3 } },
  { id: 'mitreden', symbol: 'bild:mitreden', bereich: 'zuhause', kategorien: ['miteinander', 'zuhause'], quelle: { herkunft: 'situation', ort: 'zuhause', gruppe: 'saetze', index: 0 } },
  { id: 'entscheiden', symbol: 'bild:entscheiden', bereich: 'zuhause', kategorien: ['miteinander', 'zuhause', 'pflege'], quelle: { herkunft: 'situation', ort: 'zuhause', gruppe: 'saetze', index: 1 } },
  { id: 'erzaehlen', symbol: 'bild:erzaehlen', bereich: 'zuhause', kategorien: ['miteinander', 'zuhause'], quelle: { herkunft: 'situation', ort: 'zuhause', gruppe: 'saetze', index: 2 } },
  { id: 'wiedersehen', symbol: 'bild:wiedersehen', bereich: 'zuhause', kategorien: ['miteinander', 'gefuehle', 'zuhause'], quelle: { herkunft: 'situation', ort: 'zuhause', gruppe: 'saetze', index: 3 } },
  { id: 'danke-familie', symbol: 'bild:danke', bereich: 'zuhause', kategorien: ['miteinander', 'zuhause'], quelle: { herkunft: 'situation', ort: 'zuhause', gruppe: 'saetze', index: 4 } },
  { id: 'zusammen', symbol: 'bild:zusammen', bereich: 'zuhause', kategorien: ['miteinander', 'zuhause'], quelle: { herkunft: 'situation', ort: 'zuhause', gruppe: 'saetze', index: 5 } },

  // --- Körperliche Bedürfnisse, Gesundheit & Pflege (ehemals Station) ---
  { id: 'kalt', symbol: 'bild:kalt', bereich: 'station', kategorien: ['beduerfnisse', 'pflege', 'zuhause'], quelle: { herkunft: 'situation', ort: 'station', gruppe: 'felder', index: 1 } },
  { id: 'warm', symbol: 'bild:warm', bereich: 'station', kategorien: ['beduerfnisse', 'pflege', 'zuhause'], quelle: { herkunft: 'situation', ort: 'station', gruppe: 'felder', index: 2 } },
  { id: 'muede', symbol: 'bild:muede', bereich: 'station', kategorien: ['beduerfnisse', 'gefuehle', 'pflege', 'zuhause'], quelle: { herkunft: 'situation', ort: 'station', gruppe: 'felder', index: 3 } },
  { id: 'aufstehen', symbol: 'bild:aufstehen', bereich: 'station', kategorien: ['pflege', 'zuhause'], quelle: { herkunft: 'situation', ort: 'station', gruppe: 'saetze', index: 0 } },
  { id: 'hinlegen', symbol: 'bild:hinlegen', bereich: 'station', kategorien: ['pflege', 'beduerfnisse', 'zuhause'], quelle: { herkunft: 'situation', ort: 'station', gruppe: 'saetze', index: 1 } },
  { id: 'waschen', symbol: 'bild:waschen', bereich: 'station', kategorien: ['pflege', 'zuhause'], quelle: { herkunft: 'situation', ort: 'station', gruppe: 'saetze', index: 2 } },
  { id: 'licht-aus', symbol: 'bild:licht-aus', bereich: 'station', kategorien: ['pflege', 'beduerfnisse', 'zuhause'], quelle: { herkunft: 'situation', ort: 'station', gruppe: 'saetze', index: 3 } },
  { id: 'nicht-schlafen', symbol: 'bild:nicht-schlafen', bereich: 'station', kategorien: ['pflege', 'beduerfnisse'], quelle: { herkunft: 'situation', ort: 'station', gruppe: 'saetze', index: 4 } },
  { id: 'familie-anrufen', symbol: 'bild:familie-anrufen', bereich: 'station', kategorien: ['pflege', 'miteinander'], quelle: { herkunft: 'situation', ort: 'station', gruppe: 'saetze', index: 5 } },
  { id: 'erklaeren', symbol: 'bild:erklaeren', bereich: 'station', kategorien: ['pflege', 'verstaendigung', 'arzt'], quelle: { herkunft: 'situation', ort: 'station', gruppe: 'saetze', index: 6 } },
  { id: 'ruhe', symbol: 'bild:ruhe', bereich: 'station', kategorien: ['beduerfnisse', 'pflege', 'zuhause'], quelle: { herkunft: 'situation', ort: 'station', gruppe: 'saetze', index: 7 } },

  // --- Beim Arzt ---
  { id: 'arzt-langsamer', symbol: 'bild:langsamer', bereich: 'arzt', kategorien: ['arzt', 'verstaendigung'], quelle: { herkunft: 'situation', ort: 'arzt', gruppe: 'saetze', index: 1 } },
  { id: 'arzt-aufschreiben', symbol: 'bild:aufschreiben', bereich: 'arzt', kategorien: ['arzt', 'verstaendigung'], quelle: { herkunft: 'situation', ort: 'arzt', gruppe: 'saetze', index: 2 } },
  { id: 'mit-mir-reden', symbol: 'bild:mit-mir-reden', bereich: 'arzt', kategorien: ['arzt', 'miteinander', 'verstaendigung'], quelle: { herkunft: 'situation', ort: 'arzt', gruppe: 'saetze', index: 3 } },
  { id: 'rezept-neu', symbol: 'bild:rezept', bereich: 'arzt', kategorien: ['arzt', 'pflege'], quelle: { herkunft: 'situation', ort: 'arzt', gruppe: 'saetze', index: 4 } },
  { id: 'ueberweisung', symbol: 'bild:ueberweisung', bereich: 'arzt', kategorien: ['arzt', 'pflege'], quelle: { herkunft: 'situation', ort: 'arzt', gruppe: 'saetze', index: 5 } },
  { id: 'therapie', symbol: 'bild:therapie', bereich: 'arzt', kategorien: ['arzt', 'pflege'], quelle: { herkunft: 'situation', ort: 'arzt', gruppe: 'saetze', index: 6 } },
  { id: 'was-nun', symbol: 'bild:was-nun', bereich: 'arzt', kategorien: ['arzt', 'verstaendigung'], quelle: { herkunft: 'situation', ort: 'arzt', gruppe: 'saetze', index: 7 } },

  // --- Beim Amt ---
  { id: 'amt-zeit', symbol: 'bild:zeit', bereich: 'amt', kategorien: ['amt', 'verstaendigung'], quelle: { herkunft: 'situation', ort: 'amt', gruppe: 'saetze', index: 1 } },
  { id: 'einfach', symbol: 'bild:einfach', bereich: 'amt', kategorien: ['amt', 'verstaendigung'], quelle: { herkunft: 'situation', ort: 'amt', gruppe: 'saetze', index: 2 } },
  { id: 'schriftlich', symbol: 'bild:schriftlich', bereich: 'amt', kategorien: ['amt', 'verstaendigung'], quelle: { herkunft: 'situation', ort: 'amt', gruppe: 'saetze', index: 3 } },
  { id: 'antrag', symbol: 'bild:antrag', bereich: 'amt', kategorien: ['amt'], quelle: { herkunft: 'situation', ort: 'amt', gruppe: 'saetze', index: 4 } },
  { id: 'brief', symbol: 'bild:brief', bereich: 'amt', kategorien: ['amt', 'verstaendigung'], quelle: { herkunft: 'situation', ort: 'amt', gruppe: 'saetze', index: 5 } },
  { id: 'begleitung', symbol: 'bild:begleitung', bereich: 'amt', kategorien: ['amt', 'miteinander'], quelle: { herkunft: 'situation', ort: 'amt', gruppe: 'saetze', index: 6 } },
  { id: 'termin', symbol: 'bild:termin', bereich: 'amt', kategorien: ['amt', 'arzt'], quelle: { herkunft: 'situation', ort: 'amt', gruppe: 'saetze', index: 7 } },

  // --- Einkaufen & Apotheke ---
  { id: 'rezept-haben', symbol: 'bild:rezept', bereich: 'einkauf', kategorien: ['einkaufen'], quelle: { herkunft: 'situation', ort: 'einkauf', gruppe: 'saetze', index: 1 } },
  { id: 'abholen', symbol: 'bild:abholen', bereich: 'einkauf', kategorien: ['einkaufen'], quelle: { herkunft: 'situation', ort: 'einkauf', gruppe: 'saetze', index: 2 } },
  { id: 'suche', symbol: 'bild:suche', bereich: 'einkauf', kategorien: ['einkaufen'], quelle: { herkunft: 'situation', ort: 'einkauf', gruppe: 'saetze', index: 3 } },
  { id: 'preis', symbol: 'bild:preis', bereich: 'einkauf', kategorien: ['einkaufen'], quelle: { herkunft: 'situation', ort: 'einkauf', gruppe: 'saetze', index: 4 } },
  { id: 'karte', symbol: 'bild:karte', bereich: 'einkauf', kategorien: ['einkaufen'], quelle: { herkunft: 'situation', ort: 'einkauf', gruppe: 'saetze', index: 5 } },
  { id: 'betrag', symbol: 'bild:betrag', bereich: 'einkauf', kategorien: ['einkaufen', 'verstaendigung'], quelle: { herkunft: 'situation', ort: 'einkauf', gruppe: 'saetze', index: 6 } },
  { id: 'danke-geduld', symbol: 'bild:danke', bereich: 'einkauf', kategorien: ['miteinander', 'einkaufen', 'unterwegs'], quelle: { herkunft: 'situation', ort: 'einkauf', gruppe: 'saetze', index: 7 } },

  // --- Unterwegs ---
  { id: 'verlaufen', symbol: 'bild:verlaufen', bereich: 'unterwegs', kategorien: ['unterwegs', 'beduerfnisse'], quelle: { herkunft: 'situation', ort: 'unterwegs', gruppe: 'saetze', index: 1 } },
  { id: 'weg-zeigen', symbol: 'bild:weg-zeigen', bereich: 'unterwegs', kategorien: ['unterwegs', 'verstaendigung'], quelle: { herkunft: 'situation', ort: 'unterwegs', gruppe: 'saetze', index: 2 } },
  { id: 'haltestelle', symbol: 'bild:haltestelle', bereich: 'unterwegs', kategorien: ['unterwegs'], quelle: { herkunft: 'situation', ort: 'unterwegs', gruppe: 'saetze', index: 3 } },
  { id: 'wo-toilette', symbol: 'bild:toilette', bereich: 'unterwegs', kategorien: ['unterwegs', 'beduerfnisse'], quelle: { herkunft: 'situation', ort: 'unterwegs', gruppe: 'saetze', index: 4 } },
  { id: 'nach-hause', symbol: 'bild:zuhause', bereich: 'unterwegs', kategorien: ['unterwegs', 'beduerfnisse'], quelle: { herkunft: 'situation', ort: 'unterwegs', gruppe: 'saetze', index: 5 } },
  { id: 'taxi', symbol: 'bild:taxi', bereich: 'unterwegs', kategorien: ['unterwegs'], quelle: { herkunft: 'situation', ort: 'unterwegs', gruppe: 'saetze', index: 6 } },

  // --- Thema („Es geht um …“) ---
  { id: 'thema-person', symbol: 'bild:person', bereich: 'es-geht-um', kategorien: ['verstaendigung'], quelle: { herkunft: 'esGehtUm', index: 0 } },
  { id: 'thema-ort', symbol: 'bild:ort', bereich: 'es-geht-um', kategorien: ['verstaendigung'], quelle: { herkunft: 'esGehtUm', index: 1 } },
  { id: 'thema-zeit', symbol: 'bild:zeitpunkt', bereich: 'es-geht-um', kategorien: ['verstaendigung'], quelle: { herkunft: 'esGehtUm', index: 2 } },
  { id: 'thema-problem', symbol: 'bild:problem', bereich: 'es-geht-um', kategorien: ['verstaendigung'], quelle: { herkunft: 'esGehtUm', index: 3 } },
  { id: 'thema-frage', symbol: 'bild:frage', bereich: 'es-geht-um', kategorien: ['verstaendigung'], quelle: { herkunft: 'esGehtUm', index: 4 } },
  { id: 'thema-schoen', symbol: 'bild:schoen', bereich: 'es-geht-um', kategorien: ['verstaendigung'], quelle: { herkunft: 'esGehtUm', index: 5 } },

  // --- Intensität („Wie sehr?“) ---
  { id: 'skala-wenig', stufe: 0, bereich: 'skala', kategorien: ['verstaendigung', 'beduerfnisse'], quelle: { herkunft: 'skala', stufe: 0 } },
  { id: 'skala-mittel', stufe: 1, bereich: 'skala', kategorien: ['verstaendigung', 'beduerfnisse'], quelle: { herkunft: 'skala', stufe: 1 } },
  { id: 'skala-viel', stufe: 2, bereich: 'skala', kategorien: ['verstaendigung', 'beduerfnisse'], quelle: { herkunft: 'skala', stufe: 2 } },

  // --- Satzvorlagen (deduplizierte vollständige Alltagssätze) ---
  { id: 'vorlage-spazieren', symbol: 'bild:unterwegs', bereich: 'satzanfang', kategorien: ['unterwegs', 'zuhause'], quelle: { herkunft: 'vorlage', gruppe: 0, index: 3 } },
  { id: 'vorlage-telefonieren', symbol: 'bild:familie-anrufen', bereich: 'satzanfang', kategorien: ['miteinander', 'zuhause'], quelle: { herkunft: 'vorlage', gruppe: 0, index: 4 } },
  { id: 'vorlage-fernsehen', symbol: 'bild:zuhause', bereich: 'satzanfang', kategorien: ['zuhause'], quelle: { herkunft: 'vorlage', gruppe: 0, index: 5 } },
  { id: 'vorlage-schlafen', symbol: 'bild:hinlegen', bereich: 'satzanfang', kategorien: ['beduerfnisse', 'pflege', 'zuhause'], quelle: { herkunft: 'vorlage', gruppe: 0, index: 6 } },
  { id: 'vorlage-allein', symbol: 'bild:ruhe', bereich: 'satzanfang', kategorien: ['beduerfnisse', 'zuhause'], quelle: { herkunft: 'vorlage', gruppe: 0, index: 7 } },

  { id: 'vorlage-brille', symbol: 'bild:zeigen', bereich: 'satzanfang', kategorien: ['beduerfnisse', 'zuhause', 'pflege'], quelle: { herkunft: 'vorlage', gruppe: 1, index: 4 } },
  { id: 'vorlage-handy', symbol: 'bild:familie-anrufen', bereich: 'satzanfang', kategorien: ['beduerfnisse', 'zuhause'], quelle: { herkunft: 'vorlage', gruppe: 1, index: 5 } },
  { id: 'vorlage-pause', symbol: 'bild:zeit', bereich: 'satzanfang', kategorien: ['beduerfnisse', 'verstaendigung'], quelle: { herkunft: 'vorlage', gruppe: 1, index: 6 } },
  { id: 'vorlage-stift', symbol: 'bild:aufschreiben', bereich: 'satzanfang', kategorien: ['verstaendigung', 'amt'], quelle: { herkunft: 'vorlage', gruppe: 1, index: 7 } },

  { id: 'vorlage-nicht-essen', symbol: 'bild:gefaellt-nicht', bereich: 'satzanfang', kategorien: ['beduerfnisse', 'pflege', 'zuhause'], quelle: { herkunft: 'vorlage', gruppe: 2, index: 0 } },
  { id: 'vorlage-nicht-trinken', symbol: 'bild:gefaellt-nicht', bereich: 'satzanfang', kategorien: ['beduerfnisse', 'pflege', 'zuhause'], quelle: { herkunft: 'vorlage', gruppe: 2, index: 1 } },
  { id: 'vorlage-nicht-telefonieren', symbol: 'bild:nicht-das', bereich: 'satzanfang', kategorien: ['miteinander', 'zuhause'], quelle: { herkunft: 'vorlage', gruppe: 2, index: 2 } },
  { id: 'vorlage-nicht-allein', symbol: 'bild:zusammen', bereich: 'satzanfang', kategorien: ['gefuehle', 'miteinander', 'zuhause'], quelle: { herkunft: 'vorlage', gruppe: 2, index: 3 } },
  { id: 'vorlage-nicht-sprechen', symbol: 'bild:nicht-das', bereich: 'satzanfang', kategorien: ['verstaendigung', 'miteinander'], quelle: { herkunft: 'vorlage', gruppe: 2, index: 4 } },
  { id: 'vorlage-nicht-stoeren', symbol: 'bild:ruhe', bereich: 'satzanfang', kategorien: ['beduerfnisse', 'pflege', 'zuhause'], quelle: { herkunft: 'vorlage', gruppe: 2, index: 5 } },

  { id: 'vorlage-suche-schluessel', symbol: 'bild:suche', bereich: 'satzanfang', kategorien: ['zuhause', 'unterwegs'], quelle: { herkunft: 'vorlage', gruppe: 3, index: 2 } },
  { id: 'vorlage-suche-tasche', symbol: 'bild:suche', bereich: 'satzanfang', kategorien: ['zuhause', 'unterwegs', 'einkaufen'], quelle: { herkunft: 'vorlage', gruppe: 3, index: 3 } },
  { id: 'vorlage-suche-familie', symbol: 'bild:person', bereich: 'satzanfang', kategorien: ['miteinander', 'unterwegs'], quelle: { herkunft: 'vorlage', gruppe: 3, index: 5 } },

  { id: 'vorlage-fuehle-gut', symbol: 'bild:freude', bereich: 'satzanfang', kategorien: ['gefuehle', 'pflege', 'zuhause'], quelle: { herkunft: 'vorlage', gruppe: 4, index: 0 } },
  { id: 'vorlage-fuehle-nicht-gut', symbol: 'bild:schmerzen', bereich: 'satzanfang', kategorien: ['gefuehle', 'pflege', 'arzt'], quelle: { herkunft: 'vorlage', gruppe: 4, index: 1 } },
  { id: 'vorlage-fuehle-allein', symbol: 'bild:traurig', bereich: 'satzanfang', kategorien: ['gefuehle', 'zuhause'], quelle: { herkunft: 'vorlage', gruppe: 4, index: 3, indexNachSprache: { fr: 2, it: 3 } } },
  { id: 'vorlage-fuehle-unsicher', symbol: 'bild:angst', bereich: 'satzanfang', kategorien: ['gefuehle', 'verstaendigung'], quelle: { herkunft: 'vorlage', gruppe: 4, index: 4 } },
  { id: 'vorlage-fuehle-ruhig', symbol: 'bild:schoen', bereich: 'satzanfang', kategorien: ['gefuehle', 'zuhause'], quelle: { herkunft: 'vorlage', gruppe: 4, index: 5, indexNachSprache: { fr: 3, it: 2 } } },

  { id: 'vorlage-wo-tochter', symbol: 'bild:person', bereich: 'satzanfang', kategorien: ['miteinander', 'zuhause'], quelle: { herkunft: 'vorlage', gruppe: 5, index: 1, indexNachSprache: { fr: 0 } } },
  { id: 'vorlage-wo-sohn', symbol: 'bild:person', bereich: 'satzanfang', kategorien: ['miteinander', 'zuhause'], quelle: { herkunft: 'vorlage', gruppe: 5, index: 2, indexNachSprache: { fr: 1 } } },
  { id: 'vorlage-wo-arzt', symbol: 'bild:arzt', bereich: 'satzanfang', kategorien: ['arzt', 'pflege'], quelle: { herkunft: 'vorlage', gruppe: 5, index: 3, indexNachSprache: { fr: 2 } } },
  { id: 'vorlage-wo-ausgang', symbol: 'bild:weg-zeigen', bereich: 'satzanfang', kategorien: ['unterwegs'], quelle: { herkunft: 'vorlage', gruppe: 5, index: 5, indexNachSprache: { fr: 4 } } },

  { id: 'vorlage-ueber-familie', symbol: 'bild:erzaehlen', bereich: 'satzanfang', kategorien: ['miteinander', 'zuhause'], quelle: { herkunft: 'vorlage', gruppe: 6, index: 0 } },
  { id: 'vorlage-ueber-hobby', symbol: 'bild:erzaehlen', bereich: 'satzanfang', kategorien: ['miteinander', 'zuhause'], quelle: { herkunft: 'vorlage', gruppe: 6, index: 1 } },
  { id: 'vorlage-ueber-wetter', symbol: 'bild:erzaehlen', bereich: 'satzanfang', kategorien: ['miteinander'], quelle: { herkunft: 'vorlage', gruppe: 6, index: 2 } },
  { id: 'vorlage-ueber-arbeit', symbol: 'bild:erzaehlen', bereich: 'satzanfang', kategorien: ['miteinander'], quelle: { herkunft: 'vorlage', gruppe: 6, index: 3 } },
  { id: 'vorlage-ueber-urlaub', symbol: 'bild:erzaehlen', bereich: 'satzanfang', kategorien: ['miteinander'], quelle: { herkunft: 'vorlage', gruppe: 6, index: 4 } },
  { id: 'vorlage-ueber-essen', symbol: 'bild:erzaehlen', bereich: 'satzanfang', kategorien: ['miteinander', 'zuhause'], quelle: { herkunft: 'vorlage', gruppe: 6, index: 5 } },
];

export const SITUATION_ZU_KATEGORIE: Record<SituationText['art'], KategorieId> = {
  zuhause: 'zuhause',
  station: 'pflege',
  arzt: 'arzt',
  amt: 'amt',
  einkauf: 'einkaufen',
  unterwegs: 'unterwegs',
};

function leseQuelle(t: SprechhilfeTexte, sprache: Sprache, id: string, q: Quelle): { wort: string; text: string } {
  if (q.herkunft === 'tafel') return t.tafel[q.index];
  if (q.herkunft === 'gespraechshilfe') return t.gespraechshilfe[q.index];
  if (q.herkunft === 'esGehtUm') return t.esGehtUm[q.index];
  if (q.herkunft === 'skala') return t.skala[q.stufe];
  if (q.herkunft === 'vorlage') {
    const gruppe = t.satzanfaenge[q.gruppe];
    const index = q.indexNachSprache?.[sprache] ?? q.index;
    const ergaenzung = gruppe.ergaenzungen[index];
    return {
      wort: t.vorlagenWoerter[id as keyof typeof t.vorlagenWoerter],
      text: `${gruppe.anfang} ${ergaenzung}${gruppe.ende}`,
    };
  }
  const ort = t.situationen.find((s) => s.art === q.ort)!;
  const liste = q.gruppe === 'felder' ? (ort.felder ?? []) : ort.saetze;
  return liste[q.index];
}

/** Alle mitgelieferten Kennungen in Bibliotheksreihenfolge, ohne Texte; der Browser braucht nur diese Liste. */
export const ALLE_AUSSAGEN_IDS: readonly string[] = AUSSAGEN_META.map((m) => m.id);

export function baueBibliothek(t: SprechhilfeTexte, sprache: Sprache): AussagenBibliothek {
  const kategorien: BibliothekKategorie[] = KATEGORIE_IDS.map((id) => ({
    id,
    titel: t.kategorien[id],
  }));
  const aussagen: BibliothekAussage[] = AUSSAGEN_META.map((meta) => {
    const eintrag = leseQuelle(t, sprache, meta.id, meta.quelle);
    return {
      id: meta.id,
      wort: eintrag.wort,
      text: eintrag.text,
      ...(meta.symbol !== undefined && { symbol: meta.symbol }),
      ...(meta.stufe !== undefined && { stufe: meta.stufe }),
      bereich: meta.bereich,
      kategorien: meta.kategorien,
      ...(STANDARD_START_SET.has(meta.id) && { standardAufStart: true }),
    };
  });
  const nachId = new Map<string, BibliothekAussage>();
  for (const a of aussagen) {
    if (nachId.has(a.id)) throw new Error(`Doppelte Bibliotheks-ID: ${a.id}`);
    nachId.set(a.id, a);
  }
  return { kategorien, aussagen, nachId };
}

/**
 * Liefert alle Aussagen einer Alltagssituation direkt aus der zentralen Bibliothek,
 * damit Situationen keine redundanten Wortschatzbestände pflegen müssen.
 */
export function situationsAussagen(bibliothek: AussagenBibliothek, art: SituationText['art']): readonly BibliothekAussage[] {
  const kat = SITUATION_ZU_KATEGORIE[art];
  return bibliothek.aussagen.filter((a) => a.kategorien.includes(kat));
}
