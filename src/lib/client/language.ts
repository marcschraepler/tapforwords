import { LANGUAGES } from '../bases';

const SUPPORTED = new Set<string>(LANGUAGES);

/** Stores an explicit language choice in the `sh_lang` cookie so that it keeps precedence over auto-detection. */
export function rememberLanguageChoice(language: string): void {
  if (!SUPPORTED.has(language)) return;
  document.cookie = `sh_lang=${language}; Path=/; Max-Age=31536000; SameSite=Lax`;
}
