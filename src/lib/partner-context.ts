/**
 * Which partner this visit belongs to. Both functions also run as text before the first paint (PARTNER_SCRIPT),
 * so they must not use anything from outside themselves.
 */

/** Not `navigator-sprechhilfe-…`: such a key would make a new device count as a known one (new-device.ts). */
export const PARTNER_KEY = 'tfw-partner';

/** `fixed`: this visit does not follow what is stored, because the link was invalid or the browser does not store. */
export interface PartnerState { id: string | null; fixed: boolean }
type PartnerWindow = Window & { tfwPartner?: PartnerState; appMovesOn?: boolean };

/**
 * One valid ?partner= selects and is remembered, ?partner=none forgets, anything else shows the neutral app for this visit and
 * leaves what is stored alone. A parameter that was carried out leaves the address, so neither reloading nor going back selects it again.
 */
export function startPartner(ids: readonly string[], key: string): void {
  const w = window as PartnerWindow;
  // The language switch is about to load another page with the same parameters.
  if (w.appMovesOn) return;
  const url = new URL(location.href);
  const asked = url.searchParams.getAll('partner');
  if (w.tfwPartner && !asked.length) return;
  const clear = () => {
    try {
      localStorage.removeItem(key);
    } catch {}
  };
  let id: string | null = null;
  let fixed = false;
  if (asked.length) {
    if (asked.length === 1 && ids.includes(asked[0]!)) {
      id = asked[0]!;
      try {
        localStorage.setItem(key, id);
      } catch {
        fixed = true;
      }
    } else if (asked.length === 1 && asked[0] === 'none') clear();
    else fixed = true;
    if (!fixed) {
      url.searchParams.delete('partner');
      history.replaceState(history.state, '', url.pathname + url.search + url.hash);
    }
  } else {
    try {
      id = localStorage.getItem(key);
    } catch {}
    if (id !== null && !ids.includes(id)) {
      id = null;
      clear();
    }
  }
  w.tfwPartner = { id, fixed };
}

/** The markup of every partner is in the page, hidden. Logos are only loaded for the one that is shown. */
export function showPartner(page: Document): void {
  const id = (window as PartnerWindow).tfwPartner?.id ?? null;
  page.querySelectorAll('[data-app-partner]').forEach((el) => {
    const on = el.getAttribute('data-app-partner') === id;
    el.toggleAttribute('hidden', !on);
    if (on) el.querySelectorAll('img[data-src]').forEach((image) => image.setAttribute('src', image.getAttribute('data-src')!));
  });
}

export const partnerScript = (ids: readonly string[]) => `(${startPartner})(${JSON.stringify(ids)},${JSON.stringify(PARTNER_KEY)});(${showPartner})(document);`;

/** The same public page on this website, with the partner. Without the campaign, whose length makes the small code hard to scan. */
export function partnerUrl(address: string, id: string, origin: string): string {
  const url = new URL(address);
  for (const name of [...url.searchParams.keys()]) if (name.startsWith('utm_')) url.searchParams.delete(name);
  url.searchParams.set('partner', id);
  return origin + url.pathname + url.search;
}
