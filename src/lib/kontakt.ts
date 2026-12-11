/**
 * Kontakt- und Rueckmeldeformular von Tap for Words. Formular, Pruefung (Browser und
 * functions/api/kontakt.ts) und Mail lesen dieselbe Konfiguration.
 */

export type FeldTyp = 'text' | 'textarea' | 'radio' | 'email' | 'checkbox';

export interface Feld {
  name: string;
  label: string;
  typ: FeldTyp;
  /** Text der Fehlermeldung, wenn das Feld leer bleibt. Ohne: freiwillig. */
  fehlt?: string;
  hilfe?: string;
  optionen?: readonly { wert: string; text: string; kurz?: string }[];
  autocomplete?: string;
  zeilen?: number;
  /** Kurzer Titel in der Mail statt des Labels. */
  mail?: string;
  /** Checkbox: Text in der Mail, wenn sie nicht angekreuzt ist. Ohne: Zeile entfaellt. */
  nein?: string;
  /** Nur sichtbar und gesendet, wenn diese Auswahl getroffen ist (NHS „conditional reveal“). */
  nurWenn?: { feld: string; wert: string };
}

export interface Anliegen {
  /** Seitenueberschrift. */
  titel: string;
  /** Satz unter der Ueberschrift; nennt ein Link die Ressource, ersetzt `einleitungMitRessource` ihn. */
  einleitung?: string;
  einleitungMitRessource?: string;
  felder: readonly Feld[];
  /** Alle Felder freiwillig, aber eines muss gefuellt sein; der Fehler steht am genannten Feld. */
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
  // Formular nur in der Sprechhilfe (Marc, 05.12.2026): Antippen genügt, Text ist freiwillig.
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

/** Öffentlicher Schlüssel des Turnstile-Widgets; leer = Bot-Prüfung im Browser aus. */
export const TURNSTILE_SITEKEY: string = '0x4AAAAAAGrBlv5t0vMUZxDq';
export const TURNSTILE_AKTION = 'kontakt';
export const TURNSTILE_FELD = 'cf-turnstile-response';

export const MAX_NACHRICHT = 2000;
export const MAX_KURZ = 300;
/** Verstecktes Feld, das nur Skripte ausfuellen. */
export const FALLE = 'webseite';
/** Ueber den Link mitgegeben, nie vom Besucher getippt. */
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

/** Eine Zeile ohne Steuerzeichen: Alles Kurze kann in einem Mailkopf landen. */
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

/** Text der Danke-Meldung; nennt die Adresse, an die geantwortet wird. */
export function dankeText(anlass: Anlass, email: string): string {
  return `${ANLIEGEN[anlass].danke}${email ? ` Wir antworten Ihnen an ${email}.` : ''}`;
}
