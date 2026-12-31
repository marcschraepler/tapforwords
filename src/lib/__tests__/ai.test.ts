import { describe, expect, it } from 'vitest';
import { AI_BUILT, AI_CHOICE, AI_PROVIDERS, AI_RULES, AI_WAYS, aiFor, aiProblems, type AiChoice, type AiProvider } from '../ai';
import { WORD_FIND_ACTIVE, WORD_PROVIDER, WORD_SEARCH_INTERN } from '../word-provider';

const choice = (change: Partial<Record<keyof AiChoice, object>>) => ({ ...AI_CHOICE, ...change }) as Parameters<typeof aiProblems>[0];

describe('AI services: the choice in the repository', () => {
  it('is complete and allowed', () => {
    expect(aiProblems()).toEqual([]);
  });

  it('uses one external service for both uses, each by its own way, and nothing in the app', () => {
    expect(aiFor('word-finding')).toMatchObject({ active: true, handover: 'url', provider: { name: 'ChatGPT', betreiber: 'OpenAI' } });
    expect(aiFor('text-simplification')).toMatchObject({ active: true, handover: 'clipboard', provider: { name: 'ChatGPT', betreiber: 'OpenAI' } });
    expect(AI_CHOICE['word-finding'].fallback).toBeUndefined();
  });

  it('gives “Wort finden” the same values as before', () => {
    expect(WORD_PROVIDER).toMatchObject({ active: true, ruecklinks: true, temporaryChat: false, name: 'ChatGPT', betreiber: 'OpenAI', privacy: 'https://openai.com/policies/eu-privacy-policy/', address: 'https://chatgpt.com/' });
    expect(WORD_PROVIDER.urlErstellen('a b')).toBe('https://chatgpt.com/?q=a+b');
    expect(WORD_SEARCH_INTERN).toEqual({ active: false, modell: '@cf/google/gemma-4-26b-a4b-it', betreiber: 'Cloudflare', privacy: 'https://www.cloudflare.com/privacypolicy/' });
    expect(WORD_FIND_ACTIVE).toBe(true);
  });
});

describe('AI services: privacy rules belong to the use, not to the service', () => {
  it('counts photographed and pasted text as sensitive and keeps it out of every address', () => {
    expect(AI_RULES['text-simplification'].sensitive).toBe(true);
    expect(AI_RULES['text-simplification'].handovers).not.toContain('url');
    // The types refuse it already …
    // @ts-expect-error a sensitive text never travels in an address
    const inAddress: AiChoice['text-simplification'] = { active: true, provider: 'chatgpt', handover: 'url' };
    // … and so does the check, for a choice that did not pass the types.
    expect(aiProblems(choice({ 'text-simplification': inAddress }))).toContain('text-simplification: the way “url” is not allowed for this use');
  });

  it('never passes a sensitive text on to a second service', () => {
    // @ts-expect-error no second service for sensitive text
    const passedOn: AiChoice['text-simplification'] = { active: true, provider: 'chatgpt', handover: 'clipboard', fallback: { provider: 'chatgpt', handover: 'clipboard' } };
    expect(aiProblems(choice({ 'text-simplification': passedOn }))).toContain('text-simplification: sensitive text is never passed on to a second service');
  });

  it('does not loosen a rule for a service that could do more', () => {
    const eager: Record<string, AiProvider> = { ...AI_PROVIDERS, eager: { name: 'Eager', betreiber: 'Example', privacy: 'https://example.org/', uses: ['text-simplification'], handovers: ['url'], cost: 'nothing', address: 'https://example.org/', urlErstellen: (prompt) => `https://example.org/?q=${prompt}` } };
    const problems = aiProblems(choice({ 'text-simplification': { active: true, provider: 'eager', handover: 'url' } }), eager);
    expect(problems).toContain('text-simplification: the way “url” is not allowed for this use');
  });
});

describe('AI services: a switch that cannot work fails the build', () => {
  it('names a service that does not serve the use or cannot be reached that way', () => {
    expect(aiProblems(choice({ 'text-simplification': { active: true, provider: 'workersAi', handover: 'api' } }))).toEqual([
      'text-simplification: Workers AI does not serve this use',
      'text-simplification: the app has not built the way “api”',
    ]);
    expect(aiProblems(choice({ 'word-finding': { active: true, provider: 'workersAi', handover: 'url' } }))).toEqual([
      'word-finding: Workers AI cannot be reached by “url”',
      'word-finding: Workers AI has no address',
      'word-finding: Workers AI has no address for a request',
    ]);
    expect(aiProblems(choice({ 'word-finding': { active: true, provider: 'nobody', handover: 'url' } }))).toEqual(['word-finding: unknown service “nobody”']);
  });

  it('accepts the word search in the app with the visible hand-over behind it, as it is built', () => {
    const inApp: AiChoice['word-finding'] = { active: true, provider: 'workersAi', handover: 'api', fallback: { provider: 'chatgpt', handover: 'url' } };
    expect(aiProblems(choice({ 'word-finding': inApp }))).toEqual([]);
  });

  it('says for every way where the text is worked on and where the answer appears', () => {
    expect(aiFor('text-simplification')).toMatchObject({ processing: 'service', answer: 'at-the-service' });
    expect(AI_WAYS.local).toEqual({ processing: 'device', answer: 'in-the-app' });
    expect(AI_WAYS.api).toEqual({ processing: 'app', answer: 'in-the-app' });
  });

  it('has no service that bills the app by use', () => {
    for (const provider of Object.values(AI_PROVIDERS)) expect(['nothing', 'free-allowance']).toContain(provider.cost);
    // @ts-expect-error billed use cannot be written down
    const billed: AiProvider['cost'] = 'billed';
    expect(billed).toBe('billed');
  });

  it('knows which ways the app has built', () => {
    expect(AI_BUILT).toEqual({ 'word-finding': ['url', 'api'], 'text-simplification': ['clipboard'] });
  });
});
