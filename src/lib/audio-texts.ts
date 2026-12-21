import { sentenceFrom, appContent, type Language } from './app';

/** Everything the Sprechhilfe speaks on its own. Custom sentences and free text are never part of it. */
export function fixedTexts(language: Language): string[] {
  const f = appContent(language);
  const texts = [
    ...f.antworten,
    ...f.library.phrases,
    ...f.esGehtUm,
    ...f.skala,
    ...f.situationen.flatMap((s) => [...s.felder, ...s.saetze]),
  ].map((s) => s.text);
  texts.push(f.karte.text, f.client.voiceTest);
  texts.push(...f.satzanfaenge.flatMap((a) => a.additions.map((e) => sentenceFrom(a, e))));
  return [...new Set(texts)];
}
