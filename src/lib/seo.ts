import { APP_BASES, languageAlternates } from './bases';

export function seoDescription(text: string, maxLen = 155): string {
  if (text.length <= maxLen) return text;
  const head = text.slice(0, maxLen - 1);
  let sentenceEnd = -1;
  for (const m of head.matchAll(/(\S+)[.!?](?=\s)/g)) {
    if (/\d$/.test(m[1]) || m[1].length <= 3) continue;
    sentenceEnd = m.index + m[0].length;
  }
  if (sentenceEnd >= maxLen * 0.75) return head.slice(0, sentenceEnd);
  const wordEnd = head.lastIndexOf(' ');
  const cut = wordEnd > 0 ? head.slice(0, wordEnd) : head;
  return `${cut.replace(/[\s,;:.–-]+$/, '')}…`;
}

/** The legal pages exist in these languages; the others link to the English version. */
const LEGAL_LANGUAGES = ['en', 'de', 'fr'] as const;

export const ABOUT_HREFLANG = languageAlternates((l) => `${APP_BASES[l]}about/`);
export const CONTACT_HREFLANG = languageAlternates((l) => `${APP_BASES[l]}contact/`);
export const BACKGROUND_HREFLANG = languageAlternates((l) => `${APP_BASES[l]}background/`);
export const IMPRESSUM_HREFLANG = languageAlternates((l) => `${APP_BASES[l]}legal-notice/`, LEGAL_LANGUAGES);
export const PRIVACY_HREFLANG = languageAlternates((l) => `${APP_BASES[l]}privacy/`, LEGAL_LANGUAGES);
