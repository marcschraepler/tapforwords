/**
 * Einzige Schnittstelle zur Umami-Statistik. Alles, was das Gerät verlässt, läuft durch `filtere()`:
 * nur Ereignisse und Werte aus EREIGNISSE, nur bekannte Adressen. Regeln: docs/product-analytics.md.
 */
import { KACHEL_PFAD, istKachel } from './kachel-zaehlung';
import { SPRACHEN } from './sprechhilfe-basen';

const SKRIPT = 'https://stats.msvg.eu/script.js';
export const WEBSITE_ID = '7f570603-0aea-41f4-a076-038df0698b0e';
const HOSTS = ['tapforwords.app', 'www.tapforwords.app'];

type Werte = readonly (string | boolean)[];

const FEHLER_SPEICHER = ['quota', 'unknown'] as const;
const JA_NEIN = [true, false] as const;

export const BEREICHE = ['kacheln', 'gespraech', 'satzanfang', 'geschrieben', 'orte', 'eigene', 'karte', 'sonst'] as const;

export const EREIGNISSE = {
  'sprechhilfe-gross': { quelle: BEREICHE, app: JA_NEIN },
  'sprechhilfe-stimme-fehlt': { grund: ['keine-stimme', 'nicht-unterstuetzt', 'ansage-fehlgeschlagen'] },
  'sprechhilfe-stopp': { quelle: ['gross', 'probe'] },
  'sprechhilfe-karte-angepasst': {},
  'sprechhilfe-drucken': {},
  'sprechhilfe-sprache': { ziel: SPRACHEN },
  'sprechhilfe-link-kopieren': {},
  'sprechhilfe-app-start': { weg: ['startbildschirm', 'kurzbefehl'] },
  'sprechhilfe-satz-neu': {},
  'sprechhilfe-foto-neu': {},
  'sprechhilfe-wort-offen': { weg: ['saetze', 'schreiben', 'link'], app: JA_NEIN },
  'sprechhilfe-wort-suche': { anzahl: ['1', '2', '3plus'], ziel: ['anbieter', 'intern'], app: JA_NEIN },
  'sprechhilfe-wort-zurueck': { ergebnis: ['gueltig', 'ungueltig'], app: JA_NEIN },
  'sprechhilfe-wort-genutzt': { art: ['vorgelesen', 'gespeichert'], app: JA_NEIN },
  'sprechhilfe-wort-fehler': { grund: ['leer', 'offline', 'fenster', 'voll', 'gesperrt'] },
  'sprechhilfe-installiert': {},
  'sprechhilfe-install-knopf': { ergebnis: ['accepted', 'dismissed', 'unbekannt'] },
  'sprechhilfe-stimme': { art: ['sprechhilfe', 'geraet'] },
  'sprechhilfe-rueckmeldung': { art: ['gefaellt', 'problem', 'idee', 'ohne'] },
  'sprechhilfe-kontakt-formular': {},
  // Für data-umami-event im Markup vorgesehen; derzeit löst nichts es aus.
  'sprechhilfe-navigator': {},
  'sprechhilfe-audio-start': {},
  'sprechhilfe-audio-wiederholt': {},
  'sprechhilfe-speicher-fehler': { grund: FEHLER_SPEICHER },
  'sprechhilfe-sicherung-fehler': { grund: ['unknown'] },
  'sprechhilfe-wiederherstellung-fehler': { grund: ['format', ...FEHLER_SPEICHER] },
} as const satisfies Record<string, Record<string, Werte>>;

export type Ereignis = keyof typeof EREIGNISSE;
export type Daten<E extends Ereignis> = { [K in keyof (typeof EREIGNISSE)[E]]: (typeof EREIGNISSE)[E][K] extends Werte ? (typeof EREIGNISSE)[E][K][number] : never };
type Argumente<E extends Ereignis> = keyof (typeof EREIGNISSE)[E] extends never ? [] : [daten: Daten<E>];

/** `null`, sobald Name, Schlüssel oder Wert nicht ausdrücklich erlaubt sind. */
export function pruefeEreignis(name: unknown, daten: unknown): { name: Ereignis; data?: Record<string, string | boolean> } | null {
  if (typeof name !== 'string' || !Object.hasOwn(EREIGNISSE, name)) return null;
  const schema = EREIGNISSE[name as Ereignis] as Record<string, Werte>;
  if (daten !== undefined && (daten === null || typeof daten !== 'object' || Object.getPrototypeOf(daten) !== Object.prototype)) return null;
  const roh = (daten ?? {}) as Record<string, unknown>;
  const schluessel = Object.keys(schema);
  if (Object.keys(roh).length !== schluessel.length) return null;
  const data: Record<string, string | boolean> = {};
  for (const k of schluessel) {
    const wert = roh[k];
    if (!schema[k].includes(wert as string)) return null;
    data[k] = wert as string | boolean;
  }
  return { name: name as Ereignis, ...(schluessel.length > 0 && { data }) };
}

/** Grobe Funktionsgruppe statt Ort oder Kachelart: „Apotheke“ oder „Antwort“ sagt mehr über die Person als nötig. */
export function bereichsGruppe(bereich: string | undefined): (typeof BEREICHE)[number] {
  switch (bereich) {
    case 'dringend':
      return 'kacheln';
    case 'antwort':
    case 'gegenueber':
    case 'gespraechshilfe':
    case 'es-geht-um':
    case 'skala':
      return 'gespraech';
    case 'zuhause':
    case 'station':
    case 'arzt':
    case 'amt':
    case 'einkauf':
    case 'unterwegs':
      return 'orte';
    case 'foto':
    case 'eigene':
      return 'eigene';
    case 'satzanfang':
    case 'geschrieben':
    case 'karte':
      return bereich;
    default:
      return 'sonst';
  }
}

const ORTSSEITEN = ['care', 'doctor', 'home', 'office', 'out-and-about', 'pharmacy'];
const GESPRAECHSSEITEN = ['ask', 'conversation', 'how-much', 'topic'];
const SEITEN = new Set([
  '', 'about', 'aphasia-card', 'background', 'contact', 'legal-notice', 'poster', 'privacy', 'write', 'draw',
  'my-card', 'my-card/edit', 'my-card/print', 'help',
  ...['about', 'add-voices', 'appearance', 'backup', 'board', 'choose-voice', 'contact', 'display', 'feedback', 'find-word', 'family', 'guide', 'guide-arrange', 'guide-card', 'guide-own-tiles', 'guide-tiles', 'guide-write', 'guide-draw', 'install', 'language', 'licences', 'origin', 'story', 'print', 'professionals', 'reset', 'research', 'science', 'scope', 'sound', 'sound-help', 'technology', 'tile-size', 'print-board'].map((s) => `help/${s}`),
]);

/** Nur Adressen der App; alles andere (Tippfehler, eingefügter Text) ist `null`. */
export function saubererPfad(pfad: string): string | null {
  const teile = pfad.split('/').filter(Boolean);
  const sprache = teile[0] !== 'en' && (SPRACHEN as readonly string[]).includes(teile[0]) ? `${teile.shift()}/` : '';
  let seite = teile.join('/');
  if (ORTSSEITEN.includes(seite)) seite = 'situation';
  else if (GESPRAECHSSEITEN.includes(seite)) seite = 'conversation';
  else if (!SEITEN.has(seite)) return null;
  return `/${sprache}${seite ? `${seite}/` : ''}`;
}

const PARAMETER: Record<string, readonly string[]> = {
  von: ['startbildschirm', 'kurzbefehl', 'kurzlink', 'desktop', 'druck', 'aufsteller', 'install'],
  utm_source: ['qr', 'chatgpt.com'],
  utm_medium: ['praesentation'],
  utm_campaign: ['tapforwords'],
};

function saubereAdresse(adresse: unknown, basis: string): string {
  if (typeof adresse !== 'string' || !adresse) return '';
  const u = new URL(adresse, basis);
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return '';
  // Von fremden Seiten genügt für die Herkunft die Domain.
  if (u.origin !== new URL(basis).origin) return `${u.protocol}//${u.host}/`;
  const pfad = saubererPfad(u.pathname);
  if (pfad === null) return '';
  const q = new URLSearchParams();
  for (const [k, v] of u.searchParams) if (PARAMETER[k]?.includes(v)) q.set(k, v);
  return q.size ? `${pfad}?${q}` : pfad;
}

const passt = (wert: unknown, muster: RegExp): string | undefined => (typeof wert === 'string' && muster.test(wert) ? wert : undefined);

/** Baut den Payload neu auf, statt ihn zu säubern: Unbekannte Felder kommen so nie mit. */
export function filtere(art: string, payload: unknown, basis: string): Record<string, unknown> | null {
  try {
    if (art !== 'event' || !payload || typeof payload !== 'object') return null;
    const p = payload as Record<string, unknown>;
    if (p.website !== WEBSITE_ID || !HOSTS.includes(p.hostname as string)) return null;
    const url = saubereAdresse(p.url, basis);
    if (!url.startsWith('/')) return null;
    let ereignis: ReturnType<typeof pruefeEreignis> = null;
    if (p.name !== undefined || p.data !== undefined) {
      ereignis = pruefeEreignis(p.name, p.data);
      if (!ereignis) return null;
    }
    return {
      website: WEBSITE_ID,
      hostname: p.hostname,
      screen: passt(p.screen, /^\d{1,5}x\d{1,5}$/),
      language: passt(p.language, /^[a-z]{2,3}(-[A-Za-z0-9]{2,8}){0,3}$/),
      // Seitentitel können künftig Eigenes enthalten; die Adresse genügt.
      title: '',
      url,
      referrer: saubereAdresse(p.referrer, basis),
      ...ereignis,
    };
  } catch {
    return null;
  }
}

type Umami = { track: (event: string, data?: Record<string, unknown>) => unknown };
type Fenster = typeof globalThis & { umami?: Umami; tfwBeforeSend?: (art: string, payload: unknown) => unknown };

const gemeldet = new Set<string>();
/** Ereignisse aus den ersten Augenblicken, bevor der Tracker geladen ist. */
let wartend: [string, Record<string, unknown> | undefined][] = [];

function sende(name: string, data: Record<string, unknown> | undefined): void {
  const u = (globalThis as Fenster).umami;
  if (!u) {
    wartend.push([name, data]);
    return;
  }
  void Promise.resolve(u.track(name, data)).catch(() => {});
}

/**
 * Jedes Ereignis (mit gleichen Werten) höchstens einmal je geladener App: So entsteht kein Protokoll
 * darüber, wann und wie oft jemand etwas gesagt hat.
 */
export function trackUmami<E extends Ereignis>(name: E, ...[daten]: Argumente<E>): void {
  try {
    const e = pruefeEreignis(name, daten);
    if (!e) return;
    const schluessel = JSON.stringify(e);
    if (gemeldet.has(schluessel)) return;
    gemeldet.add(schluessel);
    sende(e.name, e.data);
  } catch {
    /* Statistik darf ausfallen, die Sprechhilfe nicht */
  }
}

const widersprochen = (): boolean => {
  const n = globalThis.navigator as (Navigator & { globalPrivacyControl?: boolean }) | undefined;
  return n?.globalPrivacyControl === true || n?.doNotTrack === '1';
};

const gezaehlt = new Set<string>();

/** Höchstens einmal je Kachel und geladener App, ohne Cookies und ohne Adresse der Seite. */
export function zaehleKachel(id: string | undefined): void {
  try {
    if (!istKachel(id) || gezaehlt.has(id) || !HOSTS.includes(location.hostname) || widersprochen()) return;
    gezaehlt.add(id);
    void fetch(KACHEL_PFAD, { method: 'POST', body: id, keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer' }).catch(() => {});
  } catch {
    /* Statistik darf ausfallen, die Sprechhilfe nicht */
  }
}

/**
 * Lädt den Tracker erst, nachdem der Filter steht: Umami sendet ungefiltert, wenn die Funktion aus
 * `data-before-send` fehlt.
 */
export function starteAnalytics(): void {
  const w = globalThis as Fenster;
  if (w.tfwBeforeSend || widersprochen()) return;
  let letzteSeite = '';
  w.tfwBeforeSend = (art, payload) => {
    const p = filtere(art, payload, location.origin);
    if (!p || p.name !== undefined) return p;
    // `#`-Wechsel innerhalb einer Seite sind kein neuer Seitenaufruf.
    const seite = new URL(String((payload as { url: string }).url), location.origin).pathname;
    if (seite === letzteSeite) return null;
    letzteSeite = seite;
    return p;
  };
  const skript = document.createElement('script');
  skript.src = SKRIPT;
  skript.dataset.websiteId = WEBSITE_ID;
  skript.dataset.beforeSend = 'tfwBeforeSend';
  // Zweites Netz, falls die Filterfunktion fehlt.
  skript.dataset.excludeHash = 'true';
  skript.dataset.doNotTrack = 'true';
  skript.onload = () => {
    const offen = wartend;
    wartend = [];
    offen.forEach(([name, data]) => sende(name, data));
  };
  skript.onerror = () => {
    wartend = [];
  };
  document.head.append(skript);
}
