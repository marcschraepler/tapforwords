/**
 * Personal aphasia card (07.12.2026). IDs are stored instead of texts so that the card
 * follows the chosen language; only own sentence, own request and personal details are free text.
 * „Mir fällt schwer“ follows the card of Aphasie Québec point by point:
 * https://aphasiequebec.com/wp-content/uploads/2026/07/Carte-Aphasie-fr.pdf
 */
import type { SprechhilfeTexte } from './sprechhilfe-texte/de';

export const KOPF_IDS = ['aphasie', 'worte', 'person', 'schlaganfall', 'eigen'] as const;
export const SCHWER_IDS = ['verstehenSchnell', 'zahlen', 'woerter', 'aussprechen', 'schreiben', 'lesen'] as const;
export const BITTE_IDS = [
  'zeit',
  'langsam',
  'jaNein',
  'aufschreiben',
  'zeigen',
  'direkt',
  'kurzeSaetze',
  'verstehenPruefen',
  'hilfeNutzen',
  'tempo',
] as const;
export type KopfId = (typeof KOPF_IDS)[number];
export type SchwerId = (typeof SCHWER_IDS)[number];
export type BitteId = (typeof BITTE_IDS)[number];

export const BITTE_BILD: Record<BitteId, string> = {
  zeit: 'zeit',
  langsam: 'langsamer',
  jaNein: 'ja-oder-nein',
  aufschreiben: 'aufschreiben',
  zeigen: 'zeigen',
  direkt: 'mit-mir-reden',
  kurzeSaetze: 'einfach',
  verstehenPruefen: 'verstehe',
  hilfeNutzen: 'gespraech',
  tempo: 'langsamer',
};
export const EIGENE_BITTE_BILD = 'mit-mir-reden';
export const KARTE_MAX = { eigen: 160, eigeneBitte: 160, name: 60, kontaktName: 60, kontaktTelefon: 30 } as const;

export const SPERR_IDS = ['kurz', ...BITTE_IDS, 'eigen', 'schwer', 'dank'] as const;
export type SperrId = (typeof SPERR_IDS)[number];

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
  /** Only set if not everything fits legibly on the lock screen: what should be on it. */
  sperrWahl?: string[];
}

export const STANDARD_KARTE: Readonly<Karte> = {
  kopf: 'aphasie',
  eigen: '',
  schwer: [],
  bitten: ['zeit', 'langsam', 'jaNein'],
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
    bitten: Array.isArray(r.bitten) ? auswahl(r.bitten, BITTE_IDS) : [...STANDARD_KARTE.bitten],
    eigeneBitte,
    dank: r.dank === true,
    name: text(r.name, KARTE_MAX.name),
    kontaktName: text(r.kontaktName, KARTE_MAX.kontaktName),
    kontaktTelefon: text(r.kontaktTelefon, KARTE_MAX.kontaktTelefon),
    aufSperrbild: r.aufSperrbild === true,
    ...(Array.isArray(r.sperrWahl) ? { sperrWahl: auswahl(r.sperrWahl, SPERR_IDS) } : {}),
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

/** Defaults of the former page /kommunikationskarte/: whoever did not change them gets the matching ID. */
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
  ausweisTitel: string;
  titel: string;
  kurz: string;
  schwerTitel: string;
  schwer: string[];
  bitte: string;
  bitten: { text: string; bild: string }[];
  dank: string;
  nameLabel: string;
  name: string;
  kontaktLabel: string;
  kontaktName: string;
  kontaktTelefon: string;
  anrufen: string;
  /** Dialable number of the trusted person for the call link of the full-screen card; empty without digits. */
  tel: string;
  /** What is read aloud for the full-screen card; without name and phone. */
  gesprochen: string;
}

export function karteInhalt(t: SprechhilfeTexte['karte'], karte: Karte): KarteInhalt {
  const eigen = karte.kopf === 'eigen' && karte.eigen !== '';
  const titel = eigen ? karte.eigen : karte.kopf === 'person' || karte.kopf === 'schlaganfall' ? t.koepfe[karte.kopf] : t.titel;
  const kurz = eigen ? '' : karte.kopf === 'worte' ? t.worteKurz : t.kurz;
  const schwer = karte.schwer.map((id) => t.schwer[id]);
  const bitten = [
    ...karte.bitten.map((id) => ({ text: t.bitten[id], bild: BITTE_BILD[id] })),
    ...(karte.eigeneBitte ? [{ text: karte.eigeneBitte, bild: EIGENE_BITTE_BILD }] : []),
  ];
  const kontaktTelefon = karte.kontaktTelefon.replace(/ /g, '\u00a0');
  const anrufen = [karte.kontaktName, kontaktTelefon].filter(Boolean).join(', ');
  const schwerSatz = schwer.length ? `${t.schwerTitel} ${schwer.join(', ')}.` : '';
  const gesprochen = [
    titel,
    kurz,
    schwerSatz,
    ...karte.bitten.map((id) => t.gesprochen[id]),
    karte.eigeneBitte,
    karte.dank ? t.dank : '',
  ]
    .filter(Boolean)
    .join(' ');
  return {
    ausweisTitel: t.ausweisTitel,
    titel,
    kurz,
    schwerTitel: t.schwerTitel,
    schwer,
    bitte: t.bitte,
    bitten,
    dank: karte.dank ? t.dank : '',
    nameLabel: t.nameLabel,
    name: karte.name,
    kontaktLabel: t.kontaktLabel,
    kontaktName: karte.kontaktName,
    kontaktTelefon,
    anrufen: anrufen ? `${t.anrufen} ${anrufen}` : '',
    tel: /\d/.test(karte.kontaktTelefon) ? karte.kontaktTelefon.replace(/[^\d+]/g, '') : '',
    gesprochen,
  };
}

/** Selectable details of the lock screen image in card order; the heading is always on it. */
export function sperrPosten(karte: Karte, k: KarteInhalt): { id: SperrId; text: string }[] {
  const posten: { id: SperrId; text: string }[] = [
    { id: 'kurz', text: k.kurz },
    ...karte.bitten.map((id, i) => ({ id, text: k.bitten[i].text })),
    { id: 'eigen', text: karte.eigeneBitte },
    { id: 'schwer', text: k.schwer.length ? `${k.schwerTitel} ${k.schwer.join(', ')}` : '' },
    { id: 'dank', text: k.dank },
  ];
  return posten.filter((p) => p.text);
}

/** Initial selection: explanation and three requests, the self-written one first. Visibly deselectable. */
export function sperrVorschlag(karte: Karte): SperrId[] {
  const bitten: SperrId[] = [...(karte.eigeneBitte ? ['eigen' as const] : []), ...karte.bitten];
  return ['kurz', ...bitten.slice(0, 3)];
}

export function sperrInhalt(k: KarteInhalt, karte: Karte, wahl: readonly string[]): KarteInhalt {
  const bitten = k.bitten.filter((_, i) => wahl.includes(karte.bitten[i] ?? 'eigen'));
  return {
    ...k,
    kurz: wahl.includes('kurz') ? k.kurz : '',
    bitten,
    schwer: wahl.includes('schwer') ? k.schwer : [],
    dank: wahl.includes('dank') ? k.dank : '',
  };
}

/** At most three requests: those chosen for the lock screen, otherwise the suggestion. */
export function notfallBitten(karte: Karte): SperrId[] {
  const vorhanden = (id: SperrId) => (id === 'eigen' ? karte.eigeneBitte !== '' : (karte.bitten as string[]).includes(id));
  const gewaehlt = ((karte.sperrWahl ?? []) as SperrId[]).filter(vorhanden);
  const bitten = gewaehlt.length ? gewaehlt : sperrVorschlag(karte).filter(vorhanden);
  return [...bitten].sort((a, b) => Number(b === 'eigen') - Number(a === 'eigen')).slice(0, 3);
}

/** Short text for the phone’s emergency information: without names and phone numbers. */
export function notfallText(t: SprechhilfeTexte['karte'], karte: Karte): string {
  const saetze = notfallBitten(karte).map((id) => (id === 'eigen' ? karte.eigeneBitte : t.gesprochen[id as BitteId]));
  return [karteInhalt(t, karte).titel, ...saetze].join('\n');
}
