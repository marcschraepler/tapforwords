/**
 * Persönliche Aphasie-Karte (07.12.2026). Gespeichert werden Kennungen statt Texte, damit die Karte
 * der gewählten Sprache folgt; frei sind nur eigener Satz, eigene Bitte und die Angaben zur Person.
 * „Mir fällt schwer“ folgt Punkt für Punkt der Karte von Aphasie Québec:
 * https://aphasiequebec.com/wp-content/uploads/2026/07/Carte-Aphasie-fr.pdf
 */
import type { SprechhilfeTexte } from './sprechhilfe-texte/de';

export const KOPF_IDS = ['aphasie', 'person', 'schlaganfall', 'eigen'] as const;
export const SCHWER_IDS = ['verstehenSchnell', 'zahlen', 'woerter', 'aussprechen', 'schreiben', 'lesen'] as const;
export const BITTE_IDS = ['langsam', 'tempo', 'jaNein', 'zeit', 'aufschreiben', 'zeigen'] as const;
export type KopfId = (typeof KOPF_IDS)[number];
export type SchwerId = (typeof SCHWER_IDS)[number];
export type BitteId = (typeof BITTE_IDS)[number];

export const BITTE_BILD: Record<BitteId, string> = { langsam: 'langsamer', tempo: 'langsamer', jaNein: 'ja-oder-nein', zeit: 'zeit', aufschreiben: 'aufschreiben', zeigen: 'zeigen' };
export const EIGENE_BITTE_BILD = 'mit-mir-reden';
export const BITTEN_MAX = 3;
export const KARTE_MAX = { eigen: 120, eigeneBitte: 120, name: 40, kontaktName: 40, kontaktTelefon: 25 } as const;

export interface Karte {
  kopf: KopfId;
  eigen: string;
  schwer: SchwerId[];
  bitten: BitteId[];
  eigeneBitte: string;
  dank: boolean;
  name: string;
  kontaktName: string;
  kontaktTelefon: string;
  aufSperrbild: boolean;
}

export const STANDARD_KARTE: Readonly<Karte> = {
  kopf: 'aphasie',
  eigen: '',
  schwer: [],
  bitten: ['langsam', 'jaNein', 'zeit'],
  eigeneBitte: '',
  dank: false,
  name: '',
  kontaktName: '',
  kontaktTelefon: '',
  aufSperrbild: false,
};

const text = (wert: unknown, max: number): string => (typeof wert === 'string' ? wert.replace(/\s+/g, ' ').trim().slice(0, max) : '');
const auswahl = <T extends string>(wert: unknown, erlaubt: readonly T[]): T[] => (Array.isArray(wert) ? erlaubt.filter((id) => wert.includes(id)) : []);

export function bereinigeKarte(roh: unknown): Karte | null {
  if (!roh || typeof roh !== 'object' || Array.isArray(roh)) return null;
  const r = roh as Partial<Record<keyof Karte, unknown>>;
  const eigeneBitte = text(r.eigeneBitte, KARTE_MAX.eigeneBitte);
  return {
    kopf: KOPF_IDS.find((id) => id === r.kopf) ?? STANDARD_KARTE.kopf,
    eigen: text(r.eigen, KARTE_MAX.eigen),
    schwer: auswahl(r.schwer, SCHWER_IDS),
    bitten: (Array.isArray(r.bitten) ? auswahl(r.bitten, BITTE_IDS) : [...STANDARD_KARTE.bitten]).slice(0, BITTEN_MAX - (eigeneBitte ? 1 : 0)),
    eigeneBitte,
    dank: r.dank === true,
    name: text(r.name, KARTE_MAX.name),
    kontaktName: text(r.kontaktName, KARTE_MAX.kontaktName),
    kontaktTelefon: text(r.kontaktTelefon, KARTE_MAX.kontaktTelefon),
    aufSperrbild: r.aufSperrbild === true,
  };
}

function liesJson(roh: string | null): unknown {
  try {
    return roh ? JSON.parse(roh) : null;
  } catch {
    return null;
  }
}

export const ladeKarte = (roh: string | null): Karte => bereinigeKarte(liesJson(roh)) ?? { ...STANDARD_KARTE };

export const istStandard = (karte: Karte): boolean => JSON.stringify(bereinigeKarte(karte)) === JSON.stringify(bereinigeKarte(STANDARD_KARTE));

/** Vorgaben der früheren Seite /kommunikationskarte/: Wer sie nicht geändert hat, bekommt die passende Kennung. */
const ALTE_BITTEN: Record<string, BitteId> = {
  'Bitte sprechen Sie langsam und in kurzen Sätzen.': 'langsam',
  'Bitte geben Sie mir Zeit zum Antworten.': 'zeit',
  'Schreiben Sie mir gern auf, was Sie meinen.': 'aufschreiben',
};
const ALTER_SATZ = 'Ich hatte einen Schlaganfall. Ich verstehe Sie, brauche aber mehr Zeit zum Sprechen.';

export function ausAlterKarte(roh: string | null): Karte | null {
  const alt = liesJson(roh);
  if (!alt || typeof alt !== 'object') return null;
  const a = alt as Record<string, unknown>;
  const satz = text(a.hinweisSatz ?? ALTER_SATZ, KARTE_MAX.eigen);
  const bitten = ['bitte1', 'bitte2', 'bitte3'].map((k, i) => text(a[k] ?? Object.keys(ALTE_BITTEN)[i], KARTE_MAX.eigeneBitte)).filter(Boolean);
  return bereinigeKarte({
    kopf: satz ? 'eigen' : 'aphasie',
    eigen: satz,
    bitten: bitten.map((b) => ALTE_BITTEN[b]).filter(Boolean),
    eigeneBitte: bitten.filter((b) => !ALTE_BITTEN[b]).join(' '),
    name: a.name,
    kontaktName: a.kontaktName,
    kontaktTelefon: a.kontaktTelefon,
  });
}

export interface KarteInhalt {
  titel: string;
  kurz: string;
  schwerTitel: string;
  schwer: string[];
  bitte: string;
  bitten: { text: string; bild: string }[];
  dank: string;
  name: string;
  anrufen: string;
  /** Wählbare Nummer der Vertrauensperson für den Anruf-Link der Vollbildkarte; leer ohne Ziffern. */
  tel: string;
  /** Was zur Vollbildkarte vorgelesen wird; ohne Name und Telefon. */
  gesprochen: string;
}

export function karteInhalt(t: SprechhilfeTexte['karte'], karte: Karte): KarteInhalt {
  const eigen = karte.kopf === 'eigen' && karte.eigen !== '';
  const titel = eigen ? karte.eigen : karte.kopf === 'person' || karte.kopf === 'schlaganfall' ? t.koepfe[karte.kopf] : t.titel;
  const bitten = [
    ...karte.bitten.map((id) => ({ text: t.bitten[id], bild: BITTE_BILD[id] })),
    ...(karte.eigeneBitte ? [{ text: karte.eigeneBitte, bild: EIGENE_BITTE_BILD }] : []),
  ];
  const wieStandard = karte.kopf === 'aphasie' && !karte.eigeneBitte && karte.bitten.join() === STANDARD_KARTE.bitten.join();
  const anrufen = [karte.kontaktName, karte.kontaktTelefon.replace(/ /g, '\u00a0')].filter(Boolean).join(', ');
  return {
    titel,
    kurz: eigen ? '' : t.kurz,
    schwerTitel: t.schwerTitel,
    schwer: karte.schwer.map((id) => t.schwer[id]),
    bitte: t.bitte,
    bitten,
    dank: karte.dank ? t.dank : '',
    name: karte.name,
    anrufen: anrufen ? `${t.anrufen} ${anrufen}` : '',
    tel: /\d/.test(karte.kontaktTelefon) ? karte.kontaktTelefon.replace(/[^\d+]/g, '') : '',
    gesprochen: wieStandard
      ? [titel, t.text.slice(t.titel.length).trim()].join(' ')
      : [titel, ...karte.bitten.map((id) => t.gesprochen[id]), karte.eigeneBitte].filter(Boolean).join(' '),
  };
}
