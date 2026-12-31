/**
 * The AI services of Tap for Words: which service serves which use, by which way, under which privacy rule.
 * The only place to switch a service; a change takes effect with a new build. Guide with examples: docs/ai-providers.md.
 *
 * Kept apart on purpose:
 * 1. What the person wants: `AiUse`.
 * 2. The request in their language: src/lib/word-prompt.ts and the texts of “Wort finden”, `prompt` in src/lib/reading-texts.ts.
 *    They name no service.
 * 3. The service: `AI_PROVIDERS`. Name, operator and privacy notice in every text come from here (`{anbieter}`, `{betreiber}`).
 * 4. What a service can do: `uses` and `handovers` of a provider.
 * 5. How a request gets there: `Handover`, chosen per use in `AI_CHOICE`.
 * 6. What privacy allows: `AI_RULES`. A rule belongs to the use and never to the service, so a new service cannot loosen it.
 * 7. Where the text is processed and where the answer appears follow from the way: `AI_WAYS`. The page of the use shows
 *    the answer; a service never decides it.
 * 8. Who pays: `cost` of a provider. A service that bills the app by use cannot be written down here.
 */
export type AiUse = 'word-finding' | 'text-simplification';

export type Handover =
  /** The request is part of the address of the service's own page. */
  | 'url'
  /** The request is copied and the service's page opens empty. Nothing is sent before the person pastes it there. */
  | 'clipboard'
  /** The request goes to a function of the app, which asks the model. */
  | 'api'
  /** A model on the device. */
  | 'local';

/**
 * What a way means for the person, whatever the service: where the text is worked on and where the answer appears.
 * 'device': the text does not leave the device. 'app': it goes to a function of Tap for Words and the model behind it.
 * 'service': it goes to another company's product, which the person then uses themselves.
 */
export const AI_WAYS = {
  url: { processing: 'service', answer: 'at-the-service' },
  clipboard: { processing: 'service', answer: 'at-the-service' },
  api: { processing: 'app', answer: 'in-the-app' },
  local: { processing: 'device', answer: 'in-the-app' },
} as const satisfies Record<Handover, { processing: 'device' | 'app' | 'service'; answer: 'in-the-app' | 'at-the-service' }>;

export interface AiProvider {
  name: string;
  betreiber: string;
  /** The operator's privacy notice. */
  privacy: string;
  uses: readonly AiUse[];
  handovers: readonly Handover[];
  /**
   * What a request costs Tap for Words. 'nothing': the person uses the service themselves, or the device computes.
   * 'free-allowance': a free amount on the app's own account that ends in an error, never in a bill.
   * There is no value for use that is billed: the app stays free and has no income to pay for it.
   */
  cost: 'nothing' | 'free-allowance';
  /** 'url' and 'clipboard': the service's own page, without a request in it. */
  address?: string;
  /** 'url': the address with the request in it. Rests on the service's behaviour, which can end at any time; check by hand after a change. */
  urlErstellen?(prompt: string): string;
  /** 'url': ask the service for links back into the app. */
  ruecklinks?: boolean;
  /** 'url': only true if `urlErstellen` really requests a temporary chat; the privacy texts say so then. */
  temporaryChat?: boolean;
  /** 'api': the model the app's function asks. Cloudflare shuts models down; repeat the model test after a change. */
  modell?: string;
}

const CHATGPT = 'https://chatgpt.com/';

export const AI_PROVIDERS = {
  chatgpt: {
    name: 'ChatGPT',
    betreiber: 'OpenAI',
    privacy: 'https://openai.com/policies/eu-privacy-policy/',
    uses: ['word-finding', 'text-simplification'],
    handovers: ['url', 'clipboard'],
    cost: 'nothing',
    address: CHATGPT,
    // ?q= is tested; temporary-chat=true prevents the immediate answer for people without an account.
    urlErstellen(prompt: string): string {
      const url = new URL(CHATGPT);
      url.searchParams.set('q', prompt);
      return url.toString();
    },
    ruecklinks: true,
    temporaryChat: false,
  },
  /** Behind the app's own function functions/api/wort.ts. Built and tested, not switched on. */
  workersAi: {
    name: 'Workers AI',
    betreiber: 'Cloudflare',
    privacy: 'https://www.cloudflare.com/privacypolicy/',
    uses: ['word-finding'],
    handovers: ['api'],
    // True on the Workers Free plan only; on Workers Paid use above the daily allowance is billed. Check the plan before switching on.
    cost: 'free-allowance',
    modell: '@cf/google/gemma-4-26b-a4b-it',
  },
} satisfies Record<string, AiProvider>;

export type AiProviderId = keyof typeof AI_PROVIDERS;

/**
 * What privacy allows per use, whatever the service.
 * Photographed and pasted texts count as sensitive: never in an address, sent only by a tap on a control that names the
 * receiver, and never passed on to a second service.
 */
export const AI_RULES = {
  'word-finding': { sensitive: false, handovers: ['url', 'clipboard', 'api', 'local'] },
  'text-simplification': { sensitive: true, handovers: ['clipboard', 'api', 'local'] },
} as const satisfies Record<AiUse, { sensitive: boolean; handovers: readonly Handover[] }>;

/** The ways the app has built. Choosing another one fails the build instead of leaving a control that does nothing. */
export const AI_BUILT: Record<AiUse, readonly Handover[]> = {
  'word-finding': ['url', 'api'],
  'text-simplification': ['clipboard'],
};

interface Way<U extends AiUse> {
  provider: AiProviderId;
  handover: (typeof AI_RULES)[U]['handovers'][number];
}
type Choice<U extends AiUse> = Way<U> & {
  active: boolean;
  /** Offered visibly when the first way fails. Not for sensitive text. */
  fallback?: (typeof AI_RULES)[U]['sensitive'] extends true ? never : Way<U>;
};

export type AiChoice = { [U in AiUse]: Choice<U> };

/** The switch. One service and one way per use; the uses are independent of each other. */
export const AI_CHOICE: AiChoice = {
  // Word finding in the app: { active: true, provider: 'workersAi', handover: 'api', fallback: { provider: 'chatgpt', handover: 'url' } }.
  // Only on Marc's word, after the checklist in docs/ios-hig-audit-and-design-system.md, section 13.
  'word-finding': { active: true, provider: 'chatgpt', handover: 'url' },
  'text-simplification': { active: true, provider: 'chatgpt', handover: 'clipboard' },
};

interface LooseWay {
  provider: string;
  handover: Handover;
}
type LooseChoice = LooseWay & { active: boolean; fallback?: LooseWay };

/** Everything wrong with a choice: what the types cannot see, and the types' rules again for a configuration from elsewhere. */
export function aiProblems(
  choice: Record<AiUse, LooseChoice> = AI_CHOICE,
  providers: Record<string, AiProvider> = AI_PROVIDERS,
  built: Record<AiUse, readonly Handover[]> = AI_BUILT,
): string[] {
  const problems: string[] = [];
  for (const use of Object.keys(AI_RULES) as AiUse[]) {
    const { fallback, ...first } = choice[use];
    const rule: { sensitive: boolean; handovers: readonly Handover[] } = AI_RULES[use];
    if (fallback && rule.sensitive) problems.push(`${use}: sensitive text is never passed on to a second service`);
    for (const way of fallback ? [first, fallback] : [first]) {
      const provider = providers[way.provider];
      if (!provider) {
        problems.push(`${use}: unknown service “${way.provider}”`);
        continue;
      }
      if (!rule.handovers.includes(way.handover)) problems.push(`${use}: the way “${way.handover}” is not allowed for this use`);
      if (!provider.uses.includes(use)) problems.push(`${use}: ${provider.name} does not serve this use`);
      if (!provider.handovers.includes(way.handover)) problems.push(`${use}: ${provider.name} cannot be reached by “${way.handover}”`);
      if (!built[use].includes(way.handover)) problems.push(`${use}: the app has not built the way “${way.handover}”`);
      if ((way.handover === 'url' || way.handover === 'clipboard') && !provider.address) problems.push(`${use}: ${provider.name} has no address`);
      if (way.handover === 'url' && !provider.urlErstellen) problems.push(`${use}: ${provider.name} has no address for a request`);
      if (way.handover === 'api' && !provider.modell) problems.push(`${use}: ${provider.name} has no model`);
    }
  }
  return problems;
}

const problems = aiProblems();
if (problems.length) throw new Error(`src/lib/ai.ts:\n${problems.join('\n')}`);

export interface AiService {
  active: boolean;
  handover: Handover;
  provider: AiProvider;
  /** Where the text is worked on. The page says so before the tap whenever this is not 'device'. */
  processing: (typeof AI_WAYS)[Handover]['processing'];
  answer: (typeof AI_WAYS)[Handover]['answer'];
}

/** The service of a use, for its page, its help and its privacy texts. */
export function aiFor(use: AiUse): AiService {
  const { active, handover, provider } = AI_CHOICE[use];
  return { active, handover, provider: AI_PROVIDERS[provider], ...AI_WAYS[handover] };
}
