import { expect, sende, test } from './hilfen';

test('Rücklink zeigt das Wort, auch zweimal nacheinander', async ({ page }) => {
  await page.goto('/de/');
  await sende(page, 'App', 'appUrlOpen', { url: 'https://tapforwords.app/app/de/write/#wort=Apfel' });
  await expect(page).toHaveURL(/\/de\/write\//);
  await expect(page.getByText('Apfel').first()).toBeVisible();
  await sende(page, 'App', 'appUrlOpen', { url: 'https://tapforwords.app/app/de/write/#wort=Birne' });
  await expect(page.getByText('Birne').first()).toBeVisible();
});

for (const [breite, hoehe] of [
  [390, 844],
  [1024, 1366],
] as const) {
  test(`doppelte Schriftgröße bei ${breite} px: kein seitliches Schieben`, async ({ page }) => {
    await page.setViewportSize({ width: breite, height: hoehe });
    for (const pfad of ['/de/', '/pl/', '/de/write/', '/pl/write/', '/de/my-card/', '/pl/help/']) {
      await page.goto(pfad);
      await page.evaluate(() => void (document.documentElement.style.fontSize = '200%'));
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), pfad).toBeLessThanOrEqual(0);
    }
  });
}
