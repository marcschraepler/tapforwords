import { expect, send, test } from './helpers';

test('backlink shows the word, also twice in a row', async ({ page }) => {
  await page.goto('/de/');
  await send(page, 'App', 'appUrlOpen', { url: 'https://tapforwords.app/app/de/write/#wort=Apfel' });
  await expect(page).toHaveURL(/\/de\/write\//);
  await expect(page.getByText('Apfel').first()).toBeVisible();
  await send(page, 'App', 'appUrlOpen', { url: 'https://tapforwords.app/app/de/write/#wort=Birne' });
  await expect(page.getByText('Birne').first()).toBeVisible();
});

for (const [width, height] of [
  [390, 844],
  [1024, 1366],
] as const) {
  test(`double font size at ${width} px: no sideways scrolling`, async ({ page }) => {
    await page.setViewportSize({ width: width, height: height });
    for (const path of ['/de/', '/pl/', '/de/write/', '/pl/write/', '/de/my-card/', '/pl/help/']) {
      await page.goto(path);
      await page.evaluate(() => void (document.documentElement.style.fontSize = '200%'));
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), path).toBeLessThanOrEqual(0);
    }
  });
}
