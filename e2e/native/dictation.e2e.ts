import type { Page } from '@playwright/test';
import { dictationOf } from '../helpers';
import { calls, expect, fail, send, test } from './helpers';

const FIELD = '#app-writefield';
const offers = (page: Page, state: string) => page.addInitScript((s) => void ((window as unknown as { dictation: string }).dictation = s), state);
const session = async (page: Page) => String((await calls(page, 'Dictation')).filter((c) => c.method === 'start').at(-1)!.optionen.sessionId);
const report = async (page: Page, data: object) => send(page, 'Dictation', 'dictation', { sessionId: await session(page), ...data });

for (const plattformName of ['ios', 'android'] as const) {
  test.describe(plattformName, () => {
    test.use({ plattformName });

    test('dictation runs through the plugin of the device, from the first words to the field', async ({ page }) => {
      await offers(page, 'available');
      await page.goto('/de/write/');
      const strip = dictationOf(page, FIELD);
      await strip.locator('[data-dictation-toggle]').click();
      await expect.poll(async () => (await calls(page, 'Dictation')).map((c) => c.method)).toContain('start');
      expect((await calls(page, 'Dictation')).find((c) => c.method === 'start')!.optionen.locale).toBe('de-DE');
      await report(page, { kind: 'started' });
      await report(page, { kind: 'partial', text: 'Ich brauche' });
      await expect(strip.locator('[data-dictation-partial]')).toHaveText('Ich brauche');
      await expect(page.locator(FIELD)).toHaveValue('');
      await page.waitForTimeout(850);
      await strip.locator('[data-dictation-toggle]').click();
      await expect.poll(async () => (await calls(page, 'Dictation')).map((c) => c.method)).toContain('stop');
      await report(page, { kind: 'final', text: 'Ich brauche Wasser' });
      await report(page, { kind: 'ended' });
      await expect(page.locator(FIELD)).toHaveValue('Ich brauche Wasser');
    });

    test('without recognition on the device there is no button', async ({ page }) => {
      await page.goto('/de/write/');
      await expect.poll(async () => (await calls(page, 'Dictation')).length).toBeGreaterThan(0);
      await expect(page.locator('[data-dictation]:visible')).toHaveCount(0);
    });

    test('a refused microphone is explained, the text stays', async ({ page }) => {
      await offers(page, 'permission-denied');
      await page.goto('/de/write/');
      await page.locator(FIELD).fill('Tee');
      await fail(page, 'Dictation.start', 'denied');
      await dictationOf(page, FIELD).locator('[data-dictation-toggle]').click();
      await expect(dictationOf(page, FIELD)).toHaveAttribute('data-state', 'error');
      await expect(dictationOf(page, FIELD).locator('[data-dictation-message]')).toContainText('Mikrofon');
      await expect(page.locator(FIELD)).toHaveValue('Tee');
    });
  });
}
