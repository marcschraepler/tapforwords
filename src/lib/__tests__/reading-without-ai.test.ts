import { describe, expect, it, vi } from 'vitest';
import { LANGUAGES } from '../bases';

vi.mock('../ai', async (original) => {
  const ai = await original<typeof import('../ai')>();
  return { ...ai, aiFor: (use: Parameters<typeof ai.aiFor>[0]) => ({ ...ai.aiFor(use), active: use !== 'text-simplification' && ai.aiFor(use).active }) };
});

const { readingTexts } = await import('../reading-texts');
const { aiFor } = await import('../ai');

describe('“Read” without a service for “Einfacher erklären”', () => {
  it.each(LANGUAGES)('%s: the help explains reading and names no service', (language) => {
    const { name, betreiber } = aiFor('text-simplification').provider;
    const t = readingTexts(language);
    const help = JSON.stringify(t.help);
    expect(t.help.length).toBeGreaterThanOrEqual(3);
    expect(help).not.toContain(name);
    expect(help).not.toContain(betreiber);
    expect(help).not.toContain(t.explain);
    expect(help).not.toMatch(/\{[a-zA-Z]+\}/);
    for (const section of t.help) expect((section.steps?.length ?? 0) + (section.saetze?.length ?? 0)).toBeGreaterThan(0);
  });
});
