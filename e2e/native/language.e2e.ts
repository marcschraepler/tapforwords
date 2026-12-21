import { calls, expect, fail, test } from './helpers';

test('tile speaks via the device', async ({ page }) => {
  await page.goto('/de/');
  await page.locator('[data-sentence="Ich habe Durst."]').first().click();
  await expect.poll(async () => (await calls(page, 'SpeechOutput')).filter((a) => a.method === 'speak').map((a) => a.optionen.text)).toEqual(['Ich habe Durst.']);
});

test('if the service fails, the bundled recording plays', async ({ page }) => {
  await page.goto('/de/');
  await fail(page, 'SpeechOutput.speak', 'no voice');
  const recording = page.waitForRequest(/\/sprechhilfe-audio\/.*\.m4a/);
  await page.locator('[data-sentence="Ich habe Durst."]').first().click();
  await recording;
});
