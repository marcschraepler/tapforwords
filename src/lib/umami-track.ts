/**
 * The only interface to the Umami analytics. Everything that leaves the device passes through `filtere()`:
 * only events and values from EREIGNISSE, only known addresses. Rules: docs/product-analytics.md.
 */
import { TILE_PATH, isTile } from './tile-count';
import { LANGUAGES } from './bases';
import { BOARD_IDS } from './board-ids';
import { CHANNELS, takeCampaign } from './campaign';

const SCRIPT = 'https://stats.msvg.eu/script.js';
export const WEBSITE_ID = '7f570603-0aea-41f4-a076-038df0698b0e';
const HOSTS = ['tapforwords.app', 'www.tapforwords.app'];

type Values = readonly (string | boolean)[];

const ERROR_STORAGE = ['quota', 'unknown'] as const;
const YES_NO = [true, false] as const;

export const AREAS = ['kacheln', 'gespraech', 'satzanfang', 'geschrieben', 'orte', 'eigene', 'karte', 'sonst'] as const;

export const EVENTS = {
  'sprechhilfe-gross': { quelle: AREAS, app: YES_NO },
  'sprechhilfe-stimme-fehlt': { grund: ['keine-stimme', 'nicht-unterstuetzt', 'ansage-fehlgeschlagen'] },
  'sprechhilfe-stopp': { quelle: ['gross', 'probe'] },
  'sprechhilfe-karte-angepasst': {},
  'sprechhilfe-drucken': {},
  'sprechhilfe-karte-pdf': {},
  'sprechhilfe-sprache': { ziel: LANGUAGES },
  'sprechhilfe-link-kopieren': {},
  'sprechhilfe-app-start': { weg: ['startbildschirm', 'kurzbefehl'] },
  'sprechhilfe-satz-neu': {},
  'sprechhilfe-foto-neu': {},
  'sprechhilfe-wort-offen': { weg: ['saetze', 'schreiben', 'link'], app: YES_NO },
  'sprechhilfe-wort-suche': { anzahl: ['1', '2', '3plus'], ziel: ['anbieter', 'intern'], app: YES_NO },
  'sprechhilfe-wort-zurueck': { ergebnis: ['gueltig', 'ungueltig'], app: YES_NO },
  'sprechhilfe-wort-genutzt': { art: ['vorgelesen', 'gespeichert'], app: YES_NO },
  'sprechhilfe-wort-fehler': { grund: ['leer', 'offline', 'fenster', 'voll', 'gesperrt'] },
  'sprechhilfe-installiert': {},
  'sprechhilfe-install-knopf': { ergebnis: ['accepted', 'dismissed', 'unbekannt'] },
  'sprechhilfe-stimme': { art: ['sprechhilfe', 'geraet'] },
  'sprechhilfe-rueckmeldung': { art: ['gefaellt', 'problem', 'idee', 'ohne'] },
  'sprechhilfe-kontakt-formular': {},
  // Intended for data-umami-event in markup; currently nothing triggers it.
  'sprechhilfe-navigator': {},
  'sprechhilfe-audio-start': {},
  'sprechhilfe-audio-wiederholt': {},
  'sprechhilfe-speicher-fehler': { grund: ERROR_STORAGE },
  'sprechhilfe-sicherung-fehler': { grund: ['unknown'] },
  'sprechhilfe-wiederherstellung-fehler': { grund: ['format', ...ERROR_STORAGE] },
} as const satisfies Record<string, Record<string, Values>>;

export type AnalyticsEvent = keyof typeof EVENTS;
export type Data<E extends AnalyticsEvent> = { [K in keyof (typeof EVENTS)[E]]: (typeof EVENTS)[E][K] extends Values ? (typeof EVENTS)[E][K][number] : never };
type Argumente<E extends AnalyticsEvent> = keyof (typeof EVENTS)[E] extends never ? [] : [payload: Data<E>];

/** `null` as soon as name, key or value are not explicitly allowed. */
export function checkEvent(name: unknown, payload: unknown): { name: AnalyticsEvent; data?: Record<string, string | boolean> } | null {
  if (typeof name !== 'string' || !Object.hasOwn(EVENTS, name)) return null;
  const schema = EVENTS[name as AnalyticsEvent] as Record<string, Values>;
  if (payload !== undefined && (payload === null || typeof payload !== 'object' || Object.getPrototypeOf(payload) !== Object.prototype)) return null;
  const raw = (payload ?? {}) as Record<string, unknown>;
  const key = Object.keys(schema);
  if (Object.keys(raw).length !== key.length) return null;
  const data: Record<string, string | boolean> = {};
  for (const k of key) {
    const value = raw[k];
    if (!schema[k].includes(value as string)) return null;
    data[k] = value as string | boolean;
  }
  return { name: name as AnalyticsEvent, ...(key.length > 0 && { data }) };
}

/** Coarse function group instead of place or tile type: “Apotheke” or “Antwort” says more about the person than necessary. */
export function areaGroup(area: string | undefined): (typeof AREAS)[number] {
  switch (area) {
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
      return area;
    default:
      return 'sonst';
  }
}

const PLACE_PAGES = ['care', 'doctor', 'home', 'office', 'out-and-about', 'pharmacy'];
const CONVERSATION_PAGES = ['ask', 'conversation', 'how-much', 'topic'];
const BOARD_PAGES = new Set(['boards', 'boards/mine', 'boards/print', ...BOARD_IDS.map((id) => `boards/${id}`)]);
const PAGES = new Set([
  '', 'about', 'aphasia-card', 'background', 'contact', 'legal-notice', 'poster', 'privacy', 'write', 'draw',
  'my-card', 'my-card/edit', 'my-card/print', 'my-card/save', 'help', 'read', 'help/guide-read',
  ...['about', 'add-voices', 'appearance', 'backup', 'board', 'choose-voice', 'contact', 'display', 'feedback', 'find-word', 'family', 'guide', 'guide-arrange', 'guide-card', 'guide-own-tiles', 'guide-topics', 'guide-tiles', 'guide-write', 'guide-draw', 'install', 'language', 'licences', 'my-card', 'my-topics', 'origin', 'story', 'print', 'professionals', 'reset', 'research', 'science', 'scope', 'sound', 'sound-help', 'technology', 'tile-size', 'print-board'].map((s) => `help/${s}`),
]);

/** Only addresses of the app; everything else (typos, pasted text) is `null`. */
export function cleanPath(path: string): string | null {
  const parts = path.split('/').filter(Boolean);
  const language = parts[0] !== 'en' && (LANGUAGES as readonly string[]).includes(parts[0]) ? `${parts.shift()}/` : '';
  let page = parts.join('/');
  if (PLACE_PAGES.includes(page)) page = 'situation';
  else if (CONVERSATION_PAGES.includes(page)) page = 'conversation';
  // The situation stays on the device, like the former place pages.
  else if (BOARD_PAGES.has(page)) page = 'boards';
  else if (!PAGES.has(page)) return null;
  return `/${language}${page ? `${page}/` : ''}`;
}

const PARAMETER: Record<string, readonly string[]> = {
  von: ['startbildschirm', 'kurzbefehl', 'kurzlink', 'desktop', 'druck', 'aufsteller', 'install'],
  utm_source: ['qr', 'chatgpt.com', 'partner'],
  utm_medium: ['praesentation', ...Object.values(CHANNELS)],
  utm_campaign: ['tapforwords', 'distribution'],
};

function cleanAddress(address: unknown, base: string): string {
  if (typeof address !== 'string' || !address) return '';
  const u = new URL(address, base);
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return '';
  // For foreign pages the domain is enough as referrer.
  if (u.origin !== new URL(base).origin) return `${u.protocol}//${u.host}/`;
  const path = cleanPath(u.pathname);
  if (path === null) return '';
  const q = new URLSearchParams();
  for (const [k, v] of u.searchParams) if (PARAMETER[k]?.includes(v)) q.set(k, v);
  return q.size ? `${path}?${q}` : path;
}

const fits = (value: unknown, pattern: RegExp): string | undefined => (typeof value === 'string' && pattern.test(value) ? value : undefined);

/** Rebuilds the payload instead of cleaning it: this way unknown fields never come along. */
export function filtere(kind: string, payload: unknown, base: string): Record<string, unknown> | null {
  try {
    if (kind !== 'event' || !payload || typeof payload !== 'object') return null;
    const p = payload as Record<string, unknown>;
    if (p.website !== WEBSITE_ID || !HOSTS.includes(p.hostname as string)) return null;
    const url = cleanAddress(p.url, base);
    if (!url.startsWith('/')) return null;
    let event: ReturnType<typeof checkEvent> = null;
    if (p.name !== undefined || p.data !== undefined) {
      event = checkEvent(p.name, p.data);
      if (!event) return null;
    }
    return {
      website: WEBSITE_ID,
      hostname: p.hostname,
      screen: fits(p.screen, /^\d{1,5}x\d{1,5}$/),
      language: fits(p.language, /^[a-z]{2,3}(-[A-Za-z0-9]{2,8}){0,3}$/),
      // Page titles may contain the user's own content in future; the address is enough.
      title: '',
      url,
      referrer: cleanAddress(p.referrer, base),
      ...event,
    };
  } catch {
    return null;
  }
}

type Umami = { track: (event: string, data?: Record<string, unknown>) => unknown };
type AppWindow = typeof globalThis & { umami?: Umami; tfwBeforeSend?: (kind: string, payload: unknown) => unknown; tfwPartner?: { id: string | null; asked?: string } };

const reported = new Set<string>();
/** Events from the first moments, before the tracker has loaded. */
let waiting: [string, Record<string, unknown> | undefined][] = [];

function send(name: string, data: Record<string, unknown> | undefined): void {
  const u = (globalThis as AppWindow).umami;
  if (!u) {
    waiting.push([name, data]);
    return;
  }
  void Promise.resolve(u.track(name, data)).catch(() => {});
}

/**
 * Every event (with the same values) at most once per loaded app: this way no log arises
 * of when and how often someone said something.
 */
export function trackUmami<E extends AnalyticsEvent>(name: E, ...[payload]: Argumente<E>): void {
  try {
    const e = checkEvent(name, payload);
    if (!e) return;
    const key = JSON.stringify(e);
    if (reported.has(key)) return;
    reported.add(key);
    send(e.name, e.data);
  } catch {
    /* Analytics may fail, Sprechhilfe must not */
  }
}

const objected = (): boolean => {
  const n = globalThis.navigator as (Navigator & { globalPrivacyControl?: boolean }) | undefined;
  return n?.globalPrivacyControl === true || n?.doNotTrack === '1';
};

const counted = new Set<string>();

/** At most once per tile and loaded app, without cookies and without the page address. */
export function countTile(id: string | undefined): void {
  try {
    if (!isTile(id) || counted.has(id) || !HOSTS.includes(location.hostname) || objected()) return;
    counted.add(id);
    void fetch(TILE_PATH, { method: 'POST', body: id, keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer' }).catch(() => {});
  } catch {
    /* Analytics may fail, Sprechhilfe must not */
  }
}

/**
 * Loads the tracker only once the filter is in place: Umami sends unfiltered if the function from
 * `data-before-send` is missing.
 */
export function startAnalytics(): void {
  const w = globalThis as AppWindow;
  if (w.tfwBeforeSend) return;
  // Out of the address at once, also where nothing is counted: nobody passes it on, and no other service sees it.
  const partner = takeCampaign(location.href);
  if (partner) history.replaceState(history.state, '', partner.address);
  if (objected()) return;
  let lastPage = '';
  w.tfwBeforeSend = (kind, payload) => {
    const p = filtere(kind, payload, location.origin);
    // The website a partner link stands on would name the partner, also after a reload.
    if (p && (partner || w.tfwPartner?.id || w.tfwPartner?.asked) && !String(p.referrer).startsWith('/')) p.referrer = '';
    if (!p || p.name !== undefined) return p;
    // `#` changes within a page are not a new page view.
    const page = new URL(String((payload as { url: string }).url), location.origin).pathname;
    if (page === lastPage) return null;
    if (!lastPage && partner?.campaign) p.url += `${String(p.url).includes('?') ? '&' : '?'}${partner.campaign}`;
    lastPage = page;
    return p;
  };
  const script = document.createElement('script');
  script.src = SCRIPT;
  script.dataset.websiteId = WEBSITE_ID;
  script.dataset.beforeSend = 'tfwBeforeSend';
  // Second safety net in case the filter function is missing.
  script.dataset.excludeHash = 'true';
  script.dataset.doNotTrack = 'true';
  script.onload = () => {
    const open = waiting;
    waiting = [];
    open.forEach(([name, data]) => send(name, data));
  };
  script.onerror = () => {
    waiting = [];
  };
  document.head.append(script);
}
