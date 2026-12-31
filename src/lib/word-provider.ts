/**
 * „Wort finden“ as its pages, texts and tests know it. The values come from src/lib/ai.ts, the only place that defines
 * services and switches them: `AI_CHOICE['word-finding']` there decides what is active here.
 * ruecklinks: false leaves the word search as before, but no longer asks the provider for links back into the app.
 * temporaryChat: only true if urlErstellen really requests a temporary chat (controls the notice in the settings).
 */
import { AI_CHOICE, AI_PROVIDERS, type AiProvider, type Handover } from './ai';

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

export interface WordSearchIntern {
  active: boolean;
  modell: string;
  betreiber: string;
  privacy: string;
}

const choice = AI_CHOICE['word-finding'];
const ways = [choice, ...(choice.fallback ? [choice.fallback] : [])];
const chosen = (handover: Handover): boolean => choice.active && ways.some((way) => way.handover === handover);
/** The service chosen for this way; texts and tests need its name also while the way is switched off, so then the one that could serve it. */
function serving(handover: Handover): AiProvider {
  const way = ways.find((w) => w.handover === handover);
  const found = way ? AI_PROVIDERS[way.provider] : (Object.values(AI_PROVIDERS) as AiProvider[]).find((p) => p.uses.includes('word-finding') && p.handovers.includes(handover));
  if (!found) throw new Error(`src/lib/ai.ts has no service that finds words by “${handover}”`);
  return found;
}
const external = serving('url');
const inApp = serving('api');

/** The hand-over to the external service: the description goes there in the address. */
export const WORD_PROVIDER: WordProvider = {
  active: chosen('url'),
  ruecklinks: external.ruecklinks ?? false,
  temporaryChat: external.temporaryChat ?? false,
  name: external.name,
  betreiber: external.betreiber,
  privacy: external.privacy,
  address: external.address ?? '',
  urlErstellen: (prompt: string): string => external.urlErstellen?.(prompt) ?? external.address ?? '',
};

/**
 * Word search directly in the app via our own function `functions/api/wort.ts` (Cloudflare Workers AI).
 * `active: false` leaves the hand-over above unchanged, and `/api/wort` answers with 404.
 * Switch on only after the checklist in docs/ios-hig-audit-and-design-system.md, in `AI_CHOICE` of src/lib/ai.ts.
 * Changing the model: change `modell` there and repeat the model test (evals/word-finding.json).
 */
export const WORD_SEARCH_INTERN: WordSearchIntern = {
  active: chosen('api'),
  modell: inApp.modell ?? '',
  betreiber: inApp.betreiber,
  privacy: inApp.privacy,
};

/** Is „Wort finden“ available in any form? Controls the help page and all mentions. */
export const WORD_FIND_ACTIVE: boolean = WORD_PROVIDER.active || WORD_SEARCH_INTERN.active;
