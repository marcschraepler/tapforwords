/** From phonemes to the numbers a Piper model expects; no DOM, so tests can check it. */

/** Punctuation separates the chunks that eSpeak transcribes individually, and goes into the model itself. */
export function zerlege(text: string): { stueck: string; zeichen: string }[] {
  return [...text.matchAll(/([^.,;:!?…]*)([.,;:!?…]*)/g)]
    .map(([, stueck, zeichen]) => ({ stueck: stueck.trim(), zeichen: zeichen.slice(0, 1) }))
    .filter((t) => t.stueck !== '');
}

export function lauteZuNummern(laute: string, tabelle: Record<string, number[]>): number[] {
  const pause = tabelle['_'];
  const nummern = [...tabelle['^'], ...pause];
  for (const laut of laute.normalize('NFD')) {
    if (Object.hasOwn(tabelle, laut)) nummern.push(...tabelle[laut], ...pause);
  }
  nummern.push(...tabelle['$']);
  return nummern;
}
