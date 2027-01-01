// @vitest-environment jsdom
// @vitest-environment-options {"url":"https://tapforwords.app/de/?von=desktop&utm_source=partner&utm_medium=print&utm_campaign=distribution","referrer":"https://klinik-beispiel.example/app"}
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, it, vi } from 'vitest';
import { startAnalytics, trackUmami } from '../umami-track';

const TRACKER = readFileSync(resolve(__dirname, 'fixtures/umami-tracker.txt'), 'utf8');

it('a partner link tells how it was passed on, once, and never by whom', async () => {
  const requests: string[] = [];
  vi.stubGlobal('fetch', async (_: string, init: { body: string }) => {
    requests.push(init.body);
    return { json: async () => ({}) };
  });
  const pause = () => new Promise((ok) => setTimeout(ok, 400));
  Object.assign(window, { tfwPartner: { id: 'klinik-beispiel' } });
  startAnalytics();
  expect(location.href).toBe('https://tapforwords.app/de/?von=desktop');
  trackUmami('sprechhilfe-app-start', { weg: 'startbildschirm' });
  const script = document.head.querySelector<HTMLScriptElement>('script[data-before-send]')!;
  Object.defineProperty(document, 'currentScript', { configurable: true, value: script });
  new Function(TRACKER)();
  script.onload!(new Event('load'));
  await pause();
  history.pushState({}, '', '/de/write/');
  await pause();
  expect(requests.join()).not.toMatch(/klinik/);
  const sent = requests.map((r) => JSON.parse(r).payload);
  expect(sent.filter((p) => p.name === undefined).map((p) => [p.url, p.referrer])).toEqual([['/de/?von=desktop&utm_source=partner&utm_medium=print&utm_campaign=distribution', ''], ['/de/write/', expect.stringMatching(/^\/de\//)]]);
  expect(sent.filter((p) => p.name).every((p) => p.referrer === '' && !p.url.includes('utm_'))).toBe(true);
});
