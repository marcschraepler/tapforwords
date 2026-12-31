/** Helpers for the tests of “Lesen” / “Read”. */
import type { Page } from '@playwright/test';

export { expect, spoken, test } from '../helpers';

export const LETTER = 'Einladung\n\nLiebe Frau Beispiel,\nwir treffen uns am 14. März um 14 Uhr.\n\nBitte bringen Sie keine Geschenke mit. Der Eintritt kostet 3,50 €.';

/** Opens “Lesen” and puts a typed text on the screen. */
export async function typed(page: Page, text = LETTER, path = '/de/read/'): Promise<void> {
  await page.goto(path);
  await page.locator('[data-app-read-paste]').click();
  await page.locator('[data-app-read-field]').fill(text);
  await page.locator('[data-app-read-done]').click();
}

export const view = (page: Page) => page.locator('[data-app-read]').getAttribute('data-view');
