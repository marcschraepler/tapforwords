import { offlineReady, test, expect } from './helpers';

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
