import { test, expect, gesprochen, schliesse, blaettereBis, neueKachel, fertig, PNG } from './hilfen';
import type { Page } from '@playwright/test';

const blatt = (page: Page) => page.locator('dialog[data-sh-blatt][open]');
const fotos = (page: Page) => page.locator('[data-sh-kacheln] > li[data-sh-eigen="foto"]');

async function waehleFoto(page: Page): Promise<void> {
  await page.locator('[data-sh-bild-hinzu]').click();
  const [wahl] = await Promise.all([page.waitForEvent('filechooser'), page.locator('[data-sh-foto-neu]').click()]);
  await wahl.setFiles(PNG);
  await expect(page.locator('[data-sh-aktuelles-bild] img')).toBeVisible();
}

test('Neue Kachel öffnet ohne Tastatur; Anhören und Speichern sind ohne Text gesperrt, ohne Meldung', async ({ page }) => {
  await page.goto('/de/');
  await neueKachel(page);
  await expect(blatt(page)).toBeVisible();
  expect(await page.evaluate(() => document.activeElement?.id)).not.toBe('sh-neuer-satz');
  await expect(page.locator('[data-sh-symbol]:visible')).toHaveCount(0);
  const anhoeren = page.locator('[data-sh-anhoeren]');
  await expect(anhoeren).toHaveAttribute('aria-disabled', 'true');
  await expect(page.locator('[data-sh-speichern]')).toHaveAttribute('aria-disabled', 'true');
  const oben = await blatt(page).evaluate((d) => d.scrollTop);
  // Playwright wartet sonst, bis der gesperrte Knopf frei wird; der Tipp soll aber ins Leere gehen.
  await expect(anhoeren).toBeInViewport();
  await anhoeren.click({ force: true });
  await expect(page.locator('[data-sh-fehler]')).toBeHidden();
  expect(await blatt(page).evaluate((d) => d.scrollTop)).toBe(oben);
  expect(await gesprochen(page)).toEqual([]);
  await page.locator('#sh-neuer-satz').fill('Ich brauche meine Brille.');
  await anhoeren.click();
  await expect.poll(() => gesprochen(page)).toEqual(['Ich brauche meine Brille.']);
});

test('Kachel nur mit Foto: ohne Text gespeichert, nach Neuladen da, groß gezeigt und stumm', async ({ page }) => {
  await page.goto('/de/');
  await neueKachel(page);
  await waehleFoto(page);
  await expect(page.locator('[data-sh-bild-hinzu]')).toBeHidden();
  await expect(page.locator('[data-sh-anhoeren]')).toHaveAttribute('aria-disabled', 'true');
  await expect(page.locator('[data-sh-speichern]')).toHaveAttribute('aria-disabled', 'false');
  await page.locator('[data-sh-speichern]').click();
  await expect(fotos(page)).toHaveCount(1);
  await fertig(page);
  await page.reload();
  await blaettereBis(page, '[data-sh-kacheln] > li[data-sh-eigen="foto"] .sh-kachel');
  const kachel = fotos(page).locator('.sh-kachel');
  await expect(kachel).toHaveAttribute('aria-label', 'Foto zeigen');
  await expect(kachel.locator('.sh-fototext')).toHaveCount(0);
  await kachel.click();
  await expect(page.locator('[data-sh-gross-bild]')).toBeVisible();
  await page.waitForTimeout(300);
  expect(await gesprochen(page)).toEqual([]);
  await schliesse(page);
});

for (const sprache of ['de', 'pl'] as const) {
  for (const farbe of ['light', 'dark'] as const) {
    test(`Editor ${sprache} ${farbe} 320×568: nichts läuft über, Speichern bleibt sichtbar`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: farbe });
      await page.setViewportSize({ width: 320, height: 568 });
      await page.goto(`/${sprache}/`);
      await neueKachel(page);
      const pruefe = async () => {
        expect(await blatt(page).evaluate((d) => d.scrollWidth - d.clientWidth)).toBeLessThanOrEqual(0);
      };
      await pruefe();
      await expect(page.locator('[data-sh-speichern]')).toBeInViewport();
      await page.locator('[data-sh-bild-hinzu]').click();
      await pruefe();
      await page.locator('[data-sh-symbol-wahl]').click();
      await pruefe();
      await page.locator('[data-sh-symbol]:visible').first().click();
      await expect(page.locator('[data-sh-bild-vorschau]')).toBeVisible();
      await pruefe();
      await expect(page.locator('[data-sh-speichern]')).toBeInViewport();
      await expect(page.locator('[data-sh-speichern]')).toHaveAttribute('aria-disabled', 'false');
    });
  }
}

test('Bestätigung liegt über dem Editor; Escape und ein Tipp daneben verwerfen nichts', async ({ page }) => {
  await page.goto('/de/');
  await neueKachel(page);
  const alarm = page.getByRole('alertdialog');
  await page.locator('#sh-neuer-satz').fill('Toilette');
  await page.locator('[data-sh-blatt-zu]').click();
  await expect(alarm).toBeVisible();
  await expect(alarm).toHaveAccessibleName('Kachel verwerfen?');
  await expect(alarm).toHaveAccessibleDescription('Ihre Änderungen werden nicht gespeichert.');
  await expect(page.getByRole('button', { name: 'Weiter bearbeiten' })).toBeFocused();
  // Der Editor dahinter ist gesperrt: Der Fokus kommt auch mit Tab nicht hinein.
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement?.closest('[data-sh-blatt]') === null)).toBe(true);
  }
  await page.mouse.click(5, 5);
  await expect(alarm).toBeVisible();
  // Mehrfach: Chrome darf beim zweiten Mal schließen, ohne zu fragen; der Entwurf muss trotzdem bleiben.
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press('Escape');
    await expect(blatt(page)).toBeVisible();
  }
  await expect(page.locator('#sh-neuer-satz')).toHaveValue('Toilette');
  if (!(await alarm.isVisible())) await page.locator('[data-sh-blatt-zu]').click();
  await page.waitForTimeout(600);
  await page.locator('[data-sh-alarm-ja]').click();
  await expect(blatt(page)).toHaveCount(0);
  await expect(alarm).toBeHidden();
});
