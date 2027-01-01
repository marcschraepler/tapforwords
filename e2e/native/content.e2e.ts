import { calls, expect, test } from './helpers';

test('Licences name the software, not eSpeak NG', async ({ page }) => {
  await page.goto('/de/help/licences/');
  await expect(page.getByText('Capacitor Core (MIT)')).toBeVisible();
  await expect(page.getByText('eSpeak NG')).toHaveCount(0);
});

test('the version is text only', async ({ page }) => {
  await page.goto('/de/help/about/');
  await expect(page.locator('p.app-info-footer').first()).toBeVisible();
  await expect(page.locator('[data-app-update]')).toHaveCount(0);
});

test('settings: printing is a group of its own between “Meine Daten” and “Hilfe”', async ({ page }) => {
  await page.goto('/de/help/');
  const groups = page.locator('[data-app-settings]').getByRole('list');
  await expect(groups).toHaveCount(5);
  expect(await groups.evaluateAll((all) => all.map((g) => g.querySelectorAll('a').length))).toEqual([3, 3, 1, 1, 2]);
  await expect(groups.nth(3).getByRole('link')).toHaveText('Tafeln drucken');
  await groups.nth(3).getByRole('link').click();
  await expect(page).toHaveURL(/\/de\/boards\/print\/$/);
});

test('the app offers no installation', async ({ page }) => {
  await page.goto('/de/help/');
  await expect(page.getByText('App zum Startbildschirm hinzufügen')).toBeHidden();
});

test('contact and feedback open the website, because the app cannot send a form', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { opened: string[] };
    w.opened = [];
    window.open = (url) => (w.opened.push(String(url)), null);
  });
  const opened = () => page.evaluate(() => (window as unknown as { opened: string[] }).opened);
  for (const [path, target] of [['/de/help/professionals/', '/de/help/contact/'], ['/de/help/about/', '/de/help/feedback/']] as const) {
    await page.goto(path);
    await page.locator(`a[href="${target}"]`).click();
    expect(await opened()).toEqual([`https://tapforwords.app${target}`]);
    await expect(page).toHaveURL(new RegExp(`${path}$`));
  }
  expect((await page.request.get('/de/help/contact/')).status()).toBe(404);
});

test('recommending hands only the public address to the share menu', async ({ page }) => {
  await page.goto('/fr/help/about/');
  await page.locator('[data-app-recommend]').click();
  await expect.poll(async () => (await calls(page, 'Share')).map((c) => c.optionen)).toEqual([{ text: expect.stringMatching(/^Tap for Words: .+ https:\/\/tapforwords\.app\/fr\/$/) }]);
});
