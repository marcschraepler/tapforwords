/** How a link of a partner was passed on. The same three values for every partner, so the statistics never learn which one it was (docs/product-analytics.md). */
export const CHANNELS = { website: 'referral', newsletter: 'email', print: 'print', social: 'social', personal: 'direct_share' } as const;
export type Channel = keyof typeof CHANNELS;

const SOURCE = 'partner';
export const campaignOf = (channel: Channel) => `utm_source=${SOURCE}&utm_medium=${CHANNELS[channel]}&utm_campaign=distribution`;
const KNOWN = new Set<string>(Object.keys(CHANNELS).map((c) => campaignOf(c as Channel)));

/**
 * Takes the campaign of a partner link out of an address. `null` if it has none; `campaign` is empty if anything in it is not exactly one of
 * ours. Other campaigns, such as the one of our own QR codes, stay where they are.
 */
export function takeCampaign(address: string): { campaign: string; address: string } | null {
  const url = new URL(address);
  if (!url.searchParams.getAll('utm_source').includes(SOURCE)) return null;
  const all = [...url.searchParams].filter(([name]) => name.startsWith('utm_'));
  const value = (name: string) => url.searchParams.get(name);
  const text = `utm_source=${value('utm_source')}&utm_medium=${value('utm_medium')}&utm_campaign=${value('utm_campaign')}`;
  for (const [name] of all) url.searchParams.delete(name);
  return { campaign: all.length === 3 && KNOWN.has(text) ? text : '', address: url.pathname + url.search + url.hash };
}
