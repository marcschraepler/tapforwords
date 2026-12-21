/** From phonemes to the numbers a Piper model expects; no DOM, so tests can check it. */

/** Punctuation separates the chunks that eSpeak transcribes individually, and goes into the model itself. */
export function split(text: string): { piece: string; sign: string }[] {
  return [...text.matchAll(/([^.,;:!?…]*)([.,;:!?…]*)/g)]
    .map(([, piece, sign]) => ({ piece: piece.trim(), sign: sign.slice(0, 1) }))
    .filter((t) => t.piece !== '');
}

export function soundsToNumbers(sounds: string, table: Record<string, number[]>): number[] {
  const pause = table['_'];
  const numbers = [...table['^'], ...pause];
  for (const loud of sounds.normalize('NFD')) {
    if (Object.hasOwn(table, loud)) numbers.push(...table[loud], ...pause);
  }
  numbers.push(...table['$']);
  return numbers;
}
