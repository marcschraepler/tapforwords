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
  { hreflang: 'en', href: 'https://tapforwords.app/en/about-the-communication-aid/' },
  { hreflang: 'x-default', href: 'https://tapforwords.app/ueber-die-sprechhilfe/' },
];

export const SPRECHHILFE_HINTERGRUND_HREFLANG = [
  { hreflang: 'de', href: 'https://tapforwords.app/sprechhilfe-hintergrund/' },
  { hreflang: 'fr', href: 'https://tapforwords.app/fr/aide-a-la-communication-contexte/' },
  { hreflang: 'en', href: 'https://tapforwords.app/en/communication-aid-background/' },
  { hreflang: 'x-default', href: 'https://tapforwords.app/sprechhilfe-hintergrund/' },
];
