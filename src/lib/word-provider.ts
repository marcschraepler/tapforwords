/**
 * The only place that defines the external service for „Wort finden“ (texts, privacy notices and handover read only here).
 * Switching: change name, betreiber, datenschutz, temporaryChat and urlCreate. Switching off: aktiv to false. Both need a new build.
 * ruecklinks: false leaves the word search as before, but no longer asks the provider for links back into the app.
 * temporaryChat: only true if urlCreate really requests a temporary chat (controls the notice in the settings).
 * Depends on the provider's URL behaviour (?q=; temporary-chat=true is tested and prevents the immediate answer for users without an account), which can end there at any time; check manually after every change.
 */
export interface WordProvider {
  active: boolean;
  ruecklinks: boolean;
  temporaryChat?: boolean;
  name: string;
  betreiber: string;
  privacy: string;
  /** Where the service opens without a request in the address. */
  address: string;
  urlErstellen(prompt: string): string;
}

export const WORD_PROVIDER: WordProvider = {
  active: true,
  ruecklinks: true,
  temporaryChat: false,
  name: 'ChatGPT',
  betreiber: 'OpenAI',
  privacy: 'https://openai.com/policies/eu-privacy-policy/',
  address: 'https://chatgpt.com/',

  urlErstellen(prompt: string): string {
    const url = new URL(this.address);
    url.searchParams.set('q', prompt);
    return url.toString();
  },
};

export interface WordSearchIntern {
  active: boolean;
  modell: string;
  betreiber: string;
  privacy: string;
}

/**
 * Word search directly in the app via our own function `functions/api/wort.ts` (Cloudflare Workers AI).
 * The only switch for app and server; `aktiv: false` leaves the ChatGPT handover unchanged, and `/api/wort` answers with 404.
 * Switch on only after the checklist in docs/ios-hig-audit-and-design-system.md. Takes effect only after a new build and release.
 * Changing the model: change `modell` and repeat the model test (scripts/word-search-model-test-cases.json); Cloudflare shuts models down.
 */
export const WORD_SEARCH_INTERN: WordSearchIntern = {
  active: false,
  modell: '@cf/google/gemma-4-26b-a4b-it',
  betreiber: 'Cloudflare',
  privacy: 'https://www.cloudflare.com/privacypolicy/',
};

/** Is „Wort finden“ available in any form? Controls the help page and all mentions. */
export const WORD_FIND_ACTIVE: boolean = WORD_PROVIDER.active || WORD_SEARCH_INTERN.active;
