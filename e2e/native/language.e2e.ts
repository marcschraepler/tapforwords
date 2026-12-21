import { calls, expect, fail, test } from './helpers';

test('tile speaks via the device', async ({ page }) => {
  await page.goto('/de/');
  await page.locator('[data-satz="Ich habe Durst."]').first().click();
  await expect.poll(async () => (await calls(page, 'Sprachausgabe')).filter((a) => a.method === 'sprechen').map((a) => a.optionen.text)).toEqual(['Ich habe Durst.']);
});

test('if the service fails, the bundled recording plays', async ({ page }) => {
  await page.goto('/de/');
  await fail(page, 'Sprachausgabe.sprechen', 'no voice');
  const recording = page.waitForRequest(/\/sprechhilfe-audio\/.*\.m4a/);
  await page.locator('[data-satz="Ich habe Durst."]').first().click();
  await recording;
});
