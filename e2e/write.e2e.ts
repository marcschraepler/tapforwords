import type { Page } from '@playwright/test';
import { close, offlineReady, spoken, test, expect } from './helpers';
import { layoutFaults, show } from './layout-audit';

const SIZES = [[320, 568], [375, 667], [390, 844]] as const;

for (const language of ['de', 'pl']) {
  for (const [width, height] of SIZES) {
    test(`Write ${language} ${width}×${height}: the „A“ key stays in its place in every state`, async ({ page }) => {
      await page.setViewportSize({ width: width, height: height });
      await page.addInitScript(() => {
        Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async () => undefined } });
      });
      await page.goto(`/${language}/write/`);
      await page.locator('[data-app-keys-toggle]').click();
      const key = page.locator('[data-app-key="a"]').first();
      const top = async () => key.evaluate((e) => Math.round(e.getBoundingClientRect().top + scrollY));
      const field = page.locator('[data-app-field]');
      const measurements: Record<string, number> = { leer: await top() };

      await key.click();
      measurements.one = await top();

      await field.evaluate((e: HTMLTextAreaElement) => {
        e.value = 'Ich möchte heute gern einen langen Satz sagen. '.repeat(5).slice(0, 200);
        e.dispatchEvent(new Event('input', { bubbles: true }));
      });
      measurements.lang = await top();

      await page.locator('[data-app-clear]').click();
      measurements.cleared = await top();

      await page.locator('[data-app-clear]').click({ force: true });
      measurements.errorMessage = await top();

      expect(new Set(Object.values(measurements)).size, JSON.stringify(measurements)).toBe(1);
    });
  }
}

test('Write: empty buttons stay visible and report that something has to be written first', async ({ page }) => {
  await page.goto('/de/write/');
  for (const sel of ['[data-app-show]', '[data-app-clear]']) {
    await expect(page.locator(sel)).toBeVisible();
    await expect(page.locator(sel)).toHaveAttribute('aria-disabled', 'true');
  }
  await page.locator('[data-app-show]').click({ force: true });
  await expect(page.locator('[data-app-empty]')).toBeVisible();
});

for (const dark of [false, true]) {
  test(`Write ${dark ? 'dark' : 'light'}, offline: restore cleared text, even after a double tap`, async ({ page, context }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    if (dark) await page.addInitScript(() => localStorage.setItem('navigator-sprechhilfe-darstellung', 'dunkel'));
    await page.goto('/de/write/');
    await offlineReady(page);
    await context.setOffline(true);
    const text = 'Liebe Zoë,\n\nich komme später – 10 € 👋🏽';
    const field = page.locator('[data-app-field]');
    const buttons = () =>
      page.evaluate(() => [...document.querySelectorAll('.app-message-desk button:not([data-app-write-return-button], .app-word-desk *), [data-app-keys-toggle]')].map((e) => Math.round(e.getBoundingClientRect().top + scrollY)));
    await field.fill(text);
    const before = await buttons();

    await page.locator('[data-app-clear]').dblclick();
    await expect(field).toHaveValue('');
    await expect(page.locator('[data-app-announcement]').first()).toHaveText('Text gelöscht');
    expect(await buttons()).toEqual(before);

    const back = page.getByRole('button', { name: 'Rückgängig' });
    const box = await back.boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(44);
    expect(box!.width).toBeGreaterThanOrEqual(44);
    await page.waitForTimeout(3000);
    await back.focus();
    await page.keyboard.press('Enter');
    await expect(field).toHaveValue(text);
    await expect(field).toBeFocused();
    await expect(back).toBeHidden();
  });
}

test('Write: a text no voice can speak stays large and asks to be shown; with a voice there is no such message', async ({ page }) => {
  // The only voice of the test device is German; the English recordings are there, but not for a text of one’s own.
  for (const [width, height] of [[320, 568], [390, 844]] as const) {
    await page.setViewportSize({ width, height });
    await page.goto('/write/');
    await page.locator('[data-app-field]').fill('Test message: coffee please');
    await page.waitForTimeout(700);
    await page.locator('[data-app-show]').click();
    await expect(page.locator('[data-app-large-text]')).toHaveText('Test message: coffee please');
    await expect(page.locator('[data-app-no-voice]')).toHaveText('No sound for this text. Show it instead.');
    await expect(page.locator('[data-app-no-voice]')).toBeInViewport({ ratio: 1 });
    await expect(page.locator('[data-app-replay]')).toBeHidden();
    expect(await spoken(page)).toEqual([]);
    await close(page);
    await expect(page.locator('[data-app-field]')).toHaveValue('Test message: coffee please');
  }

  await page.goto('/de/write/');
  await page.locator('[data-app-field]').fill('Bitte einen Kaffee');
  await page.waitForTimeout(700);
  await page.locator('[data-app-show]').click();
  await expect.poll(() => spoken(page)).toEqual(['Bitte einen Kaffee']);
  await expect(page.locator('[data-app-no-voice]')).toBeHidden();
});

/** Chrome on Android and Safari lay the keyboard over the page: only the visual viewport gets smaller. */
const openKeyboard = (page: Page, visible: number) => page.evaluate((height) => {
  Object.defineProperty(window.visualViewport!, 'height', { configurable: true, get: () => height });
  window.visualViewport!.dispatchEvent(new Event('resize'));
}, visible);

for (const [name, width, height, visible] of [['large phone', 448, 975, 507], ['small phone', 375, 667, 407]] as const) {
  test(`with the keyboard open, “Find a word” stays above it (${name})`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/de/write/');
    const field = page.locator('#app-writefield');
    await field.click();
    const before = (await field.boundingBox())!.height;
    await openKeyboard(page, visible);
    for (const button of [page.locator('[data-app-show]'), page.locator('[data-app-mode="wort-finden"]')]) {
      const box = (await button.boundingBox())!;
      expect(box.y + box.height).toBeLessThanOrEqual(visible);
    }
    expect((await field.boundingBox())!.height).toBeGreaterThanOrEqual(90);
    await openKeyboard(page, height);
    expect((await field.boundingBox())!.height).toBeCloseTo(before, 0);
    await field.click();
    await openKeyboard(page, visible);
    await page.locator('[data-app-mode="wort-finden"]').click();
    await expect(page.locator('#app-wordfield')).toBeVisible();
  });
}

test('with little room above the keyboard, “Show and read aloud” comes first and the field stays usable', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/de/write/');
  const field = page.locator('#app-writefield');
  await field.click();
  await openKeyboard(page, 290);
  const box = (await page.locator('[data-app-show]').boundingBox())!;
  expect(box.y + box.height).toBeLessThanOrEqual(290);
  expect((await field.boundingBox())!.height).toBeGreaterThanOrEqual(70);
});

const MAIN_BUTTON = {
  de: 'Zeigen und vorlesen',
  en: 'Show and read aloud',
  fr: 'Afficher et lire à voix haute',
  it: 'Mostra e leggi ad alta voce',
  es: 'Mostrar y leer en voz alta',
  pt: 'Mostrar e ler em voz alta',
  nl: 'Tonen en voorlezen',
  sv: 'Visa och läs upp',
  pl: 'Pokaż i przeczytaj na głos',
  tr: 'Göster ve sesli oku',
  uk: 'Показати й озвучити',
  ru: 'Показать и озвучить',
  zh: '显示并朗读',
};
for (const [language, label] of Object.entries(MAIN_BUTTON)) {
  // Beside “Dictate” the words must say who speaks: here the app, never the person (Marc, 31.12.2026).
  test(`${language}: the main button of Write says that the app reads aloud, and fits at every text size`, async ({ page }) => {
    await page.addInitScript((lang) => {
      const voices = [{ voiceURI: 'x', name: 'X', lang, localService: true, default: true }];
      Object.defineProperty(speechSynthesis, 'getVoices', { configurable: true, value: () => voices });
    }, language === 'zh' ? 'zh-CN' : language);
    await page.goto(language === 'en' ? '/write/' : `/${language}/write/`);
    await expect(page.locator('[data-app-show]')).toHaveText(label);
    await expect(page.locator('[data-app-show] .app-show-icon-sound')).toBeVisible();
    for (const view of [{ width: 320, height: 568 }, { width: 390, height: 844, text: 150 }, { width: 390, height: 844, text: 200 }, { width: 320, height: 568, text: 200 }]) {
      await show(page, view);
      expect(await layoutFaults(page), JSON.stringify(view)).toEqual([]);
    }
  });
}
