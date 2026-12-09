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
  { hreflang: 'de', href: 'https://tapforwords.app/ueber-die-sprechhilfe/' },
  { hreflang: 'fr', href: 'https://tapforwords.app/fr/a-propos-aide-a-la-communication/' },
  { hreflang: 'it', href: 'https://tapforwords.app/it/informazioni-aiuto-alla-comunicazione/' },
  { hreflang: 'en', href: 'https://tapforwords.app/en/about-the-communication-aid/' },
  { hreflang: 'sv', href: 'https://tapforwords.app/sv/om-samtalsstod/' },
  { hreflang: 'es', href: 'https://tapforwords.app/es/sobre-ayuda-para-hablar/' },
  { hreflang: 'pt', href: 'https://tapforwords.app/pt/sobre-ajuda-para-falar/' },
  { hreflang: 'nl', href: 'https://tapforwords.app/nl/over-praathulp/' },
  { hreflang: 'pl', href: 'https://tapforwords.app/pl/o-pomocy-w-mowieniu/' },
  { hreflang: 'x-default', href: 'https://tapforwords.app/ueber-die-sprechhilfe/' },
];

export const SPRECHHILFE_KONTAKT_HREFLANG = [
  { hreflang: 'de', href: 'https://tapforwords.app/sprechhilfe-kontakt/' },
  { hreflang: 'fr', href: 'https://tapforwords.app/fr/aide-a-la-communication-contact/' },
  { hreflang: 'it', href: 'https://tapforwords.app/it/contatto-aiuto-alla-comunicazione/' },
  { hreflang: 'en', href: 'https://tapforwords.app/en/communication-aid-contact/' },
  { hreflang: 'sv', href: 'https://tapforwords.app/sv/kontakt-samtalsstod/' },
  { hreflang: 'es', href: 'https://tapforwords.app/es/contacto-ayuda-para-hablar/' },
  { hreflang: 'pt', href: 'https://tapforwords.app/pt/contato-ajuda-para-falar/' },
  { hreflang: 'nl', href: 'https://tapforwords.app/nl/contact-praathulp/' },
  { hreflang: 'pl', href: 'https://tapforwords.app/pl/kontakt-pomoc-w-mowieniu/' },
  { hreflang: 'x-default', href: 'https://tapforwords.app/sprechhilfe-kontakt/' },
];

export const SPRECHHILFE_HINTERGRUND_HREFLANG = [
  { hreflang: 'de', href: 'https://tapforwords.app/sprechhilfe-hintergrund/' },
  { hreflang: 'fr', href: 'https://tapforwords.app/fr/aide-a-la-communication-contexte/' },
  { hreflang: 'en', href: 'https://tapforwords.app/en/communication-aid-background/' },
  { hreflang: 'x-default', href: 'https://tapforwords.app/sprechhilfe-hintergrund/' },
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
