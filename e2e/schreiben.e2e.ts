import { test, expect } from './hilfen';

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
