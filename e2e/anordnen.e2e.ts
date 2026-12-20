import type { Page } from '@playwright/test';
import { test, expect } from './hilfen';

const reihenfolge = (page: Page) =>
  page.evaluate(() => [...document.querySelectorAll<HTMLElement>('[data-sh-start] [data-sh-kacheln] > li[data-sh-id]:not([data-sh-ausgeblendet])')].map((li) => li.dataset.shId ?? ''));

const kachel = (page: Page, id: string) => page.locator(`[data-sh-kacheln] > li[data-sh-id="${id}"] .sh-kachel`);

/** Die Großansicht nimmt Tipps in den ersten Momenten nicht an, damit der Tipp auf die Kachel nicht durchschlägt. */
async function oeffneBlatt(page: Page, id: string) {
  await kachel(page, id).click();
  await expect(page.locator('dialog.sh-gross[open]')).toBeVisible();
  await page.waitForTimeout(700);
  await page.locator('[data-sh-gross-bearbeiten]').click();
  await expect(page.locator('dialog.sh-blatt[open]')).toBeVisible();
}

async function oeffneAusEinstellungen(page: Page) {
  await page.goto('/de/help/board/');
  await page.getByRole('link', { name: 'Kacheln anordnen' }).click();
  await expect(page.locator('[data-sprechhilfe]')).toHaveAttribute('data-sh-modus', 'anordnen');
}

test('Tausch von Seite 3 mit Seite 1 ändert nur zwei Plätze und bleibt nach dem Neuladen', async ({ page }) => {
  await page.goto('/de/');
  const vorher = await reihenfolge(page);
  expect(vorher).toHaveLength(18);
  const [a, b] = [vorher[0], vorher[12]];

  await oeffneAusEinstellungen(page);
  await kachel(page, a).click();
  await page.locator('[data-sh-seite="1"]').click();
  await page.locator('[data-sh-seite="1"]').click();
  await kachel(page, b).click();
  await page.locator('[data-sh-anordnen-tauschen]').click();

  const erwartet = vorher.map((k) => (k === a ? b : k === b ? a : k));
  expect(await reihenfolge(page)).toEqual(erwartet);
  await page.reload();
  expect(await reihenfolge(page)).toEqual(erwartet);
  await page.goto('/de/');
  expect(await reihenfolge(page)).toEqual(erwartet);
});

test('Zurück im Anordnen-Modus lädt die Tafel nicht neu', async ({ page }) => {
  await page.goto('/de/');
  await page.evaluate(() => ((window as unknown as { __marke: number }).__marke = 1));
  await oeffneBlatt(page, 'hilfe');
  await page.locator('[data-sh-position]').click();
  await expect(page.locator('[data-sprechhilfe]')).toHaveAttribute('data-sh-modus', 'anordnen');
  await page.goBack();
  await expect(page.locator('[data-sprechhilfe]')).not.toHaveAttribute('data-sh-modus', 'anordnen');
  expect(await page.evaluate(() => (window as unknown as { __marke?: number }).__marke)).toBe(1);
});

test('Aus dem Blatt: Startkachel ist vorgewählt, Tausch endet im Modus und hebt die Kachel am neuen Platz hervor', async ({ page }) => {
  await page.goto('/de/');
  await oeffneBlatt(page, 'hilfe');
  await page.locator('[data-sh-position]').click();
  await expect(kachel(page, 'hilfe')).toHaveAttribute('aria-pressed', 'true');
  await kachel(page, 'toilette').click();
  await page.locator('[data-sh-anordnen-tauschen]').click();
  await expect(page.locator('[data-sprechhilfe]')).not.toHaveAttribute('data-sh-modus', 'anordnen');
  const r = await reihenfolge(page);
  expect(r.indexOf('hilfe')).toBe(1);
  expect(r.indexOf('toilette')).toBe(0);
});

test('Nur mit der Tastatur: wählen, tauschen, Fertig', async ({ page }) => {
  await oeffneAusEinstellungen(page);
  await kachel(page, 'hilfe').focus();
  await page.keyboard.press('Enter');
  await kachel(page, 'durst').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-sh-anordnen-tauschen]')).toBeFocused();
  await page.keyboard.press('Enter');
  const r = await reihenfolge(page);
  expect(r.indexOf('durst')).toBe(0);
  await page.getByRole('button', { name: 'Fertig' }).click();
  await expect(page.locator('[data-sprechhilfe]')).not.toHaveAttribute('data-sh-modus', 'anordnen');
});
