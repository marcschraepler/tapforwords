/**
 * Contact and feedback form of Tap for Words. Form, validation (browser and
 * functions/api/kontakt.ts) and e-mail read the same configuration.
 */

export type FeldTyp = 'text' | 'textarea' | 'radio' | 'email' | 'checkbox';

export interface Feld {
  name: string;
  label: string;
  typ: FeldTyp;
  /** Text of the error message if the field is left empty. Without it: optional. */
  fehlt?: string;
  hilfe?: string;
  optionen?: readonly { wert: string; text: string; kurz?: string }[];
  autocomplete?: string;
  zeilen?: number;
  /** Short title in the e-mail instead of the label. */
  mail?: string;
  /** Checkbox: text in the e-mail if it is not ticked. Without it: the line is omitted. */
  nein?: string;
  /** Only visible and sent if this option is selected (NHS “conditional reveal”). */
  nurWenn?: { feld: string; wert: string };
}

export interface Anliegen {
  /** Page heading. */
  titel: string;
  /** Sentence below the heading; if a link names the resource, `einleitungMitRessource` replaces it. */
  einleitung?: string;
  einleitungMitRessource?: string;
  felder: readonly Feld[];
  /** All fields optional, but one must be filled in; the error appears at the named field. */
  mindestensEins?: { feld: string; text: string };
  danke: string;
  betreff: (w: Werte) => string;
}

export type Werte = Record<string, string>;

function kuerze(text: string, max = 60): string {
  const eine = text.replace(/\s+/g, ' ').trim();
  return eine.length > max ? `${eine.slice(0, max - 1).trimEnd()}…` : eine;
}

export const ANLIEGEN = {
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
        nurWenn: { feld: 'art', wert: 'problem' },
        optionen: [
          { wert: 'kein-ton', text: 'Kein Ton' },
          { wert: 'bilder', text: 'Bilder schwer verständlich' },
          { wert: 'satz-fehlt', text: 'Satz fehlt' },
          { wert: 'bedienung', text: 'Bedienung zu schwierig' },
          { wert: 'anderes', text: 'Etwas anderes' },
        ],
      },
      { name: 'nachricht', label: 'Ihre Nachricht (freiwillig)', typ: 'textarea', zeilen: 4 },
    ],
    mindestensEins: { feld: 'nachricht', text: 'Bitte tippen Sie eine Antwort an oder schreiben Sie etwas.' },
    danke: 'Danke für Ihre Rückmeldung.',
    betreff: (w) => `[Tap for Words] ${kuerze(w.nachricht || ({ gefaellt: 'Gefällt mir', problem: 'Etwas klappt nicht', idee: 'Ich habe eine Idee' } as Record<string, string>)[w.art] || 'Rückmeldung')}`,
  },
  allgemein: {
    titel: 'Nachricht schreiben',
    felder: [{ name: 'nachricht', label: 'Ihre Nachricht', typ: 'textarea', fehlt: 'Bitte schreiben Sie Ihre Nachricht.', zeilen: 7 }],
    danke: 'Vielen Dank! Wir lesen jede Nachricht.',
    betreff: (w) => `[Kontakt] ${kuerze(w.nachricht)}`,
  },
} satisfies Record<string, Anliegen>;

export type Anlass = keyof typeof ANLIEGEN;

export const KONTAKT_ENDPUNKT = '/api/kontakt';

/** Public key of the Turnstile widget; empty = bot check in the browser off. */
export const TURNSTILE_SITEKEY: string = '0x4AAAAAAGrBlv5t0vMUZxDq';
export const TURNSTILE_AKTION = 'kontakt';
export const TURNSTILE_FELD = 'cf-turnstile-response';

export const MAX_NACHRICHT = 2000;
export const MAX_KURZ = 300;
/** Hidden field that only scripts fill in. */
export const FALLE = 'webseite';
/** Passed along via the link, never typed by the visitor. */
export const KONTEXT = ['ressource', 'seite', 'eintrag'] as const;

export const NAME_FELD: Feld = { name: 'name', label: 'Ihr Name (freiwillig)', typ: 'text', autocomplete: 'name' };

export const EMAIL_FELD: Feld = { name: 'email', label: 'Ihre E-Mail-Adresse, falls Sie eine Antwort möchten', typ: 'email', autocomplete: 'email' };

export function alleFelder(anlass: Anlass): Feld[] {
  const anliegen: Anliegen = ANLIEGEN[anlass];
  return [...anliegen.felder, NAME_FELD, EMAIL_FELD];
}

export interface KontaktFehler {
  feld: string;
  text: string;
}

const EMAIL = /^[^\s@<>(),;:"\\]+@[^\s@<>(),;:"\\]+\.[^\s@<>(),;:"\\]{2,}$/;

/** One line without control characters: anything short can end up in a mail header. */
function einzeilig(wert: unknown): string {
  return typeof wert === 'string' ? wert.replace(/\p{Cc}+/gu, ' ').trim().slice(0, MAX_KURZ) : '';
}

function mehrzeilig(wert: unknown): string {
  return typeof wert === 'string' ? wert.replace(/\r\n?/g, '\n').trim() : '';
}

export function pruefeKontakt(anlass: Anlass, lies: (feld: string) => unknown): { werte: Werte; fehler: KontaktFehler[] } {
  const werte: Werte = {};
  const fehler: KontaktFehler[] = [];
  for (const feld of alleFelder(anlass)) {
    let wert = feld.typ === 'textarea' ? mehrzeilig(lies(feld.name)) : einzeilig(lies(feld.name));
    if (feld.typ === 'checkbox') wert = wert ? 'ja' : '';
    if (feld.nurWenn && einzeilig(lies(feld.nurWenn.feld)) !== feld.nurWenn.wert) wert = '';
    werte[feld.name] = feld.optionen && !feld.optionen.some((o) => o.wert === wert) ? '' : wert;
    if (!werte[feld.name]) {
      if (feld.fehlt) fehler.push({ feld: feld.name, text: feld.fehlt });
    } else if (feld.typ === 'textarea' && wert.length > MAX_NACHRICHT) {
      fehler.push({ feld: feld.name, text: `Bitte kürzen Sie den Text auf ${MAX_NACHRICHT} Zeichen.` });
    } else if (feld.typ === 'email' && !EMAIL.test(wert)) {
      fehler.push({ feld: feld.name, text: 'Bitte prüfen Sie Ihre E-Mail-Adresse, zum Beispiel name@beispiel.de.' });
    }
  }
  for (const name of KONTEXT) werte[name] = einzeilig(lies(name));
  const pflicht = (ANLIEGEN[anlass] as Anliegen).mindestensEins;
  if (pflicht && !ANLIEGEN[anlass].felder.some((f) => werte[f.name])) {
    fehler.push({ feld: pflicht.feld, text: pflicht.text });
  }
  return { werte, fehler };
}

/** Subject prefix for messages that read like a sales pitch; a mail filter can sort them out. */
export const WERBUNG_MARKE = '[Spam?]';

// Sales pitches pass Turnstile because people (or solver services) type them.
// One hit alone is not enough: people with aphasia may write unusual texts, and a
// real message must never be lost, so suspicious mail is only marked, not dropped.
const WERBE_MUSTER: readonly RegExp[] = [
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

const WERBE_ABSENDER = /seo|marketing|web|solution|digital|agency|growth|leads/i;
const LINK = /https?:\/\/|www\./gi;

/** True if the message reads like an unsolicited sales offer (at least two signs). */
export function wirktWieWerbung(werte: Werte): boolean {
  const text = [werte.nachricht, werte.name].filter(Boolean).join('\n');
  let treffer = WERBE_MUSTER.filter((muster) => muster.test(text)).length;
  const lokal = (werte.email ?? '').split('@')[0] ?? '';
  if (WERBE_ABSENDER.test(lokal)) treffer += 1;
  if ((text.match(LINK) ?? []).length >= 2) treffer += 1;
  return treffer >= 2;
}

/** Text of the thank-you message; names the address the reply goes to. */
export function dankeText(anlass: Anlass, email: string): string {
  return `${ANLIEGEN[anlass].danke}${email ? ` Wir antworten Ihnen an ${email}.` : ''}`;
}
