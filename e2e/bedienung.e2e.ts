import { test, expect, durst } from './hilfen';

for (const [breite, hoehe] of [[333, 187], [667, 375], [844, 390]] as const) {
  test(`8 Querformat ${breite}×${hoehe}: der große Text hat Platz`, async ({ page }) => {
    await page.setViewportSize({ width: breite, height: hoehe });
    await page.goto('/de/');
    await durst(page).click();
    const text = page.locator('[data-sh-gross-text]');
    await expect(text).toHaveText('Ich habe Durst.');
    // Die Bühne zählt: Wie breit der Text darin ist, bestimmt sein Wortlaut neben dem Bild.
    const inhalt = await page.locator('[data-sh-gross-buehne]').evaluate((e) => e.clientWidth - parseFloat(getComputedStyle(e).paddingLeft) - parseFloat(getComputedStyle(e).paddingRight));
    expect(inhalt).toBeGreaterThanOrEqual((await page.locator('.sh-gross-innen').boundingBox())!.width * 0.8);
    expect(await page.locator('.sh-gross-innen').evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0);
    const zu = (await page.locator('[data-sh-schliessen]').boundingBox())!;
    const t = (await text.boundingBox())!;
    expect(zu.y + zu.height <= t.y || t.y + t.height <= zu.y || zu.x + zu.width <= t.x || t.x + t.width <= zu.x).toBe(true);
    await page.locator('[data-sh-nochmal]').scrollIntoViewIfNeeded();
    await expect(page.locator('[data-sh-nochmal]')).toBeInViewport();
  });
}

test('abgebrochene Fotoauswahl fragt nicht nach dem Verwerfen', async ({ page }) => {
  await page.goto('/de/');
  await page.locator('[data-sh-kachel-neu]').click();
  await page.locator('dialog[open] textarea').fill('Brille');
  await page.locator('[data-sh-foto-wahl]').dispatchEvent('cancel', { bubbles: true });
  await expect(page.locator('[data-sh-verwerfen-frage]')).toBeHidden();
  await page.locator('dialog[open]').dispatchEvent('cancel');
  await expect(page.locator('[data-sh-verwerfen-frage]')).toBeVisible();
});

test('9 nur Tastatur: blättern, schreiben, speichern, leeren', async ({ page }) => {
  const imLeeren = () => page.evaluate(() => document.activeElement === document.body || document.activeElement === null);
  const druecke = async (auswahl: string) => {
    await page.locator(auswahl).first().focus();
    await page.keyboard.press('Enter');
  };
  await page.goto('/de/');
  for (const richtung of ['1', '-1']) {
    const knopf = page.locator(`[data-sh-seite="${richtung}"]`);
    await knopf.focus();
    for (let i = 0; i < 20 && (await knopf.isEnabled()); i++) await page.keyboard.press('Enter');
    await expect(knopf).toBeDisabled();
    expect(await imLeeren()).toBe(false);
  }
  await page.goto('/de/write/');
  await druecke('[data-sh-tasten-umschalten]');
  await druecke('[data-sh-taste]:visible');
  await druecke('[data-sh-schreib-speichern]');
  expect(await imLeeren()).toBe(false);
  await druecke('[data-sh-leeren]');
  expect(await imLeeren()).toBe(false);
  await page.keyboard.press('Enter');
  expect(await imLeeren()).toBe(false);
});
