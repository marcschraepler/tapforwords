/**
 * Personal aphasia card (07.12.2026). IDs are stored instead of texts so that the card
 * follows the chosen language; only own sentence, own request and personal details are free text.
 * The list of difficulties is based on the card of Aphasie Québec; “speaking” and “understanding” are worded more broadly:
 * https://aphasiequebec.com/wp-content/uploads/2026/07/Carte-Aphasie-fr.pdf
 */
import type { AppTexts } from './texts/de';

export const HEAD_IDS = ['aphasie', 'schwerfallen', 'worte', 'person', 'schlaganfall', 'eigen'] as const;
export const DIFFICULT_IDS = ['verstehenSchnell', 'zahlen', 'woerter', 'aussprechen', 'schreiben', 'lesen'] as const;
/** Each group is arranged by itself. A new request goes to the end of its group: that keeps every learned place. */
export const MAIN_REQUESTS = ['zeit', 'langsam', 'jaNein', 'aufschreiben', 'zeigen', 'direkt'] as const;
export const MORE_REQUESTS = ['kurzeSaetze', 'verstehenPruefen', 'hilfeNutzen', 'tempo'] as const;
export const REQUEST_IDS = [...MAIN_REQUESTS, ...MORE_REQUESTS] as const;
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

export type LockId = 'kurz' | RequestId | 'eigen' | 'schwer' | 'dank';

/** The order a person has given the statements, ticked or not. A list is only there if it differs from the standard one. */
export interface CardOrder {
  bitten?: RequestId[];
  schwer?: DifficultId[];
}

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
  order?: CardOrder;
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

/** Every ID exactly once: as stored within its group, then whatever the stored order does not know. */
const arranged = <T extends string>(value: unknown, groups: readonly (readonly T[])[]): T[] => {
  const stored = Array.isArray(value) ? [...new Set<unknown>(value)] : [];
  return groups.flatMap((group) => [...stored.filter((id): id is T => (group as readonly unknown[]).includes(id)), ...group.filter((id) => !stored.includes(id))]);
};

/** All statements in the order of the person: for the editor, and what every output follows. */
export function cardOrder(card: { order?: unknown }): Required<CardOrder> {
  const order = (card.order && typeof card.order === 'object' ? card.order : {}) as Partial<Record<keyof CardOrder, unknown>>;
  return { bitten: arranged<RequestId>(order.bitten, [MAIN_REQUESTS, MORE_REQUESTS]), schwer: arranged<DifficultId>(order.schwer, [DIFFICULT_IDS]) };
}

/** These two change places; ticks and all others stay. */
export function swapOnCard(card: { order?: CardOrder }, list: keyof CardOrder, a: string, b: string): CardOrder {
  const order = cardOrder(card);
  return { ...order, [list]: (order[list] as string[]).map((id) => (id === a ? b : id === b ? a : id)) };
}

const changedOrder = (order: Required<CardOrder>): { order?: CardOrder } => {
  const same = (a: readonly string[], b: readonly string[]) => a.join() === b.join();
  const changed = { ...(!same(order.bitten, REQUEST_IDS) && { bitten: order.bitten }), ...(!same(order.schwer, DIFFICULT_IDS) && { schwer: order.schwer }) };
  return Object.keys(changed).length ? { order: changed } : {};
};

const lockOrder = (order: Required<CardOrder>): LockId[] => ['kurz', ...order.bitten, 'eigen', 'schwer', 'dank'];
/** A choice for the lock screen in the order of the card: what comes last there is the first to go when space runs out. */
export const lockSorted = (card: Card, chosen: readonly string[]): LockId[] => lockOrder(cardOrder(card)).filter((id) => chosen.includes(id));

export function cleanCard(raw: unknown): Card | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const r = raw as Partial<Record<keyof Card, unknown>>;
  const order = cardOrder(r);
  const customRequest = text(r.eigeneBitte, CARD_MAX.eigeneBitte);
  return {
    kopf: HEAD_IDS.find((id) => id === r.kopf) ?? DEFAULT_CARD.kopf,
    eigen: text(r.eigen, CARD_MAX.eigen),
    schwer: selection(r.schwer, order.schwer),
    bitten: Array.isArray(r.bitten) ? selection(r.bitten, order.bitten) : selection(DEFAULT_CARD.bitten, order.bitten),
    eigeneBitte: customRequest,
    dank: r.dank === true,
    name: text(r.name, CARD_MAX.name),
    kontaktName: text(r.kontaktName, CARD_MAX.kontaktName),
    kontaktTelefon: text(r.kontaktTelefon, CARD_MAX.kontaktTelefon),
    aufSperrbild: r.aufSperrbild === true,
    ...(Array.isArray(r.sperrWahl) ? { sperrWahl: selection(r.sperrWahl, lockOrder(order)) } : {}),
    ...changedOrder(order),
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

/** `rest`: own requests that no longer fit the one own line of the card. */
export function fromOldCard(raw: string | null): { card: Card; rest: string[]; waiting?: true } | null {
  const alt = readJson(raw);
  if (!alt || typeof alt !== 'object') return null;
  const a = alt as Record<string, unknown>;
  if (Array.isArray(a.waiting)) return { card: { ...DEFAULT_CARD }, rest: a.waiting.filter((x) => typeof x === 'string'), waiting: true };
  const sentence = text(a.hinweisSatz ?? OLD_SENTENCE, CARD_MAX.eigen);
  const requests = ['bitte1', 'bitte2', 'bitte3'].map((k, i) => text(a[k] ?? Object.keys(OLD_REQUESTS)[i], CARD_MAX.eigeneBitte)).filter(Boolean);
  const own = requests.filter((b) => !OLD_REQUESTS[b]);
  let fits = own.length;
  while (own.slice(0, fits).join(' ').length > CARD_MAX.eigeneBitte) fits--;
  const card = cleanCard({
    kopf: sentence ? 'eigen' : 'aphasie',
    eigen: sentence,
    bitten: requests.map((b) => OLD_REQUESTS[b]).filter(Boolean),
    eigeneBitte: own.slice(0, fits).join(' '),
    name: a.name,
    kontaktName: a.kontaktName,
    kontaktTelefon: a.kontaktTelefon,
  });
  return card && { card, rest: own.slice(fits) };
}

export interface CardContent {
  aphasiaCardTitle: string;
  titel: string;
  kurz: string;
  difficultTitle: string;
  schwer: string[];
  bitte: string;
  /** `own` marks text the person wrote: it stays in the language of the app when the card changes its language. */
  bitten: { text: string; bild: string; own?: true }[];
  titleOwn: boolean;
  dank: string;
  name: string;
  contactLabel: string;
  kontaktName: string;
  kontaktTelefon: string;
  anrufen: string;
  callLabel: string;
  /** Dialable number of the contact person for the call link of the full-screen card; empty without digits. */
  tel: string;
  /** What is read aloud for the full-screen card; without name and phone. */
  spoken: string;
  /** The same text in pieces. The fixed ones have a recording each (`cardSpeech`), what the person wrote has none. */
  parts: string[];
}

/** One and two digit country codes; all others have three (ITU-T E.164). */
const COUNTRY = /^(?:[17]|2[07]|3[0-469]|4[013-9]|5[1-8]|6[0-6]|8[1246]|9[0-58])/;

/**
 * How the number is shown. What the person has grouped stays as typed. An international number typed in one go is only
 * spaced: country code, then threes. National numbers stay whole, because their area codes differ in length.
 */
export function readablePhone(typed: string): string {
  const [, prefix, rest] = /^(\+|00)(\d{7,})$/.exec(typed.trim()) ?? [];
  if (!prefix || !rest) return typed;
  const country = COUNTRY.exec(rest)?.[0] ?? rest.slice(0, 3);
  // A single last digit joins the group before it.
  const groups = rest.slice(country.length).match(/\d{3}(?=\d{2})|\d+/g) ?? [];
  return [prefix + country, ...groups].join(' ');
}

/**
 * The first number of what was typed in. “+49 (0) 89 …” is written with a zero that must not be dialled, and a slash
 * separates either the area code (“089/123456”) or a second number (“089 123456 / 0171 999999”).
 */
export function dialable(typed: string): string {
  const digits = (part: string) => part.replace(/\D/g, '').length;
  const part = typed.split(/[^\d\s()+./\-–]+/).find((p) => digits(p) > 0) ?? '';
  const [first, ...others] = part.split('/');
  const number = digits(first) >= 6 ? first : [first, ...others].join('');
  return number.replace(/^(\s*(?:\+|00)[\d\s]*)\(0\)/, '$1').replace(/[^\d+]/g, '');
}

/** The card as it goes on paper without name and contact person; the stored card stays as it is. */
export const withoutContact = (card: Card): Card => ({ ...card, name: '', kontaktName: '', kontaktTelefon: '' });
export const hasContact = (card: Card): boolean => Boolean(card.name || card.kontaktName || card.kontaktTelefon);

const difficultLead = (t: AppTexts['karte']): string => `${t.difficultTitle}:`;
const difficultPart = (t: AppTexts['karte'], id: DifficultId): string => `${t.schwer[id]}.`;

/** Every fixed piece a card can consist of: all combinations together would be thousands of recordings. */
export const cardSpeech = (t: AppTexts['karte']): string[] => [
  t.titel,
  t.headings.person,
  t.headings.schlaganfall,
  t.kurz,
  t.wordsShort,
  t.difficultShort,
  difficultLead(t),
  ...DIFFICULT_IDS.map((id) => difficultPart(t, id)),
  ...REQUEST_IDS.map((id) => t.spoken[id]),
  t.dank,
];

export function cardContent(t: AppTexts['karte'], card: Card): CardContent {
  const own = card.kopf === 'eigen' && card.eigen !== '';
  const title = own ? card.eigen : card.kopf === 'person' || card.kopf === 'schlaganfall' ? t.headings[card.kopf] : t.titel;
  const short = own ? '' : card.kopf === 'worte' ? t.wordsShort : card.kopf === 'schwerfallen' ? t.difficultShort : t.kurz;
  const difficult = card.schwer.map((id) => t.schwer[id]);
  const requests = [
    ...card.bitten.map((id) => ({ text: t.bitten[id], bild: REQUEST_IMAGE[id] })),
    ...(card.eigeneBitte ? [{ text: card.eigeneBitte, bild: CUSTOM_REQUEST_IMAGE, own: true as const }] : []),
  ];
  const contactTelefon = readablePhone(card.kontaktTelefon).replace(/ /g, '\u00a0');
  const call = [card.kontaktName, contactTelefon].filter(Boolean).join(', ');
  const difficultSentence = difficult.length ? `${t.difficultTitle} ${difficult.join(', ')}.` : '';
  const start = [title, short];
  const end = [...card.bitten.map((id) => t.spoken[id]), card.eigeneBitte, card.dank ? t.dank : ''];
  const spoken = [...start, difficultSentence, ...end].filter(Boolean).join(' ');
  const parts = [...start, ...(difficult.length ? [difficultLead(t), ...card.schwer.map((id) => difficultPart(t, id))] : []), ...end].filter(Boolean);
  return {
    aphasiaCardTitle: t.aphasiaCardTitle,
    titel: title,
    titleOwn: own,
    kurz: short,
    difficultTitle: t.difficultTitle,
    schwer: difficult,
    bitte: t.bitte,
    bitten: requests,
    dank: card.dank ? t.dank : '',
    name: card.name,
    contactLabel: t.contactLabel,
    kontaktName: card.kontaktName,
    kontaktTelefon: contactTelefon,
    anrufen: call ? `${t.anrufen} ${call}` : '',
    callLabel: t.callNumber,
    tel: dialable(card.kontaktTelefon),
    spoken,
    parts,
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
  // The long explanation is too much from a distance; a short sentence somebody chose stays.
  const short = card.kopf === 'worte' || card.kopf === 'schwerfallen';
  return [...(short ? ['kurz' as const] : []), ...requests.slice(0, 3)];
}

const isRequest = (id: string) => id === 'eigen' || (REQUEST_IDS as readonly string[]).includes(id);

/**
 * Keeps the selection for the lock screen in step with the edited card. Without this, exchanged requests would be missing on
 * the picture without any notice. Undefined means: back to the suggestion.
 */
export function lockAfterEdit(before: Card, after: Card): string[] | undefined {
  if (!before.sperrWahl) return undefined;
  const requestsOf = (card: Card): string[] => [...card.bitten, ...(card.eigeneBitte ? ['eigen'] : [])];
  const now = requestsOf(after);
  const kept = before.sperrWahl.filter((id) => !isRequest(id) || now.includes(id));
  if (before.sperrWahl.some(isRequest) && !kept.some(isRequest)) return undefined;
  const added = now.filter((id) => !requestsOf(before).includes(id));
  const room = Math.max(0, 3 - kept.filter(isRequest).length);
  const chosen = [...kept, ...added.slice(0, room)];
  return lockSorted(after, chosen);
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

/** What the picture shows: requests that are no longer on the card must not leave it empty. */
export function lockChoice(card: Card): LockId[] {
  if (!card.sperrWahl) return lockSuggestion(card);
  const present = (id: string) => (id === 'eigen' ? card.eigeneBitte !== '' : (card.bitten as string[]).includes(id));
  const kept = (card.sperrWahl as LockId[]).filter((id) => !isRequest(id) || present(id));
  return card.sperrWahl.some(isRequest) && !kept.some(isRequest) ? lockSuggestion(card) : kept;
}

/** What goes first when the picture is too full: thanks and difficulties, then further requests; one request stays longest. */
export function lockWithoutLast(choice: readonly LockId[]): LockId[] {
  const requests = choice.filter(isRequest);
  const last = choice.filter((id) => !isRequest(id) && id !== 'kurz').slice(-1)[0] ?? (requests.length > 1 ? requests.slice(-1)[0] : choice.includes('kurz') ? 'kurz' : requests[0]);
  return choice.filter((id) => id !== last);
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
