// @vitest-environment jsdom
// @vitest-environment-options {"url":"https://tapforwords.app/de/write/?von=startbildschirm&fbclid=geheim#Erika","referrer":"https://suche.example/q?wort=Erika"}
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { startAnalytics, trackUmami } from '../umami-track';

/** The tracker from stats.msvg.eu (MIT, as of 14.12.2026); fetch again after an Umami update. */
const TRACKER = readFileSync(resolve(__dirname, 'fixtures/umami-tracker.txt'), 'utf8');

describe('Analytics: requests actually sent', () => {
  it('contain no titles, parameters, fragments or free values', async () => {
    const requests: string[] = [];
    vi.stubGlobal('fetch', async (url: string, init: { body: string }) => {
      expect(url).toBe('https://stats.msvg.eu/api/send');
      requests.push(init.body);
      return { json: async () => ({}) };
    });
    const pause = () => new Promise((ok) => setTimeout(ok, 400));
    document.title = 'Karte von Erika';

    startAnalytics();
    trackUmami('sprechhilfe-app-start', { weg: 'startbildschirm' });
    const script = document.head.querySelector<HTMLScriptElement>('script[data-before-send]')!;
    Object.defineProperty(document, 'currentScript', { configurable: true, value: script });
    new Function(TRACKER)();
    script.onload!(new Event('load'));
    await pause();
    history.pushState({}, '', '/de/write/#schreiben');
    history.pushState({}, '', '/de/pharmacy/?name=Erika');
    await pause();
    const u = (window as unknown as { umami: { track: (n: string, d?: unknown) => Promise<void>; identify: (d: unknown) => Promise<void> } }).umami;
    await u.track('Erika hat Durst', { satz: 'Erika' });
    await u.track('sprechhilfe-gross', { quelle: 'kacheln', app: true, satz: 'Erika' });
    await u.identify({ name: 'Erika' });

    expect(requests.join()).not.toMatch(/Erika|geheim|fbclid|pharmacy|Durst|satz/);
    const sent = requests.map((a) => JSON.parse(a).payload);
    expect(sent.map((p) => [p.name, p.url, p.referrer])).toEqual(
      expect.arrayContaining([
        ['sprechhilfe-app-start', '/de/write/?von=startbildschirm', 'https://suche.example/'],
        [undefined, '/de/write/?von=startbildschirm', 'https://suche.example/'],
        [undefined, '/de/situation/', '/de/write/'],
      ]),
    );
    expect(sent).toHaveLength(3);
  });
});

// A preconnect would contact the server before the script asks whether counting is allowed.
describe.skipIf(!existsSync('dist/index.html'))('Analytics: no connection from the markup', () => {
  it.each(['index.html', 'de/index.html', 'de/privacy/index.html'])('%s', (page) => {
    expect(readFileSync(`dist/${page}`, 'utf8')).not.toMatch(/<(?:link|script|img)[^>]*stats\.msvg\.eu/);
  });
});
