import { expect, test } from './helpers';

test('Licences name the software, not eSpeak NG', async ({ page }) => {
  await page.goto('/de/help/licences/');
  await expect(page.getByText('Capacitor Core (MIT)')).toBeVisible();
  await expect(page.getByText('eSpeak NG')).toHaveCount(0);
});

test('the version is text only', async ({ page }) => {
  await page.goto('/de/help/about/');
  await expect(page.locator('p.app-info-footer')).toBeVisible();
  await expect(page.locator('[data-app-update]')).toHaveCount(0);
});

test('settings: printing is a group of its own between “Meine Daten” and “Hilfe”', async ({ page }) => {
  await page.goto('/de/help/');
  const groups = page.locator('[data-app-settings]').getByRole('list');
  await expect(groups).toHaveCount(5);
  expect(await groups.evaluateAll((all) => all.map((g) => g.querySelectorAll('a').length))).toEqual([3, 3, 1, 1, 2]);
  await expect(groups.nth(3).getByRole('link')).toHaveText('Tafeln drucken');
  await groups.nth(3).getByRole('link').click();
  await expect(page).toHaveURL(/\/de\/boards\/print\/$/);
});

test('the app offers no installation', async ({ page }) => {
  await page.goto('/de/help/');
  await expect(page.getByText('App zum Startbildschirm hinzufügen')).toBeHidden();
});
