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

export const SPRECHHILFE_UEBER_HREFLANG = [
  { hreflang: 'de', href: 'https://tapforwords.app/ueber/' },
  { hreflang: 'fr', href: 'https://tapforwords.app/fr/a-propos/' },
  { hreflang: 'it', href: 'https://tapforwords.app/it/informazioni/' },
  { hreflang: 'en', href: 'https://tapforwords.app/en/about/' },
  { hreflang: 'sv', href: 'https://tapforwords.app/sv/om/' },
  { hreflang: 'es', href: 'https://tapforwords.app/es/acerca-de/' },
  { hreflang: 'pt', href: 'https://tapforwords.app/pt/sobre/' },
  { hreflang: 'nl', href: 'https://tapforwords.app/nl/over/' },
  { hreflang: 'pl', href: 'https://tapforwords.app/pl/o-aplikacji/' },
  { hreflang: 'x-default', href: 'https://tapforwords.app/ueber/' },
];

export const SPRECHHILFE_KONTAKT_HREFLANG = [
  { hreflang: 'de', href: 'https://tapforwords.app/kontakt/' },
  { hreflang: 'fr', href: 'https://tapforwords.app/fr/contact/' },
  { hreflang: 'it', href: 'https://tapforwords.app/it/contatto/' },
  { hreflang: 'en', href: 'https://tapforwords.app/en/contact/' },
  { hreflang: 'sv', href: 'https://tapforwords.app/sv/kontakt/' },
  { hreflang: 'es', href: 'https://tapforwords.app/es/contacto/' },
  { hreflang: 'pt', href: 'https://tapforwords.app/pt/contato/' },
  { hreflang: 'nl', href: 'https://tapforwords.app/nl/contact/' },
  { hreflang: 'pl', href: 'https://tapforwords.app/pl/kontakt/' },
  { hreflang: 'x-default', href: 'https://tapforwords.app/kontakt/' },
];

export const SPRECHHILFE_HINTERGRUND_HREFLANG = [
  { hreflang: 'de', href: 'https://tapforwords.app/hintergrund/' },
  { hreflang: 'fr', href: 'https://tapforwords.app/fr/contexte/' },
  { hreflang: 'en', href: 'https://tapforwords.app/en/background/' },
  { hreflang: 'x-default', href: 'https://tapforwords.app/hintergrund/' },
];

export const IMPRESSUM_HREFLANG = [
  { hreflang: 'de', href: 'https://tapforwords.app/impressum/' },
  { hreflang: 'en', href: 'https://tapforwords.app/en/legal-notice/' },
  { hreflang: 'x-default', href: 'https://tapforwords.app/impressum/' },
];

export const DATENSCHUTZ_HREFLANG = [
  { hreflang: 'de', href: 'https://tapforwords.app/datenschutz/' },
  { hreflang: 'en', href: 'https://tapforwords.app/en/privacy/' },
  { hreflang: 'x-default', href: 'https://tapforwords.app/datenschutz/' },
];
