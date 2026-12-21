import { test, expect } from './hilfen';
import type { Page } from '@playwright/test';

const titel = (page: Page) => page.locator('h1').first();
const eintrag = (page: Page, href: string) => page.locator(`.sh-wege a[href="${href}"]`);
const rahmen = (page: Page) => page.evaluate(() => getComputedStyle(document.activeElement!).outlineStyle);

test.describe('Hilfe: Wege und Zurück', () => {
  test.use({ hasTouch: true });

  test('Thema öffnen, zurück: Fokus auf dem Eintrag, per Finger ohne Rahmen', async ({ page }) => {
    await page.goto('/de/help/');
    await eintrag(page, '/de/help/guide/').click();
    await eintrag(page, '/de/help/family/').click();
    await expect(titel(page)).toHaveText('Für Angehörige');
    await page.locator('.sh-zurueck').click();
    await expect(page).toHaveURL(/\/de\/help\/guide\/$/);
    await expect(eintrag(page, '/de/help/family/')).toBeFocused();
    expect(await rahmen(page)).toBe('none');
    // Sobald eine Taste fällt, ist der Rahmen wieder da.
    await page.keyboard.press('Shift');
    expect(await rahmen(page)).not.toBe('none');
    await page.locator('.sh-zurueck').click();
    await expect(page).toHaveURL(/\/de\/help\/$/);
    await expect(eintrag(page, '/de/help/guide/')).toBeFocused();
  });

  test('„Zurück“ des Browsers führt Stufe für Stufe', async ({ page }) => {
    await page.goto('/de/help/');
    await eintrag(page, '/de/help/guide/').click();
    await eintrag(page, '/de/help/guide-write/').click();
    await expect(page).toHaveURL(/\/guide-write\/$/);
    await page.goBack();
    await expect(page).toHaveURL(/\/de\/help\/guide\/$/);
    await page.goBack();
    await expect(page).toHaveURL(/\/de\/help\/$/);
  });

  test('„Kein Ton?“ führt dorthin zurück, woher man kam', async ({ page }) => {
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
  test.describe(`App installieren: ${geraet}`, () => {
    test.use({ userAgent });
    test('zeigt genau den passenden Weg', async ({ page }) => {
      await page.goto('/de/help/install/');
      await expect(page.locator(`[data-sh-install-weg="${geraet}"]`)).toBeVisible();
      await expect(page.locator('[data-sh-install-weg]:visible')).toHaveCount(1);
      await expect(page.locator('[data-sh-install-ersatz]')).toBeHidden();
      await expect(page.locator('[data-sh-install-fertig]')).toBeHidden();
    });
  });
}

test('Installierte Web-App: kein Eintrag in „Hilfe“, die Seite nennt nur, dass die App da ist', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }));
  await page.goto('/de/help/guide/');
  await expect(eintrag(page, '/de/help/family/')).toBeVisible();
  await expect(eintrag(page, '/de/help/install/')).toBeHidden();
  await page.goto('/de/help/install/');
  await expect(page.getByText('Tap for Words ist bereits installiert.')).toBeVisible();
  await expect(page.locator('main ol:visible')).toHaveCount(0);
});
