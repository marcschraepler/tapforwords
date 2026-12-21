import { aufrufe, expect, scheitere, test } from './helpers';

test('tile speaks via the device', async ({ page }) => {
  await page.goto('/de/');
  await page.locator('[data-satz="Ich habe Durst."]').first().click();
  await expect.poll(async () => (await aufrufe(page, 'Sprachausgabe')).filter((a) => a.methode === 'sprechen').map((a) => a.optionen.text)).toEqual(['Ich habe Durst.']);
});

test('if the service fails, the bundled recording plays', async ({ page }) => {
  await page.goto('/de/');
  await scheitere(page, 'Sprachausgabe.sprechen', 'no voice');
  const aufnahme = page.waitForRequest(/\/sprechhilfe-audio\/.*\.m4a/);
  await page.locator('[data-satz="Ich habe Durst."]').first().click();
  await aufnahme;
});
