import { offlineBereit, test, expect } from './hilfen';

const GROESSEN = [[320, 568], [375, 667], [390, 844]] as const;

for (const sprache of ['de', 'pl']) {
  for (const [breite, hoehe] of GROESSEN) {
    test(`Schreiben ${sprache} ${breite}×${hoehe}: die Taste „A“ bleibt in jedem Zustand an ihrem Platz`, async ({ page }) => {
      await page.setViewportSize({ width: breite, height: hoehe });
      await page.addInitScript(() => {
        Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async () => undefined } });
      });
      await page.goto(`/${sprache}/write/`);
      await page.locator('[data-sh-tasten-umschalten]').click();
      const taste = page.locator('[data-sh-taste="a"]').first();
      const oben = async () => taste.evaluate((e) => Math.round(e.getBoundingClientRect().top + scrollY));
      const feld = page.locator('[data-sh-feld]');
      const messungen: Record<string, number> = { leer: await oben() };

      await taste.click();
      messungen.eins = await oben();

      await feld.evaluate((e: HTMLTextAreaElement) => {
        e.value = 'Ich möchte heute gern einen langen Satz sagen. '.repeat(5).slice(0, 200);
        e.dispatchEvent(new Event('input', { bubbles: true }));
      });
      messungen.lang = await oben();

      await page.locator('[data-sh-schreib-speichern]').click();
      messungen.gespeichert = await oben();

      await page.locator('[data-sh-schreib-teilen]').click();
      messungen.geteilt = await oben();

      await page.locator('[data-sh-leeren]').click();
      messungen.geleert = await oben();

      await page.locator('[data-sh-leeren]').click({ force: true });
      messungen.fehlermeldung = await oben();

      expect(new Set(Object.values(messungen)).size, JSON.stringify(messungen)).toBe(1);
    });
  }
}

test('Schreiben: leere Knöpfe bleiben sichtbar und melden, dass zuerst etwas geschrieben werden muss', async ({ page }) => {
  await page.goto('/de/write/');
  for (const sel of ['[data-sh-zeigen]', '[data-sh-schreib-teilen]', '[data-sh-schreib-speichern]', '[data-sh-leeren]']) {
    await expect(page.locator(sel)).toBeVisible();
    await expect(page.locator(sel)).toHaveAttribute('aria-disabled', 'true');
  }
  await page.locator('[data-sh-schreib-teilen]').click({ force: true });
  await expect(page.locator('[data-sh-leer]')).toBeVisible();
});

for (const dunkel of [false, true]) {
  test(`Schreiben ${dunkel ? 'dunkel' : 'hell'}, offline: gelöschten Text wiederherstellen, auch nach doppeltem Tippen`, async ({ page, context }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    if (dunkel) await page.addInitScript(() => localStorage.setItem('navigator-sprechhilfe-darstellung', 'dunkel'));
    await page.goto('/de/write/');
    await offlineBereit(page);
    await context.setOffline(true);
    const text = 'Liebe Zoë,\n\nich komme später – 10 € 👋🏽';
    const feld = page.locator('[data-sh-feld]');
    const knoepfe = () =>
      page.evaluate(() => [...document.querySelectorAll('.sh-nachricht-pult button:not([data-sh-schreib-rueck-knopf], .sh-wort-pult *), [data-sh-tasten-umschalten]')].map((e) => Math.round(e.getBoundingClientRect().top + scrollY)));
    await feld.fill(text);
    const vorher = await knoepfe();

    await page.locator('[data-sh-leeren]').dblclick();
    await expect(feld).toHaveValue('');
    await expect(page.locator('[data-sh-ansage]').first()).toHaveText('Text gelöscht');
    expect(await knoepfe()).toEqual(vorher);

    const rueck = page.getByRole('button', { name: 'Rückgängig' });
    const kasten = await rueck.boundingBox();
    expect(kasten!.height).toBeGreaterThanOrEqual(44);
    expect(kasten!.width).toBeGreaterThanOrEqual(44);
    await page.waitForTimeout(3000);
    await rueck.focus();
    await page.keyboard.press('Enter');
    await expect(feld).toHaveValue(text);
    await expect(feld).toBeFocused();
    await expect(rueck).toBeHidden();
  });
}
