/**
 * The only place that defines the external service for „Wort finden“ (texts, privacy notices and handover read only here).
 * Switching: change name, betreiber, datenschutz, temporaererChat and urlErstellen. Switching off: aktiv to false. Both need a new build.
 * ruecklinks: false leaves the word search as before, but no longer asks the provider for links back into the app.
 * temporaererChat: only true if urlErstellen really requests a temporary chat (controls the notice in the settings).
 * Depends on the provider's URL behaviour (?q=; temporary-chat=true is tested and prevents the immediate answer for users without an account), which can end there at any time; check manually after every change.
 */
export interface Wortanbieter {
  aktiv: boolean;
  ruecklinks: boolean;
  temporaererChat?: boolean;
  name: string;
  betreiber: string;
  datenschutz: string;
  urlErstellen(prompt: string): string;
}

export const WORTANBIETER: Wortanbieter = {
  aktiv: true,
  ruecklinks: true,
  temporaererChat: false,
  name: 'ChatGPT',
  betreiber: 'OpenAI',
  datenschutz: 'https://openai.com/policies/eu-privacy-policy/',

  urlErstellen(prompt: string): string {
    const url = new URL('https://chatgpt.com/');
    url.searchParams.set('q', prompt);
    return url.toString();
  },
};

export interface WortsucheIntern {
  aktiv: boolean;
  modell: string;
  betreiber: string;
  datenschutz: string;
}

/**
 * Word search directly in the app via our own function `functions/api/wort.ts` (Cloudflare Workers AI).
 * The only switch for app and server; `aktiv: false` leaves the ChatGPT handover unchanged, and `/api/wort` answers with 404.
 * Switch on only after the checklist in docs/ios-hig-audit-and-design-system.md. Takes effect only after a new build and release.
 * Changing the model: change `modell` and repeat the model test (scripts/word-search-model-test-cases.json); Cloudflare shuts models down.
 */
export const WORTSUCHE_INTERN: WortsucheIntern = {
  aktiv: false,
  modell: '@cf/google/gemma-4-26b-a4b-it',
  betreiber: 'Cloudflare',
  datenschutz: 'https://www.cloudflare.com/privacypolicy/',
};

/** Is „Wort finden“ available in any form? Controls the help page and all mentions. */
export const WORT_FINDEN_AKTIV: boolean = WORTANBIETER.aktiv || WORTSUCHE_INTERN.aktiv;
