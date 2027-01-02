/**
 * Which partner this visit belongs to. `startPartner` and `showPartner` also run as text before the first paint (the script in PartnerContext.astro),
 * so they must not use anything from outside themselves. What comes from the network is in client/partner.ts.
 */
import type { PartnerLinks, PublicPartner } from './partners';

/** Not `navigator-sprechhilfe-…`: such a key would make a new device count as a known one (new-device.ts). */
export const PARTNER_KEY = 'tfw-partner';
/** In the start address of an app that was added to the home screen of an iPhone from a partner's link (functions/api/partner-manifest.ts). */
export const INSTALL_PARAMETER = 'partner-install';
/** That address is opened at every start, but counts only once: a notice that was removed must not come back. */
export const INSTALL_KEY = 'tfw-partner-installed';

/** One entry for everything: the profile with its logo, and when the server last confirmed it. */
export interface StoredPartner { profile: PublicPartner; checked: number }

const isLinks = (value: unknown): value is PartnerLinks => {
  if (typeof value !== 'object' || value === null) return false;
  const { website, legalNotice, privacyPolicy, additional = [] } = value as PartnerLinks;
  const secure = (url: unknown) => typeof url === 'string' && url.startsWith('https://');
  return (
    [website, legalNotice, privacyPolicy].every((url) => url === undefined || secure(url)) &&
    Array.isArray(additional) && additional.every((l) => secure(l?.url) && (l.label === undefined || typeof l.label === 'string') && typeof l.labels === 'object' && l.labels !== null && Object.values(l.labels).every((t) => typeof t === 'string'))
  );
};

/** Whether something that came from the network or from storage is a profile that can be shown. */
export function isPublicPartner(value: unknown): value is PublicPartner {
  const p = value as PublicPartner | null;
  return (
    typeof p?.id === 'string' && typeof p.name === 'string' && p.name.length > 0 && p.name.length <= 60 && typeof p.logo === 'string' && p.logo.startsWith('data:image/png;base64,') &&
    typeof p.revision === 'number' && typeof p.publicPrint === 'boolean' && typeof p.introductions === 'object' && p.introductions !== null && Object.values(p.introductions).every((t) => typeof t === 'string') &&
    (p.links === undefined || isLinks(p.links))
  );
}

export interface PartnerState {
  id: string | null;
  profile: PublicPartner | null;
  /** This visit does not follow what is stored: the link is not confirmed or invalid, or the browser does not store. */
  fixed: boolean;
  /** Id from the address that the server has not confirmed yet; until then the app is neutral. */
  asked?: string;
  /** The server could not be reached; asked again on the next page or when the network returns. */
  failed?: boolean;
  /** `asked` comes from the start address of the installed app. */
  install?: boolean;
  /** Draft shown in the administration: nothing is stored, loaded or removed. */
  preview?: boolean;
}
type PartnerWindow = Window & { tfwPartner?: PartnerState; appMovesOn?: boolean };
export interface PartnerKeys { partner: string; installed: string; parameter: string }
export const PARTNER_KEYS: PartnerKeys = { partner: PARTNER_KEY, installed: INSTALL_KEY, parameter: INSTALL_PARAMETER };

/**
 * One valid ?partner= selects, ?partner=none forgets, anything else shows the neutral app for this visit and leaves what is stored
 * alone. A profile that is already on the device shows at once. The parameter leaves the address as soon as it was carried out,
 * so neither reloading nor going back selects it again.
 */
export function startPartner(keys: PartnerKeys): void {
  const w = window as PartnerWindow;
  // The language switch is about to load another page with the same parameters.
  if (w.appMovesOn || w.tfwPartner?.preview) return;
  const url = new URL(location.href);
  let asked = url.searchParams.getAll('partner');
  const start = url.searchParams.get(keys.parameter);
  if (w.tfwPartner && !asked.length && start === null) return;
  const clear = () => {
    try {
      localStorage.removeItem(keys.partner);
    } catch {}
  };
  const clean = () => {
    url.searchParams.delete('partner');
    url.searchParams.delete(keys.parameter);
    history.replaceState(history.state, '', url.pathname + url.search + url.hash);
  };
  let stored: PublicPartner | null = null;
  let installed = false;
  try {
    installed = localStorage.getItem(keys.installed) !== null;
    const text = localStorage.getItem(keys.partner);
    if (text !== null) {
      const { profile } = JSON.parse(text);
      if (typeof profile.id === 'string' && typeof profile.name === 'string' && typeof profile.introductions === 'object') stored = profile;
    }
  } catch {
    clear();
  }
  const state: PartnerState = { id: stored ? stored.id : null, profile: stored, fixed: false };
  if (start !== null && !asked.length) {
    if (installed) clean();
    else {
      asked = [start];
      state.install = true;
    }
  }
  if (asked.length) {
    const id = asked.length === 1 && asked[0]!.length <= 40 && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(asked[0]!) ? asked[0]! : null;
    if (id === 'none') {
      clear();
      state.id = state.profile = null;
      clean();
    } else {
      if (id === null || stored?.id !== id) {
        state.id = state.profile = null;
        state.fixed = true;
      }
      if (id !== null) state.asked = id;
    }
  }
  w.tfwPartner = state;
}

/** Says on the root whether a partner is shown (PartnerContext.astro), and fills the places for the notice. Everything from the profile goes in as text, the logo only as a PNG data address. */
export function showPartner(page: Document): void {
  const state = (window as PartnerWindow).tfwPartner;
  const p = state?.profile ?? null;
  page.documentElement.toggleAttribute('data-partner', p !== null);
  // Without an address it is no link at all: no stop for the keyboard, nothing to tap.
  const leadTo = (link: Element, url: unknown) => {
    const on = typeof url === 'string' && url.startsWith('https://');
    if (on) link.setAttribute('href', url);
    else link.removeAttribute('href');
    return on;
  };
  page.querySelectorAll<HTMLElement>('[data-app-partner]').forEach((el) => {
    const place = el.dataset.appPartner;
    const on = p !== null && (p.publicPrint || (place !== 'sheet' && place !== 'print'));
    // The line beside the phone frame keeps its height while the server is asked, so that nothing moves when it appears.
    const waits = !on && place === 'column' && Boolean(state?.asked) && !state?.failed;
    el.toggleAttribute('hidden', !on && !waits);
    el.style.visibility = waits ? 'hidden' : '';
    if (!on || !p) return;
    el.querySelectorAll('[data-app-partner-name]').forEach((name) => (name.textContent = p.name));
    el.querySelectorAll('[data-app-partner-demo]').forEach((mark) => mark.toggleAttribute('hidden', !p.id.startsWith('demo-')));
    el.querySelectorAll<HTMLElement>('[data-app-partner-introduction]').forEach((text) => {
      const language = text.dataset.appPartnerIntroduction as keyof typeof p.introductions;
      text.textContent = (Object.hasOwn(p.introductions, language) && p.introductions[language]) || '';
      text.toggleAttribute('hidden', !text.textContent);
    });
    el.querySelectorAll('[data-app-partner-website]').forEach((link) => leadTo(link, p.links?.website));
    el.querySelectorAll<HTMLElement>('[data-app-partner-legal]').forEach((link) => link.toggleAttribute('hidden', !leadTo(link, p.links?.[link.dataset.appPartnerLegal as 'legalNotice' | 'privacyPolicy'])));
    el.querySelectorAll<HTMLElement>('[data-app-partner-links]').forEach((list) => {
      const language = list.dataset.appPartnerLinks as keyof typeof p.introductions;
      const row = el.querySelector('template')!.content.firstElementChild!;
      const rows = [{ url: p.links?.website, label: list.dataset.website, spoken: '' }, ...(p.links?.additional ?? []).map(({ url, label: general, labels }) => {
        // A link is never missing for want of a translation: its own language, then the label for all, then English, then any.
        if (general && !Object.hasOwn(labels, language)) return { url, label: general, spoken: '' };
        const shown = [language, 'en', ...Object.keys(labels)].find((l) => Object.hasOwn(labels, l) && labels[l as typeof language]) as typeof language | undefined;
        return { url, label: shown && labels[shown], spoken: shown && shown !== language ? shown : '' };
      })].flatMap(({ url, label, spoken }) => {
        const item = row.cloneNode(true) as Element;
        if (!label || !leadTo(item.querySelector('a')!, url)) return [];
        const words = item.querySelector('.app-entry-inner > span')!;
        words.textContent = label;
        if (spoken) words.setAttribute('lang', spoken);
        return [item];
      });
      list.replaceChildren(...rows);
      list.toggleAttribute('hidden', !rows.length);
    });
    el.querySelectorAll('img').forEach((image) => {
      if (/^data:image\/png;base64,/.test(p.logo)) image.setAttribute('src', p.logo);
      else image.removeAttribute('src');
    });
  });
}

/**
 * Safari on iPhone and iPad gives an app on the home screen a storage of its own; the address in the manifest is the only thing it
 * takes along. It loads the first manifest it meets while reading the page and ignores later changes (tried in iOS 27.3), so this
 * runs as text in the head, before the neutral one. An unknown id opens the neutral app. Everywhere else the installed app
 * shares the storage, and its manifest stays as it is.
 */
export function installAddress(key: string, language: string): void {
  if ((navigator as Navigator & { standalone?: boolean }).standalone !== false) return;
  const asked = new URLSearchParams(location.search).getAll('partner');
  let id: unknown = asked[0];
  try {
    if (!asked.length) id = JSON.parse(localStorage.getItem(key)!).profile.id;
  } catch {}
  if (asked.length > 1 || typeof id !== 'string' || id === 'none' || id.length > 40 || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) return;
  const link = document.createElement('link');
  link.rel = 'manifest';
  link.href = `/api/partner-manifest?language=${language}&partner=${id}`;
  document.head.append(link);
}
export const installScript = (language: string) => `(${installAddress})(${JSON.stringify(PARTNER_KEY)},${JSON.stringify(language)});`;

/** A function, so that the bundler can leave all of this out of the apps for the stores. */
export const partnerScript = () => `(${startPartner})(${JSON.stringify(PARTNER_KEYS)});(${showPartner})(document);`;

/** The same public page on this website, with the partner. Without the campaign, whose length makes the small code hard to scan. */
export function partnerUrl(address: string, id: string, origin: string): string {
  const url = new URL(address);
  for (const name of [...url.searchParams.keys()]) if (name.startsWith('utm_')) url.searchParams.delete(name);
  url.searchParams.set('partner', id);
  return origin + url.pathname + url.search;
}
