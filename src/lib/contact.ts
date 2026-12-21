/**
 * Contact and feedback form of Tap for Words. Form, validation (browser and
 * functions/api/kontakt.ts) and e-mail read the same configuration.
 */

export type FieldTyp = 'text' | 'textarea' | 'radio' | 'email' | 'checkbox';

export interface Field {
  name: string;
  label: string;
  typ: FieldTyp;
  /** Text of the error message if the field is left empty. Without it: optional. */
  fehlt?: string;
  hilfe?: string;
  optionen?: readonly { wert: string; text: string; kurz?: string }[];
  autocomplete?: string;
  lines?: number;
  /** Short title in the e-mail instead of the label. */
  mail?: string;
  /** Checkbox: text in the e-mail if it is not ticked. Without it: the line is omitted. */
  nein?: string;
  /** Only visible and sent if this option is selected (NHS “conditional reveal”). */
  onlyIf?: { feld: string; wert: string };
}

export interface Concern {
  /** Page heading. */
  titel: string;
  /** Sentence below the heading; if a link names the resource, `introWithResource` replaces it. */
  intro?: string;
  einleitungMitRessource?: string;
  felder: readonly Field[];
  /** All fields optional, but one must be filled in; the error appears at the named field. */
  atLeastOne?: { feld: string; text: string };
  danke: string;
  subject: (w: Values) => string;
}

export type Values = Record<string, string>;

function shorten(text: string, max = 60): string {
  const one = text.replace(/\s+/g, ' ').trim();
  return one.length > max ? `${one.slice(0, max - 1).trimEnd()}…` : one;
}

export const CONCERN = {
  // Form only in the Sprechhilfe (Marc, 05.12.2026): tapping is enough, text is optional.
  sprechhilfe: {
    titel: 'Rückmeldung zur Sprechhilfe',
    felder: [
      {
        name: 'art',
        label: 'Worum geht es?',
        typ: 'radio',
        mail: 'Art',
        optionen: [
          { wert: 'gefaellt', text: 'Gefällt mir' },
          { wert: 'problem', text: 'Etwas klappt nicht' },
          { wert: 'idee', text: 'Ich habe eine Idee' },
        ],
      },
      {
        name: 'problem',
        label: 'Was klappt nicht?',
        typ: 'radio',
        mail: 'Problem',
        onlyIf: { feld: 'art', wert: 'problem' },
        optionen: [
          { wert: 'kein-ton', text: 'Kein Ton' },
          { wert: 'bilder', text: 'Bilder schwer verständlich' },
          { wert: 'satz-fehlt', text: 'Satz fehlt' },
          { wert: 'bedienung', text: 'Bedienung zu schwierig' },
          { wert: 'anderes', text: 'Etwas anderes' },
        ],
      },
      { name: 'nachricht', label: 'Ihre Nachricht (freiwillig)', typ: 'textarea', lines: 4 },
    ],
    atLeastOne: { feld: 'nachricht', text: 'Bitte tippen Sie eine Antwort an oder schreiben Sie etwas.' },
    danke: 'Danke für Ihre Rückmeldung.',
    subject: (w) => `[Tap for Words] ${shorten(w.nachricht || ({ gefaellt: 'Gefällt mir', problem: 'Etwas klappt nicht', idee: 'Ich habe eine Idee' } as Record<string, string>)[w.art] || 'Rückmeldung')}`,
  },
  allgemein: {
    titel: 'Nachricht schreiben',
    felder: [{ name: 'nachricht', label: 'Ihre Nachricht', typ: 'textarea', fehlt: 'Bitte schreiben Sie Ihre Nachricht.', lines: 7 }],
    danke: 'Vielen Dank! Wir lesen jede Nachricht.',
    subject: (w) => `[Kontakt] ${shorten(w.nachricht)}`,
  },
} satisfies Record<string, Concern>;

export type Occasion = keyof typeof CONCERN;

export const CONTACT_ENDPOINT = '/api/kontakt';

/** Public key of the Turnstile widget; empty = bot check in the browser off. */
export const TURNSTILE_SITEKEY: string = '0x4AAAAAAGrBlv5t0vMUZxDq';
export const TURNSTILE_ACTION = 'kontakt';
export const TURNSTILE_FIELD = 'cf-turnstile-response';

export const MAX_MESSAGE = 2000;
export const MAX_SHORT = 300;
/** Hidden field that only scripts fill in. */
export const TRAP = 'webseite';
/** Passed along via the link, never typed by the visitor. */
export const CONTEXT = ['ressource', 'seite', 'eintrag'] as const;

export const NAME_FIELD: Field = { name: 'name', label: 'Ihr Name (freiwillig)', typ: 'text', autocomplete: 'name' };

export const EMAIL_FIELD: Field = { name: 'email', label: 'Ihre E-Mail-Adresse, falls Sie eine Antwort möchten', typ: 'email', autocomplete: 'email' };

export function allFields(occasion: Occasion): Field[] {
  const concern: Concern = CONCERN[occasion];
  return [...concern.felder, NAME_FIELD, EMAIL_FIELD];
}

export interface ContactError {
  feld: string;
  text: string;
}

const EMAIL = /^[^\s@<>(),;:"\\]+@[^\s@<>(),;:"\\]+\.[^\s@<>(),;:"\\]{2,}$/;

/** One line without control characters: anything short can end up in a mail header. */
function singleLine(value: unknown): string {
  return typeof value === 'string' ? value.replace(/\p{Cc}+/gu, ' ').trim().slice(0, MAX_SHORT) : '';
}

function multiLine(value: unknown): string {
  return typeof value === 'string' ? value.replace(/\r\n?/g, '\n').trim() : '';
}

export function checkContact(occasion: Occasion, read: (field: string) => unknown): { values: Values; fehler: ContactError[] } {
  const values: Values = {};
  const error: ContactError[] = [];
  for (const field of allFields(occasion)) {
    let value = field.typ === 'textarea' ? multiLine(read(field.name)) : singleLine(read(field.name));
    if (field.typ === 'checkbox') value = value ? 'ja' : '';
    if (field.onlyIf && singleLine(read(field.onlyIf.feld)) !== field.onlyIf.wert) value = '';
    values[field.name] = field.optionen && !field.optionen.some((o) => o.wert === value) ? '' : value;
    if (!values[field.name]) {
      if (field.fehlt) error.push({ feld: field.name, text: field.fehlt });
    } else if (field.typ === 'textarea' && value.length > MAX_MESSAGE) {
      error.push({ feld: field.name, text: `Bitte kürzen Sie den Text auf ${MAX_MESSAGE} Zeichen.` });
    } else if (field.typ === 'email' && !EMAIL.test(value)) {
      error.push({ feld: field.name, text: 'Bitte prüfen Sie Ihre E-Mail-Adresse, zum Beispiel name@beispiel.de.' });
    }
  }
  for (const name of CONTEXT) values[name] = singleLine(read(name));
  const required = (CONCERN[occasion] as Concern).atLeastOne;
  if (required && !CONCERN[occasion].felder.some((f) => values[f.name])) {
    error.push({ feld: required.feld, text: required.text });
  }
  return { values, fehler: error };
}

/** Subject prefix for messages that read like a sales pitch; a mail filter can sort them out. */
export const SPAM_MARK = '[Spam?]';

// Sales pitches pass Turnstile because people (or solver services) type them.
// One hit alone is not enough: people with aphasia may write unusual texts, and a
// real message must never be lost, so suspicious mail is only marked, not dropped.
const PITCH_PATTERNS: readonly RegExp[] = [
  /\bSEO\b/,
  /search engine|suchmaschine/i,
  /\brank(ing|ings)?\b/i,
  /backlinks?|guest post/i,
  /web ?design|web ?development|website (re)?design|web ?solutions?/i,
  /digital marketing|marketing (services|agency)|online marketing/i,
  /\b(leads|traffic)\b/i,
  /your (web)?site|ihre web(site|seite)/i,
  /phone number|whatsapp number|a time that works|schedule a (quick )?call|call you/i,
  /first page of google|google (first page|page one)/i,
];

const PITCH_SENDER = /seo|marketing|web|solution|digital|agency|growth|leads/i;
const LINK = /https?:\/\/|www\./gi;

/** True if the message reads like an unsolicited sales offer (at least two signs). */
export function looksLikePitch(values: Values): boolean {
  const text = [values.nachricht, values.name].filter(Boolean).join('\n');
  let hits = PITCH_PATTERNS.filter((pattern) => pattern.test(text)).length;
  const local = (values.email ?? '').split('@')[0] ?? '';
  if (PITCH_SENDER.test(local)) hits += 1;
  if ((text.match(LINK) ?? []).length >= 2) hits += 1;
  return hits >= 2;
}

/** Text of the thank-you message; names the address the reply goes to. */
export function thanksText(occasion: Occasion, email: string): string {
  return `${CONCERN[occasion].danke}${email ? ` Wir antworten Ihnen an ${email}.` : ''}`;
}
