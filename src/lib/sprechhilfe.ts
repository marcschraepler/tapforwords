/**
 * Sprechhilfe (/sprechhilfe/, 02.12.2026): Werkzeug im Vollbild für Menschen
 * mit Aphasie. Tippen zeigt einen Satz groß und spricht ihn auf Wunsch.
 * Discovery und Begründung im Notion-Roadmap-Eintrag „Aphasie: schlanke Hilfe
 * beim Sprechen und Verstehen“.
 *
 * Zweckbestimmung: Alltagshilfe zur Verständigung. Keine Diagnose, keine
 * Therapie, keine Übung: deshalb nur Sätze, die eine Person selbst sagen will,
 * nie eine Frage nach Befinden oder Symptomen, die das Werkzeug auswertet.
 *
 * Texte je Sprache in sprechhilfe-texte/, hier nur Symbole, Reihenfolge und Pfade.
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
  /** Kurzes Wort auf dem Feld. */
  wort?: string;
  /** Was groß angezeigt und gesprochen wird. */
  text: string;
  symbol?: string;
}

const bild = (...namen: string[]) => namen.map((n) => `bild:${n}`);
const AUSWEIS = 'bild:ausweis';

/** Gemalte Piktogramme (public/sprechhilfe-bilder/kacheln/, Marc 05.12.2026), je Position gleich in jeder Sprache. */
const SYMBOLE = {
  tafel: [...bild('schmerzen', 'durst'), 'bild:toilette', ...bild('hilfe')],
  esGehtUm: bild('person', 'ort', 'zeitpunkt', 'problem', 'frage', 'schoen'),
  gespraechshilfe: bild('verstehe', 'noch-einmal', 'langsamer', 'warten', 'zeit', 'nicht-das', 'fast-richtig', 'ja-oder-nein', 'zeigen', 'aufschreiben'),
};

/** Symbole je Ort; `felder` und `saetze` je Position, wo der Ort sie trägt. */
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

export const SEITEN_SCHLUESSEL = ['tafel', 'gespraech', 'nachfragen', 'thema', 'staerke', 'schreiben', 'hilfe', 'sprache', 'ton', 'stimme', 'stimmenNeu', 'tonhilfe', 'install', 'vorlagen', 'sicherung', 'anleitung', 'wortFinden', 'info', 'fachkraefte', 'grundlagen', 'forschung', 'einsatz', 'technik', 'entstehung', 'funktion', 'zuruecksetzen', 'kontakt', 'lizenzen', 'rueckmeldung', 'anzeige', 'aufsteller', 'ausweis', 'karte', 'karteBearbeiten', 'karteDrucken'] as const;
export type SeitenSchluessel = (typeof SEITEN_SCHLUESSEL)[number];

/** Seiten hinter der Kachel „Gespräch“. */
export const GESPRAECH_ORDNER = ['nachfragen', 'thema', 'staerke'] as const;
export type GespraechOrdner = (typeof GESPRAECH_ORDNER)[number];

function baue(sprache: Sprache, t: SprechhilfeTexte) {
  const basis = SPRECHHILFE_BASEN[sprache];
  const slugs = en.slugs;
  const pfade: Record<SeitenSchluessel, string> = {
    tafel: basis,
    gespraech: `${basis}${slugs.gespraech}/`,
    nachfragen: `${basis}${slugs.nachfragen}/`,
    thema: `${basis}${slugs.thema}/`,
    staerke: `${basis}${slugs.staerke}/`,
    schreiben: `${basis}${slugs.schreiben}/`,
    hilfe: `${basis}${slugs.hilfe}/`,
    ...(Object.fromEntries((['sprache', 'ton', 'stimme', 'stimmenNeu', 'tonhilfe', 'install', 'vorlagen', 'sicherung', 'anleitung', 'wortFinden', 'info', 'lizenzen', 'rueckmeldung', 'anzeige', 'forschung', 'kontakt', 'fachkraefte', 'grundlagen', 'einsatz', 'technik', 'entstehung', 'funktion', 'zuruecksetzen'] as const).map((k) => [k, `${basis}${slugs.hilfe}/${slugs[k]}/`])) as Record<'sprache' | 'ton' | 'stimme' | 'stimmenNeu' | 'tonhilfe' | 'install' | 'vorlagen' | 'sicherung' | 'anleitung' | 'wortFinden' | 'info' | 'lizenzen' | 'rueckmeldung' | 'anzeige' | 'forschung' | 'kontakt' | 'fachkraefte' | 'grundlagen' | 'einsatz' | 'technik' | 'entstehung' | 'funktion' | 'zuruecksetzen', string>),
    aufsteller: `${basis}${slugs.aufsteller}/`,
    ausweis: `${basis}${slugs.ausweis}/`,
    karte: `${basis}${slugs.karte}/`,
    karteBearbeiten: `${basis}${slugs.karte}/${slugs.karteBearbeiten}/`,
    karteDrucken: `${basis}${slugs.karte}/${slugs.karteDrucken}/`,
  };
  const mitSymbol = <T extends object>(liste: T[], symbole: string[]) => liste.map((s, i) => ({ ...s, symbol: symbole[i] }));
  const situationen = t.situationen.map((s, i) => {
    const ort = ORTE[s.art];
    const slug = en.situationen[i]?.slug ?? s.slug;
    return {
      ...s,
      slug,
      ogSlug: s.slug,
      symbol: ort.symbol,
      pfad: `${basis}${slug}/`,
      felder: mitSymbol(s.felder ?? [], ort.felder ?? []) as Satz[],
      saetze: mitSymbol(s.saetze, ort.saetze ?? []) as Satz[],
    };
  });

  /** Reiter am unteren Rand, auf jeder Hauptseite des Werkzeugs gleich. */
  const reiter: { href: string; label: string; symbol: string; symbolAktiv: string; art?: 'tafel' | 'hilfe'; auch?: string[] }[] = [
    { href: pfade.tafel, label: t.reiter.tafel, symbol: 'ph:house-bold', symbolAktiv: 'ph:house-fill', art: 'tafel' },
    { href: pfade.schreiben, label: t.reiter.schreiben, symbol: 'ph:list-bullets-bold', symbolAktiv: 'ph:list-bullets-fill', auch: [...situationen.map((s) => s.pfad), pfade.gespraech, ...GESPRAECH_ORDNER.map((o) => pfade[o])] },
    { href: pfade.hilfe, label: t.reiter.hilfe, symbol: 'ph:gear-six-bold', symbolAktiv: 'ph:gear-six-fill', art: 'hilfe', auch: [pfade.sprache, pfade.ton, pfade.anzeige, pfade.stimme, pfade.stimmenNeu, pfade.tonhilfe, pfade.install, pfade.vorlagen, pfade.sicherung, pfade.anleitung, pfade.wortFinden, pfade.info, pfade.lizenzen, pfade.rueckmeldung, pfade.forschung, pfade.kontakt, pfade.fachkraefte, pfade.grundlagen, pfade.einsatz, pfade.technik, pfade.entstehung, pfade.funktion, pfade.zuruecksetzen, pfade.karte, pfade.karteBearbeiten, pfade.karteDrucken, pfade.ausweis, pfade.aufsteller] },
  ];

  const bibliothek = baueBibliothek(t, sprache);

  return {
    ...t,
    sprache,
    basis,
    url: `https://tapforwords.app${basis}`,
    pfade,
    reiter,
    bibliothek,
    /**
     * Ja, Nein und Weiß nicht stehen oben auf Start (Marc, 08.12.2026). Die dritte Antwort
     * gehört dazu, weil Ja und Nein allein „Weiß nicht“ als Zustimmung oder Ablehnung
     * erscheinen lassen (Supported Conversation, Kagan 2001, PMID 11407567).
     * Ein Ja gilt nicht als belastbare Zustimmung: Die Hilfe fragt nichts ab.
     */
    antworten: t.antworten as Satz[],
    /** Was nicht warten kann, steht vor jeder Ortswahl. */
    tafel: mitSymbol(t.tafel, SYMBOLE.tafel),
    /** „Es geht um …“: damit das Gegenüber gezielt raten und nachfragen kann (Chat Help bei Aphasia Duo). */
    esGehtUm: mitSymbol(t.esGehtUm, SYMBOLE.esGehtUm),
    /** Missverständnisse beheben: Verstehen sichern, Tempo steuern, Hilfen erbitten. */
    gespraechshilfe: mitSymbol(t.gespraechshilfe, SYMBOLE.gespraechshilfe),
    /**
     * Drei Stufen als wachsende Kreise mit Wort, ohne Zahlen: Wer Zahlen nicht sicher
     * versteht, zeigt trotzdem „wenig“ oder „sehr“. Nichts wird gespeichert oder
     * ausgewertet; die Skala ersetzt kein Schmerz- oder Befindensinstrument.
     */
    skala: t.skala.map((s, stufe) => ({ ...s, stufe })),
    /**
     * Die Tafel ordnet nach Orten statt nach Wortarten (Fachrückmeldung 04.12.2026, nach dem
     * Vorbild der schwedischen Aphasie-Vereinigung). Zuhause trägt Gefühle und
     * Mitreden: Menschen mit Aphasie wollen nicht nur versorgt werden (Fried-Oken
     * 2015); Gegenüber ist dort die Familie, deshalb „du“.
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
 * Die Karte für das Gegenüber (`karte`) nutzt die gut belegten Griffe der
 * Gesprächspartner-Unterstützung (Kagan 2001, PMID 11407567; Simmons-Mackie
 * 2010, PMID 21112422; 2016, PMID 27117383): langsam, Fragen mit Ja
 * oder Nein, Zeit lassen; auf drei Bitten gekürzt (Marc, 05.12.2026). Satzanfänge mit wenigen
 * Ergänzungen: zwei Tipps statt eines Satzes (Aphasia Duo, Speech Assistant AAC).
 */
export const sprechhilfe = (sprache: Sprache) => FASSUNGEN[sprache];

/** Gemalte Bilder für eigene Kacheln, benannt nach dem Wort einer festen Kachel mit demselben Bild. */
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

export type Situation = ReturnType<typeof sprechhilfe>['situationen'][number];

/** Hintergrundbild für den Sperrbildschirm (scripts/generate-sprechhilfe-og.mjs). */
export function ausweisBild(sprache: Sprache) {
  const datei = `${sprechhilfe(sprache).ausweisseite.datei}.png`;
  return { src: `/sprechhilfe-bilder/sperrbildschirm-${sprache}.png?v=${SPRECHHILFE_OG_VERSION}`, datei };
}

export function seitenPfad(sprache: Sprache, seite: SeitenSchluessel | number): string {
  const f = sprechhilfe(sprache);
  return typeof seite === 'number' ? f.situationen[seite].pfad : f.pfade[seite];
}

/** Gegenstücke derselben Seite je Sprache für `hreflang`; Deutsch ist der Rückfall. */
export function hreflangPaar(seite: SeitenSchluessel | number) {
  const url = (s: Sprache) => `https://tapforwords.app${seitenPfad(s, seite)}`;
  return [
    ...SPRACHEN.map((s) => ({ hreflang: s as string, href: url(s) })),
    { hreflang: 'x-default', href: url('en') },
  ];
}

/** Nach jedem Lauf von scripts/generate-sprechhilfe-og.mjs hochzählen: Messenger halten Vorschaubilder wochenlang. */
export const SPRECHHILFE_OG_VERSION = '2026-12-14';

/** Vorschaubild beim Teilen: je Ort mit dessen Satz, sonst „Ich habe Durst“. */
export function vorschaubild(sprache: Sprache, seite: SeitenSchluessel | number) {
  const f = sprechhilfe(sprache);
  const ort = typeof seite === 'number' ? f.situationen[seite] : undefined;
  const satz = ort ? ort.bildSatz : f.tafel[1].text;
  return {
    bild: `/og/sprechhilfe-${sprache}${ort ? `-${ort.ogSlug}` : ''}.png?v=${SPRECHHILFE_OG_VERSION}`,
    alt: f.vorschaubild.alt.replace('{satz}', satz),
  };
}

export { EIGENE_MAX_ANZAHL, EIGENE_MAX_LAENGE } from './sprechhilfe-grenzen';
