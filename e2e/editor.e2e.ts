import { test, expect, spoken, close, pageUntil, newTile, done, PNG } from './helpers';
import type { Page } from '@playwright/test';

const sheet = (page: Page) => page.locator('dialog[data-sh-blatt][open]');
const photos = (page: Page) => page.locator('[data-sh-kacheln] > li[data-sh-eigen="foto"]');

async function choosePhoto(page: Page): Promise<void> {
  await page.locator('[data-sh-bild-hinzu]').click();
  const [choice] = await Promise.all([page.waitForEvent('filechooser'), page.locator('[data-sh-foto-neu]').click()]);
  await choice.setFiles(PNG);
  await expect(page.locator('[data-sh-aktuelles-bild] img')).toBeVisible();
}

test('New tile opens without keyboard; listen and save are locked without text, without a message', async ({ page }) => {
  await page.goto('/de/');
  await newTile(page);
  await expect(sheet(page)).toBeVisible();
  expect(await page.evaluate(() => document.activeElement?.id)).not.toBe('sh-neuer-satz');
  await expect(page.locator('[data-sh-symbol]:visible')).toHaveCount(0);
  const listen = page.locator('[data-sh-anhoeren]');
  await expect(listen).toHaveAttribute('aria-disabled', 'true');
  await expect(page.locator('[data-sh-speichern]')).toHaveAttribute('aria-disabled', 'true');
  const top = await sheet(page).evaluate((d) => d.scrollTop);
  // Otherwise Playwright waits until the locked button is free; the tap should go nowhere though.
  await expect(listen).toBeInViewport();
  await listen.click({ force: true });
  await expect(page.locator('[data-sh-fehler]')).toBeHidden();
  expect(await sheet(page).evaluate((d) => d.scrollTop)).toBe(top);
  expect(await spoken(page)).toEqual([]);
  await page.locator('#sh-neuer-satz').fill('Ich brauche meine Brille.');
  await listen.click();
  await expect.poll(() => spoken(page)).toEqual(['Ich brauche meine Brille.']);
});

test('Tile with photo only: saved without text, present after reload, shown large and silent', async ({ page }) => {
  await page.goto('/de/');
  await newTile(page);
  await choosePhoto(page);
  await expect(page.locator('[data-sh-bild-hinzu]')).toBeHidden();
  await expect(page.locator('[data-sh-anhoeren]')).toHaveAttribute('aria-disabled', 'true');
  await expect(page.locator('[data-sh-speichern]')).toHaveAttribute('aria-disabled', 'false');
  await page.locator('[data-sh-speichern]').click();
  await expect(photos(page)).toHaveCount(1);
  await done(page);
  await page.reload();
  await pageUntil(page, '[data-sh-kacheln] > li[data-sh-eigen="foto"] .sh-kachel');
  const tile = photos(page).locator('.sh-kachel');
  await expect(tile).toHaveAttribute('aria-label', 'Foto zeigen');
  await expect(tile.locator('.sh-fototext')).toHaveCount(0);
  await tile.click();
  await expect(page.locator('[data-sh-gross-bild]')).toBeVisible();
  await page.waitForTimeout(300);
  expect(await spoken(page)).toEqual([]);
  await close(page);
});

for (const language of ['de', 'pl'] as const) {
  for (const colour of ['light', 'dark'] as const) {
    test(`Editor ${language} ${colour} 320×568: nothing overflows, save stays visible`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: colour });
      await page.setViewportSize({ width: 320, height: 568 });
      await page.goto(`/${language}/`);
      await newTile(page);
      const check = async () => {
        expect(await sheet(page).evaluate((d) => d.scrollWidth - d.clientWidth)).toBeLessThanOrEqual(0);
      };
      await check();
      await expect(page.locator('[data-sh-speichern]')).toBeInViewport();
      await page.locator('[data-sh-bild-hinzu]').click();
      await check();
      await page.locator('[data-sh-symbol-wahl]').click();
      await check();
      await page.locator('[data-sh-symbol]:visible').first().click();
      await expect(page.locator('[data-sh-bild-vorschau]')).toBeVisible();
      await check();
      await expect(page.locator('[data-sh-speichern]')).toBeInViewport();
      await expect(page.locator('[data-sh-speichern]')).toHaveAttribute('aria-disabled', 'false');
    });
  }
}

test('Confirmation lies above the editor; Escape and a tap outside discard nothing', async ({ page }) => {
  await page.goto('/de/');
  await newTile(page);
  const alarm = page.getByRole('alertdialog');
  await page.locator('#sh-neuer-satz').fill('Toilette');
  await page.locator('[data-sh-blatt-zu]').click();
  await expect(alarm).toBeVisible();
  await expect(alarm).toHaveAccessibleName('Kachel verwerfen?');
  await expect(alarm).toHaveAccessibleDescription('Ihre Änderungen werden nicht gespeichert.');
  await expect(page.getByRole('button', { name: 'Weiter bearbeiten' })).toBeFocused();
  // The editor behind is locked: focus does not get in, not even with Tab.
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement?.closest('[data-sh-blatt]') === null)).toBe(true);
  }
  await page.mouse.click(5, 5);
  await expect(alarm).toBeVisible();
  // Repeated: Chrome may close without asking the second time; the draft must still remain.
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press('Escape');
    await expect(sheet(page)).toBeVisible();
  }
  await expect(page.locator('#sh-neuer-satz')).toHaveValue('Toilette');
  if (!(await alarm.isVisible())) await page.locator('[data-sh-blatt-zu]').click();
  await page.waitForTimeout(600);
  await page.locator('[data-sh-alarm-ja]').click();
  await expect(sheet(page)).toHaveCount(0);
  await expect(alarm).toBeHidden();
});
