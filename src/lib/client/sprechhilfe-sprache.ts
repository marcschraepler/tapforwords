import { SPRACHEN } from '../sprechhilfe-basen';

const UNTERSTUETZT = new Set<string>(SPRACHEN);

/** Speichert eine explizite Sprachwahl im Cookie `sh_lang`, damit sie Vorrang vor Auto-Erkennung behält. */
export function merkeSprachwahl(sprache: string): void {
  if (!UNTERSTUETZT.has(sprache)) return;
  document.cookie = `sh_lang=${sprache}; Path=/; Max-Age=31536000; SameSite=Lax`;
}
