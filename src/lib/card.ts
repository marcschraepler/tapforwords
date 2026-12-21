/**
 * Personal aphasia card (07.12.2026). IDs are stored instead of texts so that the card
 * follows the chosen language; only own sentence, own request and personal details are free text.
 * „Mir fällt schwer“ follows the card of Aphasie Québec point by point:
 * https://aphasiequebec.com/wp-content/uploads/2026/07/Carte-Aphasie-fr.pdf
 */
import type { AppTexts } from './texts/de';

export const HEAD_IDS = ['aphasie', 'worte', 'person', 'schlaganfall', 'eigen'] as const;
export const DIFFICULT_IDS = ['verstehenSchnell', 'zahlen', 'woerter', 'aussprechen', 'schreiben', 'lesen'] as const;
export const REQUEST_IDS = [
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
export type HeadId = (typeof HEAD_IDS)[number];
export type DifficultId = (typeof DIFFICULT_IDS)[number];
export type RequestId = (typeof REQUEST_IDS)[number];

export const REQUEST_IMAGE: Record<RequestId, string> = {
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
export const CUSTOM_REQUEST_IMAGE = 'mit-mir-reden';
export const CARD_MAX = { eigen: 160, eigeneBitte: 160, name: 60, kontaktName: 60, kontaktTelefon: 30 } as const;

export const LOCK_IDS = ['kurz', ...REQUEST_IDS, 'eigen', 'schwer', 'dank'] as const;
export type LockId = (typeof LOCK_IDS)[number];

export interface Card {
  kopf: HeadId;
  eigen: string;
  schwer: DifficultId[];
  bitten: RequestId[];
  eigeneBitte: string;
  dank: boolean;
  name: string;
  kontaktName: string;
  kontaktTelefon: string;
  aufSperrbild: boolean;
  /** Only set if not everything fits legibly on the lock screen: what should be on it. */
  sperrWahl?: string[];
}

export const DEFAULT_CARD: Readonly<Card> = {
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

const text = (value: unknown, max: number): string => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '');
const selection = <T extends string>(value: unknown, allowed: readonly T[]): T[] => (Array.isArray(value) ? allowed.filter((id) => value.includes(id)) : []);

export function cleanCard(raw: unknown): Card | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const r = raw as Partial<Record<keyof Card, unknown>>;
  const customRequest = text(r.eigeneBitte, CARD_MAX.eigeneBitte);
  return {
    kopf: HEAD_IDS.find((id) => id === r.kopf) ?? DEFAULT_CARD.kopf,
    eigen: text(r.eigen, CARD_MAX.eigen),
    schwer: selection(r.schwer, DIFFICULT_IDS),
    bitten: Array.isArray(r.bitten) ? selection(r.bitten, REQUEST_IDS) : [...DEFAULT_CARD.bitten],
    eigeneBitte: customRequest,
    dank: r.dank === true,
    name: text(r.name, CARD_MAX.name),
    kontaktName: text(r.kontaktName, CARD_MAX.kontaktName),
    kontaktTelefon: text(r.kontaktTelefon, CARD_MAX.kontaktTelefon),
    aufSperrbild: r.aufSperrbild === true,
    ...(Array.isArray(r.sperrWahl) ? { sperrWahl: selection(r.sperrWahl, LOCK_IDS) } : {}),
  };
}

function readJson(raw: string | null): unknown {
  try {
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export const loadCard = (raw: string | null): Card => cleanCard(readJson(raw)) ?? { ...DEFAULT_CARD };

export const isDefault = (card: Card): boolean => JSON.stringify(cleanCard(card)) === JSON.stringify(cleanCard(DEFAULT_CARD));

/** Defaults of the former page /kommunikationskarte/: whoever did not change them gets the matching ID. */
const OLD_REQUESTS: Record<string, RequestId> = {
  'Bitte sprechen Sie langsam und in kurzen Sätzen.': 'langsam',
  'Bitte geben Sie mir Zeit zum Antworten.': 'zeit',
  'Schreiben Sie mir gern auf, was Sie meinen.': 'aufschreiben',
};
const OLD_SENTENCE = 'Ich hatte einen Schlaganfall. Ich verstehe Sie, brauche aber mehr Zeit zum Sprechen.';

export function fromOldCard(raw: string | null): Card | null {
  const alt = readJson(raw);
  if (!alt || typeof alt !== 'object') return null;
  const a = alt as Record<string, unknown>;
  const sentence = text(a.noticeSentence ?? OLD_SENTENCE, CARD_MAX.eigen);
  const requests = ['bitte1', 'bitte2', 'bitte3'].map((k, i) => text(a[k] ?? Object.keys(OLD_REQUESTS)[i], CARD_MAX.eigeneBitte)).filter(Boolean);
  return cleanCard({
    kopf: sentence ? 'eigen' : 'aphasie',
    eigen: sentence,
    bitten: requests.map((b) => OLD_REQUESTS[b]).filter(Boolean),
    eigeneBitte: requests.filter((b) => !OLD_REQUESTS[b]).join(' '),
    name: a.name,
    kontaktName: a.kontaktName,
    kontaktTelefon: a.kontaktTelefon,
  });
}

export interface CardContent {
  aphasiaCardTitle: string;
  titel: string;
  kurz: string;
  difficultTitle: string;
  schwer: string[];
  bitte: string;
  bitten: { text: string; bild: string }[];
  dank: string;
  nameLabel: string;
  name: string;
  contactLabel: string;
  kontaktName: string;
  kontaktTelefon: string;
  anrufen: string;
  /** Dialable number of the trusted person for the call link of the full-screen card; empty without digits. */
  tel: string;
  /** What is read aloud for the full-screen card; without name and phone. */
  spoken: string;
}

export function cardContent(t: AppTexts['karte'], card: Card): CardContent {
  const own = card.kopf === 'eigen' && card.eigen !== '';
  const title = own ? card.eigen : card.kopf === 'person' || card.kopf === 'schlaganfall' ? t.headings[card.kopf] : t.titel;
  const short = own ? '' : card.kopf === 'worte' ? t.wordsShort : t.kurz;
  const difficult = card.schwer.map((id) => t.schwer[id]);
  const requests = [
    ...card.bitten.map((id) => ({ text: t.bitten[id], bild: REQUEST_IMAGE[id] })),
    ...(card.eigeneBitte ? [{ text: card.eigeneBitte, bild: CUSTOM_REQUEST_IMAGE }] : []),
  ];
  const contactTelefon = card.kontaktTelefon.replace(/ /g, '\u00a0');
  const call = [card.kontaktName, contactTelefon].filter(Boolean).join(', ');
  const difficultSentence = difficult.length ? `${t.difficultTitle} ${difficult.join(', ')}.` : '';
  const spoken = [
    title,
    short,
    difficultSentence,
    ...card.bitten.map((id) => t.spoken[id]),
    card.eigeneBitte,
    card.dank ? t.dank : '',
  ]
    .filter(Boolean)
    .join(' ');
  return {
    aphasiaCardTitle: t.aphasiaCardTitle,
    titel: title,
    kurz: short,
    difficultTitle: t.difficultTitle,
    schwer: difficult,
    bitte: t.bitte,
    bitten: requests,
    dank: card.dank ? t.dank : '',
    nameLabel: t.nameLabel,
    name: card.name,
    contactLabel: t.contactLabel,
    kontaktName: card.kontaktName,
    kontaktTelefon: contactTelefon,
    anrufen: call ? `${t.anrufen} ${call}` : '',
    tel: /\d/.test(card.kontaktTelefon) ? card.kontaktTelefon.replace(/[^\d+]/g, '') : '',
    spoken,
  };
}

/** Selectable details of the lock screen image in card order; the heading is always on it. */
export function lockItem(card: Card, k: CardContent): { id: LockId; text: string }[] {
  const item: { id: LockId; text: string }[] = [
    { id: 'kurz', text: k.kurz },
    ...card.bitten.map((id, i) => ({ id, text: k.bitten[i].text })),
    { id: 'eigen', text: card.eigeneBitte },
    { id: 'schwer', text: k.schwer.length ? `${k.difficultTitle} ${k.schwer.join(', ')}` : '' },
    { id: 'dank', text: k.dank },
  ];
  return item.filter((p) => p.text);
}

/** Initial selection: explanation and three requests, the self-written one first. Visibly deselectable. */
export function lockSuggestion(card: Card): LockId[] {
  const requests: LockId[] = [...(card.eigeneBitte ? ['eigen' as const] : []), ...card.bitten];
  return ['kurz', ...requests.slice(0, 3)];
}

export function lockContent(k: CardContent, card: Card, choice: readonly string[]): CardContent {
  const requests = k.bitten.filter((_, i) => choice.includes(card.bitten[i] ?? 'eigen'));
  return {
    ...k,
    kurz: choice.includes('kurz') ? k.kurz : '',
    bitten: requests,
    schwer: choice.includes('schwer') ? k.schwer : [],
    dank: choice.includes('dank') ? k.dank : '',
  };
}

/** At most three requests: those chosen for the lock screen, otherwise the suggestion. */
export function emergencyRequests(card: Card): LockId[] {
  const present = (id: LockId) => (id === 'eigen' ? card.eigeneBitte !== '' : (card.bitten as string[]).includes(id));
  const chosen = ((card.sperrWahl ?? []) as LockId[]).filter(present);
  const requests = chosen.length ? chosen : lockSuggestion(card).filter(present);
  return [...requests].sort((a, b) => Number(b === 'eigen') - Number(a === 'eigen')).slice(0, 3);
}

/** Short text for the phone’s emergency information: without names and phone numbers. */
export function emergencyText(t: AppTexts['karte'], card: Card): string {
  const sentences = emergencyRequests(card).map((id) => (id === 'eigen' ? card.eigeneBitte : t.spoken[id as RequestId]));
  return [cardContent(t, card).titel, ...sentences].join('\n');
}
