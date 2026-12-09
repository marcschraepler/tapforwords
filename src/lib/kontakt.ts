/**
 * Ein Weg fuer alles, was an Marc geht: /kontakt/ ist das allgemeine Formular.
 * Wer aus einem Zusammenhang kommt (Eintrag, Glossar, Suche, Navigator), landet
 * auf /kontakt/<anlass>/ mit genau den Feldern, die zur Bearbeitung noetig sind. Formular, Pruefung (Browser und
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
  /** Nur bei Eintraegen dieser Art vorbelegt und sichtbar. */
  nurBei?: EintragTyp;
}

export type EintragTyp = 'gruppe' | 'stelle';

/** Heutige Angaben eines Eintrags; Felder heissen wie die Formularfelder. */
export interface EintragDaten {
  typ: EintragTyp;
  id: string;
  name: string;
  adresse: string;
  zeiten: string;
  telefon: string;
  kontaktEmail: string;
  website: string;
}

export const EINTRAG_FELDER = ['adresse', 'zeiten', 'telefon', 'kontaktEmail', 'website'] as const;

/** Schluessel im Link: `gruppe:<id>` oder `stelle:<id>`. */
export function eintragPfad(schluessel: string): string | null {
  const treffer = /^(gruppe|stelle):([\w-]{1,120})$/.exec(schluessel);
  return treffer ? `/kontakt/eintrag/${treffer[1]}/${treffer[2]}.json` : null;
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

const NACHRICHT_HILFE_ALLGEMEIN = 'Zum Beispiel ein Thema, zu dem Sie keinen Ratgeber finden, oder eine Frage zum Projekt.';

function kuerze(text: string, max = 60): string {
  const eine = text.replace(/\s+/g, ' ').trim();
  return eine.length > max ? `${eine.slice(0, max - 1).trimEnd()}…` : eine;
}

/** Pfad statt voller Adresse: kurz genug fuer einen Betreff. */
function seitenPfad(seite: string): string {
  try {
    return new URL(seite, 'https://schlaganfall-navigator.de').pathname;
  } catch {
    return seite;
  }
}

export const ANLIEGEN = {
  // Keine Auswahl „Was stimmt nicht?“ (Marc, 04.12.2026): Fehler an Eintraegen laufen ueber
  // „Änderung oder Fehler melden“; hier bliebe sie ein Pflichtschritt, der nur den Betreff sortiert.
  'angabe-falsch': {
    titel: 'Fehler melden',
    einleitungMitRessource: 'Sie melden einen Fehler zu „{ressource}“.',
    felder: [
      {
        name: 'nachricht',
        label: 'Was stimmt nicht, und wo?',
        typ: 'textarea',
        hilfe: 'Wenn Sie wissen, was richtig ist, schreiben Sie es gern dazu.',
        fehlt: 'Bitte beschreiben Sie kurz, was nicht stimmt.',
        zeilen: 5,
      },
    ],
    danke: 'Danke für Ihren Hinweis. Wir prüfen ihn und korrigieren die Angabe, wenn sie nicht stimmt.',
    betreff: (w) => `[Fehler] ${kuerze(w.ressource || w.seitentitel || (w.seite ? seitenPfad(w.seite) : '') || 'ohne Seitenangabe')}`,
  },
  'eintrag-aendern': {
    titel: 'Änderung oder Fehler melden',
    einleitung: 'Nennen Sie bitte im Text, welcher Eintrag gemeint ist.',
    einleitungMitRessource: 'Sie melden eine Änderung zu „{ressource}“. Überschreiben Sie nur, was sich geändert hat oder nicht stimmt.',
    felder: [
      { name: 'adresse', label: 'Adresse oder Treffpunkt', typ: 'text', mail: 'Adresse', autocomplete: 'off' },
      { name: 'zeiten', label: 'Treffzeiten', typ: 'text', mail: 'Treffzeiten', autocomplete: 'off', nurBei: 'gruppe' },
      { name: 'telefon', label: 'Telefon', typ: 'text', mail: 'Telefon', autocomplete: 'off' },
      { name: 'kontaktEmail', label: 'E-Mail-Adresse der Gruppe oder Stelle', typ: 'email', mail: 'E-Mail', autocomplete: 'off' },
      { name: 'website', label: 'Website', typ: 'text', mail: 'Website', autocomplete: 'off' },
      { name: 'giltAb', label: 'Ab wann gilt die Änderung? (freiwillig)', typ: 'text', hilfe: 'Zum Beispiel Januar 2027.', mail: 'Gilt ab', autocomplete: 'off' },
      { name: 'beendet', label: 'Die Gruppe oder Stelle gibt es nicht mehr', typ: 'checkbox', mail: 'Gibt es nicht mehr' },
      { name: 'nachricht', label: 'Möchten Sie noch etwas ergänzen? (freiwillig)', typ: 'textarea', zeilen: 3 },
      { name: 'veroeffentlichen', label: 'Die Kontaktdaten dürfen im Navigator veröffentlicht werden.', typ: 'checkbox', mail: 'Veröffentlichen', nein: 'nicht erlaubt' },
    ],
    mindestensEins: { feld: 'nachricht', text: 'Bitte tragen Sie ein, was sich geändert hat oder nicht stimmt.' },
    danke: 'Danke für Ihre Angaben. Wir prüfen sie und ändern den Eintrag.',
    betreff: (w) => `[Änderung] ${kuerze(w.ressource || 'Eintrag', 50)}${w.geaendert ? `: ${kuerze(w.geaendert, 60)}` : ''}`,
  },
  'anlaufstelle-fehlt': {
    titel: 'Anlaufstelle oder Gruppe vorschlagen',
    einleitung: 'Welche Stelle oder Selbsthilfegruppe fehlt? Name und Ort genügen, alles andere ist freiwillig.',
    felder: [
      { name: 'stelle', label: 'Name der Stelle oder Gruppe', typ: 'text', fehlt: 'Bitte geben Sie den Namen der Stelle oder Gruppe an.', autocomplete: 'off' },
      { name: 'ort', label: 'Ort', typ: 'text', fehlt: 'Bitte geben Sie den Ort an.', autocomplete: 'off' },
      { name: 'website', label: 'Website (freiwillig)', typ: 'text', autocomplete: 'off' },
      {
        name: 'bezug',
        label: 'Ihr Bezug zur Stelle oder Gruppe (freiwillig)',
        typ: 'radio',
        optionen: [
          { wert: 'arbeitet-dort', text: 'Ich arbeite dort oder leite die Gruppe', kurz: 'von der Stelle selbst' },
          { wert: 'kennt-sie', text: 'Ich kenne sie', kurz: 'kennt sie' },
        ],
      },
      { name: 'adresse', label: 'Adresse oder Treffpunkt', typ: 'text', mail: 'Adresse', autocomplete: 'off', nurWenn: { feld: 'bezug', wert: 'arbeitet-dort' } },
      { name: 'zeiten', label: 'Treff- oder Öffnungszeiten', typ: 'text', mail: 'Zeiten', autocomplete: 'off', nurWenn: { feld: 'bezug', wert: 'arbeitet-dort' } },
      { name: 'telefon', label: 'Telefon', typ: 'text', mail: 'Telefon', autocomplete: 'off', nurWenn: { feld: 'bezug', wert: 'arbeitet-dort' } },
      { name: 'kontaktEmail', label: 'E-Mail-Adresse der Stelle oder Gruppe', typ: 'email', mail: 'E-Mail der Stelle', autocomplete: 'off', nurWenn: { feld: 'bezug', wert: 'arbeitet-dort' } },
      { name: 'veroeffentlichen', label: 'Die Kontaktdaten dürfen im Navigator veröffentlicht werden.', typ: 'checkbox', mail: 'Veröffentlichen', nein: 'nicht erlaubt', nurWenn: { feld: 'bezug', wert: 'arbeitet-dort' } },
      { name: 'nachricht', label: 'Was wird dort angeboten? (freiwillig)', typ: 'textarea', hilfe: 'Ein Satz genügt.', zeilen: 3 },
    ],
    danke: 'Danke für Ihren Vorschlag. Wir prüfen ihn nach unseren Kriterien und nehmen die Stelle oder Gruppe auf, wenn sie passt.',
    betreff: (w) => `[Vorschlag] ${kuerze(w.stelle, 50)}, ${kuerze(w.ort, 30)}${w.bezug === 'arbeitet-dort' ? ' (von der Stelle selbst)' : ''}`,
  },
  'begriff-fehlt': {
    titel: 'Begriff vorschlagen',
    felder: [
      { name: 'begriff', label: 'Welcher Begriff fehlt?', typ: 'text', fehlt: 'Bitte geben Sie den Begriff an.', autocomplete: 'off' },
      { name: 'nachricht', label: 'Wo ist er Ihnen begegnet? (freiwillig)', typ: 'textarea', hilfe: 'Zum Beispiel in einem Bescheid oder im Arztbrief.', zeilen: 3 },
    ],
    danke: 'Danke für Ihren Vorschlag. Wir nehmen den Begriff in die Liste für das Glossar auf.',
    betreff: (w) => `[Begriff] ${kuerze(w.begriff)}`,
  },
  'frage-fehlt': {
    titel: 'Frage vorschlagen',
    einleitung: 'Medizinische Fragen und Anträge können wir nicht beantworten. Im Notfall rufen Sie 112 an, in Österreich und der Schweiz 144.',
    felder: [{ name: 'nachricht', label: 'Welche Frage haben Sie?', typ: 'textarea', fehlt: 'Bitte schreiben Sie Ihre Frage.', zeilen: 4 }],
    danke: 'Danke für Ihre Frage. Wir prüfen, ob wir sie in einem Ratgeber beantworten können.',
    betreff: (w) => `[Frage] ${kuerze(w.nachricht)}`,
  },
  'seite-unklar': {
    titel: 'Rückmeldung zu einer Seite',
    einleitung: 'Medizinische Fragen und Anträge können wir nicht beantworten. Im Notfall rufen Sie 112 an, in Österreich und der Schweiz 144.',
    felder: [
      {
        name: 'nachricht',
        label: 'Was war unklar, oder was hat Ihnen gefehlt?',
        typ: 'textarea',
        fehlt: 'Bitte schreiben Sie, was unklar war oder gefehlt hat.',
        zeilen: 5,
      },
    ],
    danke: 'Danke für Ihre Rückmeldung. Wir lesen jede Nachricht und verbessern die Seite.',
    betreff: (w) => `[Rückmeldung] ${w.seite ? kuerze(seitenPfad(w.seite)) : kuerze(w.nachricht)}`,
  },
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
    betreff: (w) => `[Sprechhilfe] ${kuerze(w.nachricht || ({ gefaellt: 'Gefällt mir', problem: 'Etwas klappt nicht', idee: 'Ich habe eine Idee' } as Record<string, string>)[w.art] || 'Rückmeldung')}`,
  },
  allgemein: {
    titel: 'Nachricht schreiben',
    felder: [{ name: 'nachricht', label: 'Ihre Nachricht', typ: 'textarea', hilfe: NACHRICHT_HILFE_ALLGEMEIN, fehlt: 'Bitte schreiben Sie Ihre Nachricht.', zeilen: 7 }],
    danke: 'Vielen Dank! Wir lesen jede Nachricht.',
    betreff: (w) => `[Kontakt] ${kuerze(w.nachricht)}`,
  },
} satisfies Record<string, Anliegen>;

export type Anlass = keyof typeof ANLIEGEN;

/** Seitenueberschrift je Anlass. */
export const ANLAESSE = Object.fromEntries(
  Object.entries(ANLIEGEN).map(([k, v]) => [k, v.titel]),
) as Record<Anlass, string>;

export const KONTAKT_PFAD = '/kontakt/';
export const KONTAKT_ENDPUNKT = 'https://schlaganfall-navigator.de/api/kontakt';

/** Das allgemeine Formular steht auf /kontakt/ selbst, das der Sprechhilfe im Werkzeug. */
export const ANLIEGEN_SEITEN = (Object.keys(ANLIEGEN) as Anlass[]).filter((a) => a !== 'allgemein' && a !== 'sprechhilfe');

export function kontaktHref(anlass?: Anlass, parameter?: Record<string, string>): string {
  const pfad = anlass && anlass !== 'allgemein' ? `${KONTAKT_PFAD}${anlass}/` : KONTAKT_PFAD;
  const query = parameter ? new URLSearchParams(parameter).toString() : '';
  return query ? `${pfad}?${query}` : pfad;
}

export function istAnlass(wert: string | null | undefined): wert is Anlass {
  return !!wert && Object.hasOwn(ANLIEGEN, wert);
}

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
  if (pflicht && !ANLIEGEN[anlass].felder.some((f) => f.name !== 'veroeffentlichen' && werte[f.name])) {
    fehler.push({ feld: pflicht.feld, text: pflicht.text });
  }
  return { werte, fehler };
}

/** Text der Danke-Meldung; nennt die Adresse, an die geantwortet wird. */
export function dankeText(anlass: Anlass, email: string): string {
  return `${ANLIEGEN[anlass].danke}${email ? ` Wir antworten Ihnen an ${email}.` : ''}`;
}
