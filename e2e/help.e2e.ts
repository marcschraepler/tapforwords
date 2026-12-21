import { test, expect } from './helpers';
import type { Page } from '@playwright/test';

const titel = (page: Page) => page.locator('h1').first();
const eintrag = (page: Page, href: string) => page.locator(`.sh-wege a[href="${href}"]`);
const rahmen = (page: Page) => page.evaluate(() => getComputedStyle(document.activeElement!).outlineStyle);

test.describe('Help: paths and back', () => {
  test.use({ hasTouch: true });

  test('open a topic, go back: focus on the entry, without a ring when using a finger', async ({ page }) => {
    await page.goto('/de/help/');
    await eintrag(page, '/de/help/guide/').click();
    await eintrag(page, '/de/help/family/').click();
    await expect(titel(page)).toHaveText('Für Angehörige');
    await page.locator('.sh-zurueck').click();
    await expect(page).toHaveURL(/\/de\/help\/guide\/$/);
    await expect(eintrag(page, '/de/help/family/')).toBeFocused();
    expect(await rahmen(page)).toBe('none');
    // As soon as a key is pressed, the ring is back.
    await page.keyboard.press('Shift');
    expect(await rahmen(page)).not.toBe('none');
    await page.locator('.sh-zurueck').click();
    await expect(page).toHaveURL(/\/de\/help\/$/);
    await expect(eintrag(page, '/de/help/guide/')).toBeFocused();
  });

  test('the browser’s „Zurück“ goes back step by step', async ({ page }) => {
    await page.goto('/de/help/');
    await eintrag(page, '/de/help/guide/').click();
    await eintrag(page, '/de/help/guide-write/').click();
    await expect(page).toHaveURL(/\/guide-write\/$/);
    await page.goBack();
    await expect(page).toHaveURL(/\/de\/help\/guide\/$/);
    await page.goBack();
    await expect(page).toHaveURL(/\/de\/help\/$/);
  });

  test('„Kein Ton?“ leads back to where you came from', async ({ page }) => {
    await page.goto('/de/help/guide/');
    await eintrag(page, '/de/help/sound-help/').click();
    await page.locator('.sh-zurueck').click();
    await expect(page).toHaveURL(/\/de\/help\/guide\/$/);

    await page.goto('/de/help/sound/');
    await page.locator('a[href="/de/help/sound-help/"]').click();
    await expect(titel(page)).toHaveText('Kein Ton?');
    await page.locator('.sh-zurueck').click();
    await expect(page).toHaveURL(/\/de\/help\/sound\/$/);
  });
});

const AGENTEN = {
  iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
  android: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Mobile Safari/537.36',
  computer: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36',
};

for (const [geraet, userAgent] of Object.entries(AGENTEN)) {
  test.describe(`Install app: ${geraet}`, () => {
    test.use({ userAgent });
    test('shows exactly the matching way', async ({ page }) => {
      await page.goto('/de/help/install/');
      await expect(page.locator(`[data-sh-install-weg="${geraet}"]`)).toBeVisible();
      await expect(page.locator('[data-sh-install-weg]:visible')).toHaveCount(1);
      await expect(page.locator('[data-sh-install-ersatz]')).toBeHidden();
      await expect(page.locator('[data-sh-install-fertig]')).toBeHidden();
    });
  });
}

test('Installed web app: no entry under „Hilfe“, the page only says that the app is there', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }));
  await page.goto('/de/help/guide/');
  await expect(eintrag(page, '/de/help/family/')).toBeVisible();
  await expect(eintrag(page, '/de/help/install/')).toBeHidden();
  await page.goto('/de/help/install/');
  await expect(page.getByText('Tap for Words ist bereits installiert.')).toBeVisible();
  await expect(page.locator('main ol:visible')).toHaveCount(0);
});
