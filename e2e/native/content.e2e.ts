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

test('the app offers no installation', async ({ page }) => {
  await page.goto('/de/help/');
  await expect(page.getByText('App zum Startbildschirm hinzufügen')).toBeHidden();
});
