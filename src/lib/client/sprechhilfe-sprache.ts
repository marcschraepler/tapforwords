import { SPRACHEN } from '../sprechhilfe-basen';

const UNTERSTUETZT = new Set<string>(SPRACHEN);

/** Stores an explicit language choice in the `sh_lang` cookie so that it keeps precedence over auto-detection. */
export function merkeSprachwahl(sprache: string): void {
  if (!UNTERSTUETZT.has(sprache)) return;
  document.cookie = `sh_lang=${sprache}; Path=/; Max-Age=31536000; SameSite=Lax`;
}
