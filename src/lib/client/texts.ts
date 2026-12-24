import type { Language } from '../bases';
import type { AppTexts } from '../texts/de';

/** The frame only emits the messages of the page language as JSON: one script for both versions. */
export interface PageTexts {
  language: Language;
  basis: string;
  t: AppTexts['client'];
  karte?: AppTexts['karte'];
}

export const pageTexts = (): PageTexts => JSON.parse(document.getElementById('app-texts')?.textContent ?? '{}') as PageTexts;

export const fill = (template: string, values: Record<string, string | number>): string =>
  template.replace(/\{(\w+)\}/g, (match, name: string) => String(values[name] ?? match));

export function quantities(t: ReturnType<typeof pageTexts>['t'], n: number, m: number, language?: Language): { saetze: string; fotos: string } {
  const rule = new Intl.PluralRules(language ?? 'en');
  const form = (k: number, one: string, some: string | undefined, many: string) =>
    // Ukrainian and Russian use the singular for 21, 31 … too.
    k === 1 ? one : k > 1 && rule.select(k) === 'one' ? one.replace('1', String(k)) : fill(rule.select(k) === 'few' && some ? some : many, { n: k });
  return {
    saetze: form(n, t.sentenceOne, t.saetzeEinige, t.saetzeViele),
    fotos: form(m, t.photoOne, t.fotosEinige, t.fotosViele),
  };
}
