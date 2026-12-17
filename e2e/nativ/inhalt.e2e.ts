import { expect, test } from './hilfen';

test('Lizenzen nennen die Software, nicht eSpeak NG', async ({ page }) => {
  await page.goto('/de/help/licences/');
  await expect(page.getByText('Capacitor Core (MIT)')).toBeVisible();
  await expect(page.getByText('eSpeak NG')).toHaveCount(0);
});

test('die Version ist nur Text', async ({ page }) => {
  await page.goto('/de/help/about/');
  await expect(page.locator('p.sh-info-fuss')).toBeVisible();
  await expect(page.locator('[data-sh-update]')).toHaveCount(0);
});

test('die App bietet keine Installation an', async ({ page }) => {
  await page.goto('/de/help/');
  await expect(page.getByText('App zum Startbildschirm hinzufügen')).toBeHidden();
});
