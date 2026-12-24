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

export const ABOUT_HREFLANG = [
  { hreflang: 'en', href: 'https://tapforwords.app/about/' },
  { hreflang: 'de', href: 'https://tapforwords.app/de/about/' },
  { hreflang: 'fr', href: 'https://tapforwords.app/fr/about/' },
  { hreflang: 'it', href: 'https://tapforwords.app/it/about/' },
  { hreflang: 'sv', href: 'https://tapforwords.app/sv/about/' },
  { hreflang: 'es', href: 'https://tapforwords.app/es/about/' },
  { hreflang: 'pt', href: 'https://tapforwords.app/pt/about/' },
  { hreflang: 'nl', href: 'https://tapforwords.app/nl/about/' },
  { hreflang: 'pl', href: 'https://tapforwords.app/pl/about/' },
  { hreflang: 'tr', href: 'https://tapforwords.app/tr/about/' },
  { hreflang: 'uk', href: 'https://tapforwords.app/uk/about/' },
  { hreflang: 'ru', href: 'https://tapforwords.app/ru/about/' },
  { hreflang: 'zh-CN', href: 'https://tapforwords.app/zh/about/' },
  { hreflang: 'x-default', href: 'https://tapforwords.app/about/' },
];

export const CONTACT_HREFLANG = [
  { hreflang: 'en', href: 'https://tapforwords.app/contact/' },
  { hreflang: 'de', href: 'https://tapforwords.app/de/contact/' },
  { hreflang: 'fr', href: 'https://tapforwords.app/fr/contact/' },
  { hreflang: 'it', href: 'https://tapforwords.app/it/contact/' },
  { hreflang: 'sv', href: 'https://tapforwords.app/sv/contact/' },
  { hreflang: 'es', href: 'https://tapforwords.app/es/contact/' },
  { hreflang: 'pt', href: 'https://tapforwords.app/pt/contact/' },
  { hreflang: 'nl', href: 'https://tapforwords.app/nl/contact/' },
  { hreflang: 'pl', href: 'https://tapforwords.app/pl/contact/' },
  { hreflang: 'tr', href: 'https://tapforwords.app/tr/contact/' },
  { hreflang: 'uk', href: 'https://tapforwords.app/uk/contact/' },
  { hreflang: 'ru', href: 'https://tapforwords.app/ru/contact/' },
  { hreflang: 'zh-CN', href: 'https://tapforwords.app/zh/contact/' },
  { hreflang: 'x-default', href: 'https://tapforwords.app/contact/' },
];

export const BACKGROUND_HREFLANG = [
  { hreflang: 'en', href: 'https://tapforwords.app/background/' },
  { hreflang: 'de', href: 'https://tapforwords.app/de/background/' },
  { hreflang: 'fr', href: 'https://tapforwords.app/fr/background/' },
  { hreflang: 'it', href: 'https://tapforwords.app/it/background/' },
  { hreflang: 'sv', href: 'https://tapforwords.app/sv/background/' },
  { hreflang: 'es', href: 'https://tapforwords.app/es/background/' },
  { hreflang: 'pt', href: 'https://tapforwords.app/pt/background/' },
  { hreflang: 'nl', href: 'https://tapforwords.app/nl/background/' },
  { hreflang: 'pl', href: 'https://tapforwords.app/pl/background/' },
  { hreflang: 'tr', href: 'https://tapforwords.app/tr/background/' },
  { hreflang: 'uk', href: 'https://tapforwords.app/uk/background/' },
  { hreflang: 'ru', href: 'https://tapforwords.app/ru/background/' },
  { hreflang: 'zh-CN', href: 'https://tapforwords.app/zh/background/' },
  { hreflang: 'x-default', href: 'https://tapforwords.app/background/' },
];

export const IMPRESSUM_HREFLANG = [
  { hreflang: 'en', href: 'https://tapforwords.app/legal-notice/' },
  { hreflang: 'de', href: 'https://tapforwords.app/de/legal-notice/' },
  { hreflang: 'fr', href: 'https://tapforwords.app/fr/legal-notice/' },
  { hreflang: 'x-default', href: 'https://tapforwords.app/legal-notice/' },
];

export const PRIVACY_HREFLANG = [
  { hreflang: 'en', href: 'https://tapforwords.app/privacy/' },
  { hreflang: 'de', href: 'https://tapforwords.app/de/privacy/' },
  { hreflang: 'fr', href: 'https://tapforwords.app/fr/privacy/' },
  { hreflang: 'x-default', href: 'https://tapforwords.app/privacy/' },
];
