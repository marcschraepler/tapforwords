import { test, expect, thirst, newTile } from './helpers';

for (const [width, height] of [[333, 187], [667, 375], [844, 390]] as const) {
  test(`8 Landscape ${width}×${height}: the large text has room`, async ({ page }) => {
    await page.setViewportSize({ width: width, height: height });
    await page.goto('/de/');
    await thirst(page).click();
    const text = page.locator('[data-sh-gross-text]');
    await expect(text).toHaveText('Ich habe Durst.');
    // The stage is what counts: how wide the text in it is depends on its wording next to the picture.
    const content = await page.locator('[data-sh-gross-buehne]').evaluate((e) => e.clientWidth - parseFloat(getComputedStyle(e).paddingLeft) - parseFloat(getComputedStyle(e).paddingRight));
    expect(content).toBeGreaterThanOrEqual((await page.locator('.sh-gross-innen').boundingBox())!.width * 0.8);
    expect(await page.locator('.sh-gross-innen').evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0);
    const to = (await page.locator('[data-sh-schliessen]').boundingBox())!;
    const t = (await text.boundingBox())!;
    expect(to.y + to.height <= t.y || t.y + t.height <= to.y || to.x + to.width <= t.x || t.x + t.width <= to.x).toBe(true);
    await page.locator('[data-sh-nochmal]').scrollIntoViewIfNeeded();
    await expect(page.locator('[data-sh-nochmal]')).toBeInViewport();
  });
}

test('cancelled photo selection does not ask about discarding', async ({ page }) => {
  await page.goto('/de/');
  await newTile(page);
  await page.locator('dialog[open] textarea').fill('Brille');
  await page.locator('[data-sh-foto-wahl]').dispatchEvent('cancel', { bubbles: true });
  await expect(page.locator('[data-sh-alarm]')).toBeHidden();
  await page.locator('dialog[open]').dispatchEvent('cancel');
  await expect(page.locator('[data-sh-alarm]')).toBeVisible();
});

test('9 keyboard only: page, write, save, clear', async ({ page }) => {
  const imClear = () => page.evaluate(() => document.activeElement === document.body || document.activeElement === null);
  const press = async (selection: string) => {
    await page.locator(selection).first().focus();
    await page.keyboard.press('Enter');
  };
  await page.goto('/de/');
  for (const direction of ['1', '-1']) {
    const button = page.locator(`[data-sh-seite="${direction}"]`);
    await button.focus();
    for (let i = 0; i < 20 && (await button.isEnabled()); i++) await page.keyboard.press('Enter');
    await expect(button).toBeDisabled();
    expect(await imClear()).toBe(false);
  }
  await page.goto('/de/write/');
  await press('[data-sh-tasten-umschalten]');
  await press('[data-sh-taste]:visible');
  await press('[data-sh-leeren]');
  expect(await imClear()).toBe(false);
  await page.keyboard.press('Enter');
  expect(await imClear()).toBe(false);
});
