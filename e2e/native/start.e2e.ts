import { expect, test } from './helpers';
import { LANGUAGES, APP_BASES } from '../../src/lib/bases';
import { FIRST_USE_TEXTS } from '../../src/lib/first-use-texts';
import { readingTexts } from '../../src/lib/reading-texts';

const BASES = ['/', '/de/', '/fr/', '/it/', '/sv/', '/es/', '/pt/', '/nl/', '/pl/', '/tr/', '/uk/', '/ru/', '/zh/'];

for (const base of BASES) {
  test(`Start page ${base}: a tile shows the sentence large`, async ({ page }) => {
    await page.goto(base);
    await page.locator('[data-sentence]:visible').first().click();
    await expect(page.locator('[data-app-large]')).toBeVisible();
    await expect(page.locator('[data-app-large-text]')).not.toBeEmpty();
  });
}

test('a saved language leads there on start', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('sh_lang', 'fr');
    // The start page's redirect skips automated browsers.
    Object.defineProperty(navigator, 'webdriver', { configurable: true, get: () => false });
  });
  await page.goto('/');
  await expect(page).toHaveURL(/\/fr\/$/);
});

test('Android: the system font size scales the whole page', async ({ page }) => {
  await page.addInitScript(() => Object.assign(window, { TfwFont: { factor: () => 2 } }));
  await page.goto('/de/');
  await expect(page.locator('html')).toHaveClass(/app-large-font/);
  expect(await page.locator('html').evaluate((e) => e.style.fontSize)).toBe('200%');
});

test('“Larger text” comes on top of the system font size and leaves the board alone', async ({ page }) => {
  await page.addInitScript(() => Object.assign(window, { TfwFont: { factor: () => 1.2 } }));
  const size = () => page.locator('html').evaluate((e) => e.style.fontSize);
  await page.goto('/de/help/appearance/');
  expect(await size()).toBe('120%');
  const larger = page.getByRole('switch', { name: 'Größere Schrift' });
  await larger.click();
  expect(await size()).toBe('150%');
  await page.goto('/de/');
  expect(await size()).toBe('120%');
  await page.goto('/de/help/appearance/');
  await larger.click();
  expect(await size()).toBe('120%');
});

test.describe('new device', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test('the introduction has five functions in every language: nothing of “Lesen” is shown or read aloud, and no gap stays', async ({ page }) => {
    for (const language of LANGUAGES) {
      await page.goto(APP_BASES[language]);
      const intro = page.locator('[data-app-firstuse]');
      await expect(intro, language).toBeVisible();
      const found = await intro.evaluate((d) => ({
        names: [...d.querySelectorAll('li strong')].map((e) => e.textContent),
        all: `${d.textContent} ${d.querySelector<HTMLElement>('[data-app-firstuse-sound]')!.dataset.text}`,
        spoken: d.querySelector<HTMLElement>('[data-app-firstuse-sound]')!.dataset.text!,
        gap: d.querySelector('.app-firstuse-foot')!.getBoundingClientRect().top - d.querySelector('li:last-child')!.getBoundingClientRect().bottom,
      }));
      expect(found.names, language).toHaveLength(5);
      expect(found.names, language).not.toContain(readingTexts(language).read);
      expect(found.all, language).not.toContain(FIRST_USE_TEXTS[language].read);
      for (const name of found.names) expect(found.spoken, language).toContain(name);
      expect(found.gap, language).toBeLessThan(16);
    }
  });

  test('first start: the introduction names only what the app has, and the back button of Android closes it', async ({ page }) => {
    await page.goto('/de/');
    const intro = page.locator('[data-app-firstuse]');
    await expect(intro).toBeVisible();
    await expect(intro).toContainText('Schreiben und Zeichnen');
    await expect(intro).not.toContainText('Lesen');
    await expect(intro).not.toContainText('Foto');
    await page.evaluate(() => (window as unknown as { native: { send: (p: string, e: string, d: unknown) => void } }).native.send('App', 'backButton', { canGoBack: false }));
    await expect(intro).toBeHidden();
    await page.reload();
    await expect(page.locator('[data-app-start]')).toBeVisible();
    await expect(intro).toBeHidden();
  });
});
