/** The build with the preview experiment “Read” (`npm run build:read`), served beside the others. */
import type { Page } from '@playwright/test';
import { test as base } from '../helpers';
import { readPort } from '../ports';

export { expect, spoken } from '../helpers';

export const test = base.extend({
  // Playwright requires an object pattern here, even without dependencies.
  // eslint-disable-next-line no-empty-pattern
  baseURL: async ({}, use, info) => use(`http://localhost:${readPort(info.parallelIndex)}`),
});

export const LETTER = 'Einladung\n\nLiebe Frau Beispiel,\nwir treffen uns am 14. März um 14 Uhr.\n\nBitte bringen Sie keine Geschenke mit. Der Eintritt kostet 3,50 €.';

/** Opens “Lesen” and puts a typed text on the screen. */
export async function typed(page: Page, text = LETTER, path = '/de/read/'): Promise<void> {
  await page.goto(path);
  await page.locator('[data-app-read-paste]').click();
  await page.locator('[data-app-read-field]').fill(text);
  await page.locator('[data-app-read-done]').click();
}

export const view = (page: Page) => page.locator('[data-app-read]').getAttribute('data-view');
