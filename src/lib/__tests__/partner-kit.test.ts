// @vitest-environment jsdom
import { strFromU8, unzipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { adminData } from '../../admin/data';
import { embed, kitFile, sharingText } from '../../admin/kit';
import { LANGUAGES } from '../bases';
import { CHANNELS, campaignOf, takeCampaign, type Channel } from '../campaign';
import { partnerLink } from '../partners';

const ORIGIN = 'https://tapforwords.app';
const { kit, languages } = adminData();
const channels = Object.keys(CHANNELS) as Channel[];

describe('The way a link was passed on', () => {
  it('is the same for every partner and comes off again completely', () => {
    for (const channel of channels) {
      const link = partnerLink(ORIGIN, 'de', 'organisation', '', channel);
      expect(link).toBe(`${ORIGIN}/de/?partner=organisation&utm_source=partner&utm_medium=${CHANNELS[channel]}&utm_campaign=distribution`);
      expect(takeCampaign(link)).toEqual({ campaign: campaignOf(channel), address: '/de/?partner=organisation' });
    }
  });
  it('is dropped when anything in it is not ours, and other campaigns stay', () => {
    for (const q of ['utm_source=partner', 'utm_source=partner&utm_medium=clinic-x&utm_campaign=distribution', 'utm_source=partner&utm_medium=print&utm_campaign=distribution&utm_content=clinic', 'utm_source=partner&utm_source=clinic&utm_medium=print&utm_campaign=distribution']) expect(takeCampaign(`${ORIGIN}/?${q}&von=desktop#a`), q).toEqual({ campaign: '', address: '/?von=desktop#a' });
    for (const q of ['', '?partner=x', '?utm_source=qr&utm_medium=praesentation&utm_campaign=tapforwords']) expect(takeCampaign(`${ORIGIN}/${q}`)).toBeNull();
  });
});

describe('The sharing kit', () => {
  it('has every text in every language, short enough for its place', () => {
    for (const l of LANGUAGES) {
      for (const channel of channels) expect(kit[l].text[channel], `${l} ${channel}`).toMatch(/^.*Tap for Words.*[.。]$/);
      for (const text of [kit[l].title, ...Object.values(kit[l].text)]) expect(text, l).not.toMatch(/\u00ad|undefined|\.\.|[<>]/);
      expect(kit[l].text.social.length, l).toBeLessThanOrEqual(280);
      expect(new Set([kit[l].text.website, kit[l].text.newsletter, kit[l].text.social]).size).toBe(3);
    }
  });
  it('offers a plain link for websites', () => {
    const html = embed({ ...kit.en, lead: 'a "b" <c>' }, 'en', partnerLink(ORIGIN, 'en', 'x', '', 'website'));
    expect(html).not.toMatch(/<(script|iframe|img)|https?:\/\/(?!tapforwords\.app)/);
    const box = document.createElement('div');
    box.innerHTML = html;
    expect(box.querySelector('a')!.href).toBe(partnerLink(ORIGIN, 'en', 'x', '', 'website'));
    expect(box.textContent).toBe('Tap for Words: a "b" <c>');
  });
  it('packs everything into one file, each piece with its own channel', () => {
    for (const { id: language, base, card } of languages) {
      const files = unzipSync(kitFile({ origin: ORIGIN, id: 'x', name: 'Ä & B', language, texts: kit[language], card: card.slice(base.length), board: 'hospital', sheet: '<p>', icon: new Uint8Array([1]), code: new Uint8Array([2]), boardCode: new Uint8Array([3]), preview: false }));
      expect(Object.keys(files).sort()).toEqual(['README.txt', 'qr-code-communication-board.png', 'qr-code.png', 'sharing-sheet.html', 'tap-for-words.svg', 'texts/newsletter.txt', 'texts/personal.txt', 'texts/social.txt', 'texts/website.txt', 'website-link.html']);
      for (const channel of ['website', 'newsletter', 'social', 'personal'] as const) expect(strFromU8(files[`texts/${channel}.txt`]!)).toBe(`${sharingText(kit[language], channel, partnerLink(ORIGIN, language, 'x', '', channel))}\n`);
      const readme = strFromU8(files['README.txt']!);
      expect(readme).toContain('Ä & B');
      expect(readme).not.toContain('PREVIEW');
      for (const channel of channels) expect(readme).toContain(partnerLink(ORIGIN, language, 'x', '', channel));
    }
  });
});
