import { test, expect } from './helpers';
import type { Page } from '@playwright/test';

const title = (page: Page) => page.locator('h1').first();
const entry = (page: Page, href: string) => page.locator(`.app-paths a[href="${href}"]`);
const frame = (page: Page) => page.evaluate(() => getComputedStyle(document.activeElement!).outlineStyle);

test.describe('Help: paths and back', () => {
  test.use({ hasTouch: true });

  test('open a topic, go back: focus on the entry, without a ring when using a finger', async ({ page }) => {
    await page.goto('/de/help/');
    await entry(page, '/de/help/guide/').click();
    await entry(page, '/de/help/family/').click();
    await expect(title(page)).toHaveText('Für Angehörige');
    await page.locator('a.app-back').click();
    await expect(page).toHaveURL(/\/de\/help\/guide\/$/);
    await expect(entry(page, '/de/help/family/')).toBeFocused();
    expect(await frame(page)).toBe('none');
    // As soon as a key is pressed, the ring is back.
    await page.keyboard.press('Shift');
    expect(await frame(page)).not.toBe('none');
    await page.locator('a.app-back').click();
    await expect(page).toHaveURL(/\/de\/help\/$/);
    await expect(entry(page, '/de/help/guide/')).toBeFocused();
  });

  test('the browser’s „Zurück“ goes back step by step', async ({ page }) => {
    await page.goto('/de/help/');
    await entry(page, '/de/help/guide/').click();
    await entry(page, '/de/help/guide-write/').click();
    await expect(page).toHaveURL(/\/guide-write\/$/);
    await page.goBack();
    await expect(page).toHaveURL(/\/de\/help\/guide\/$/);
    await page.goBack();
    await expect(page).toHaveURL(/\/de\/help\/$/);
  });

  test('the browser’s „Zurück“ closes what lies on top first, then leaves the page', async ({ page }) => {
    const open = page.locator('dialog[open]');
    await page.goto('/de/help/');
    await page.goto('/de/');
    for (let round = 0; round < 2; round++) {
      await page.locator('[data-app-tiles] [data-sentence]').first().click();
      await expect(open).toBeVisible();
      await page.goBack();
      await expect(open).toHaveCount(0);
      await expect(page).toHaveURL(/\/de\/$/);
    }
    // Closed by its own button, nothing extra is left to go back through.
    await page.locator('[data-app-tiles] [data-sentence]').first().click();
    await page.waitForTimeout(900);
    await page.locator('[data-app-close]').click();
    await expect(open).toHaveCount(0);
    await page.goBack();
    await expect(page).toHaveURL(/\/de\/help\/$/);
  });

  test('a changed tile is asked about even when it was opened from the large view', async ({ page }) => {
    await page.goto('/de/help/');
    await page.goto('/de/');
    await page.locator('[data-app-tiles] [data-sentence]').first().click();
    // The large view ignores taps right after it opens.
    await page.waitForTimeout(900);
    await page.locator('[data-app-large-edit]').click();
    await page.locator('#app-new-sentence').fill('Etwas anderes.');
    await page.goBack();
    // The page router reacts a moment later: the question and the text have to outlive it.
    await page.waitForTimeout(1000);
    await expect(page.getByRole('alertdialog')).toBeVisible();
    await expect(page.locator('#app-new-sentence')).toHaveValue('Etwas anderes.');
    await expect(page).toHaveURL(/\/de\/$/);
  });

  test('the sheets of the lock screen close with „Zurück“ and stay on the page', async ({ page }) => {
    await page.goto('/de/my-card/');
    await page.goto('/de/aphasia-card/');
    await page.locator('[data-app-open="einrichten"]').click();
    await expect(page.locator('dialog[open]')).toBeVisible();
    await page.goBack();
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    await expect(page).toHaveURL(/\/de\/aphasia-card\/$/);
  });

  test('the share sheet of „Meine Daten“ closes with „Zurück“ and gives the focus back', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('navigator-sprechhilfe-saetze', JSON.stringify(['Kaffee, bitte.'])));
    await page.goto('/de/help/');
    await page.goto('/de/help/backup/');
    await page.locator('[data-app-tileshare-give]').click();
    await expect(page.locator('dialog[open]')).toBeVisible();
    await page.goBack();
    await page.waitForTimeout(1000);
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    await expect(page).toHaveURL(/\/de\/help\/backup\/$/);
    await expect(page.locator('[data-app-tileshare-give]')).toBeFocused();
    await page.locator('a.app-back').first().click();
    await expect(page).toHaveURL(/\/de\/help\/$/);
  });

  test('feedback opened from the privacy policy leads back there', async ({ page }) => {
    await page.goto('/de/help/about/');
    await page.locator('.app-paths a[href="/de/privacy/"]').click();
    await page.locator('.app-article a[href="/de/help/feedback/"]').first().click();
    await page.locator('a.app-back').click();
    await expect(page).toHaveURL(/\/de\/privacy\/$/);
    await page.locator('a.app-back').click();
    await expect(page).toHaveURL(/\/de\/help\/about\/$/);
  });

  test('legal notice and privacy policy open in the app and lead back', async ({ page, context }) => {
    for (const path of ['/fr/help/about/', '/it/help/about/']) {
      const base = path.slice(0, 4);
      for (const target of ['privacy', 'legal-notice']) {
        await page.goto(path);
        await page.locator(`.app-paths a[href="${base}${target}/"]`).click();
        await expect(page).toHaveURL(`${base}${target}/`);
        await expect(page.locator('.app-site-header')).toBeHidden();
        expect(context.pages()).toHaveLength(1);
        await page.locator('a.app-back').click();
        await expect(page).toHaveURL(path);
      }
    }
  });

  test('„Kein Ton?“ leads back to where you came from', async ({ page }) => {
    await page.goto('/de/help/guide/');
    await entry(page, '/de/help/sound-help/').click();
    await page.locator('a.app-back').click();
    await expect(page).toHaveURL(/\/de\/help\/guide\/$/);

    await page.goto('/de/help/sound/');
    await page.locator('a[href="/de/help/sound-help/"]').click();
    await expect(title(page)).toHaveText('Kein Ton?');
    await page.locator('a.app-back').click();
    await expect(page).toHaveURL(/\/de\/help\/sound\/$/);
  });
});

const AGENTS = {
  iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
  android: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Mobile Safari/537.36',
  computer: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36',
};

for (const [device, userAgent] of Object.entries(AGENTS)) {
  test.describe(`Install app: ${device}`, () => {
    test.use({ userAgent });
    test('shows exactly the matching way', async ({ page }) => {
      await page.goto('/de/help/install/');
      await expect(page.locator(`[data-app-install-path="${device}"]`)).toBeVisible();
      await expect(page.locator('[data-app-install-path]:visible')).toHaveCount(1);
      await expect(page.locator('[data-app-install-fallback]')).toBeHidden();
      await expect(page.locator('[data-app-install-done]')).toBeHidden();
    });
  });
}

test('Installed web app: no entry under „Hilfe“, the page only says that the app is there', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }));
  await page.goto('/de/help/guide/');
  await expect(entry(page, '/de/help/family/')).toBeVisible();
  await expect(entry(page, '/de/help/install/')).toBeHidden();
  await page.goto('/de/help/install/');
  await expect(page.getByText('Tap for Words ist bereits installiert.')).toBeVisible();
  await expect(page.locator('main ol:visible')).toHaveCount(0);
});

test.describe('Help: “My Home” and “My topics”', () => {
  test('the entry opens the page of that name; the former address shows the same content', async ({ page }) => {
    for (const [href, name] of [['/de/help/guide-own-tiles/', 'Meine Startseite'], ['/de/help/guide-topics/', 'Meine Themen']] as const) {
      await page.goto('/de/help/guide/');
      await expect(entry(page, href)).toHaveText(name);
      await entry(page, href).click();
      await expect(title(page)).toHaveText(name);
      await page.locator('a.app-back').click();
      await expect(page).toHaveURL(/\/de\/help\/guide\/$/);
    }
    const text = async (path: string) => {
      expect((await page.goto(path))!.status()).toBe(200);
      expect(new URL(page.url()).pathname).toBe(path);
      return page.locator('.app-article').innerText();
    };
    expect(await text('/de/help/guide-arrange/')).toBe(await text('/de/help/guide-own-tiles/'));
  });

  test('what the help says about templates is what happens: order and own topics stay, only “Fertig” saves', async ({ page }) => {
    await page.goto('/de/help/guide-topics/');
    const said = await page.locator('.app-article').innerText();
    await page.goto('/de/help/my-topics/');
    const rows = () => page.locator('[data-topic-switch]').evaluateAll((all) => all.map((e) => (e as HTMLElement).dataset.topicSwitch));
    await expect(page.locator('[data-topic-switch]').first()).toBeVisible();
    const before = await rows();
    const choose = page.getByRole('button', { name: 'Vorlage auswählen' });
    expect(said).toContain((await choose.innerText()).trim());
    await choose.click();
    // Taps right after a change of view are ignored on purpose.
    await page.waitForTimeout(1100);
    await page.locator('[data-preset]').first().click();
    expect(await rows()).toEqual(before);
    await expect(page.locator('[data-topics-undo]')).toHaveAttribute('aria-disabled', 'false');
    expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => /themen|topics/.test(k)))).toEqual([]);
  });
});

test('“App weiterempfehlen” passes on the public address, and copies it without a share menu', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { shared: unknown[]; copied: string[] };
    w.shared = [];
    w.copied = [];
    Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => !location.search });
    navigator.share = async (data) => void w.shared.push(data);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (text: string) => void w.copied.push(text) } });
  });
  const text = 'Tap for Words: Kostenlose Kommunikationshilfe für Erwachsene mit Aphasie. https://tapforwords.app/de/';
  const button = page.getByRole('button', { name: 'App weiterempfehlen' });
  await page.goto('/de/help/about/');
  await button.click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { shared: unknown[] }).shared)).toEqual([{ text }]);
  await page.goto('/de/help/about/?x');
  await button.click();
  await expect(page.locator('[data-app-recommend-status]')).toHaveText('Text kopiert.');
  expect(await page.evaluate(() => (window as unknown as { copied: string[] }).copied)).toEqual([text]);
});
