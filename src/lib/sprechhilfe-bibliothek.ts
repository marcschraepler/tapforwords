/**
 * Zentrale Aussagenbibliothek von Tap for Words:
 * Entkoppelt alle 65 regulären Kommunikationsaussagen von Orts- und Seitenstrukturen.
 * Jede Aussage besitzt eine stabile, sprachunabhängige ID, ein Piktogramm, einen
 * Herkunftsbereich für die datensparsame Statistik sowie beliebig viele Kategorien.
 */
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
  symbol: string;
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
 * Verbindliche Standardbelegung der Startseite (2×6 Kacheln, nur direkte Aussagen).
 * Seite 1: Unmittelbare Verständigung & Grundbedürfnisse
 * Seite 2: Bedürfnisse, Zeit & Gefühle/Bewertung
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
];

type Quelle =
  | { herkunft: 'tafel'; index: number }
  | { herkunft: 'gespraechshilfe'; index: number }
  | { herkunft: 'situation'; ort: SituationText['art']; gruppe: 'felder' | 'saetze'; index: number };

interface AussageMeta {
  id: string;
  symbol: string;
  bereich: string;
  kategorien: readonly KategorieId[];
  quelle: Quelle;
}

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
];

const SITUATION_ZU_KATEGORIE: Record<SituationText['art'], KategorieId> = {
  zuhause: 'zuhause',
  station: 'pflege',
  arzt: 'arzt',
  amt: 'amt',
  einkauf: 'einkaufen',
  unterwegs: 'unterwegs',
};

function leseQuelle(t: SprechhilfeTexte, q: Quelle): { wort: string; text: string } {
  if (q.herkunft === 'tafel') return t.tafel[q.index];
  if (q.herkunft === 'gespraechshilfe') return t.gespraechshilfe[q.index];
  const ort = t.situationen.find((s) => s.art === q.ort)!;
  const liste = q.gruppe === 'felder' ? (ort.felder ?? []) : ort.saetze;
  return liste[q.index];
}

export function baueBibliothek(t: SprechhilfeTexte): AussagenBibliothek {
  const kategorien: BibliothekKategorie[] = KATEGORIE_IDS.map((id) => ({
    id,
    titel: t.kategorien[id],
  }));
  const aussagen: BibliothekAussage[] = AUSSAGEN_META.map((meta) => {
    const eintrag = leseQuelle(t, meta.quelle);
    return {
      id: meta.id,
      wort: eintrag.wort,
      text: eintrag.text,
      symbol: meta.symbol,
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
