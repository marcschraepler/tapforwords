import { LETTER, expect, spoken, test, typed, view } from './helpers';

const SOUND_ERROR = 'Vorlesen ist gerade nicht möglich. Bitte lesen Sie den Text.';

const paragraphs = (page: import('@playwright/test').Page) => page.locator('.app-read-paragraph [data-app-read-words]').allTextContents();

test('typed text is shown in paragraphs, unchanged', async ({ page }) => {
  await typed(page);
  expect(await view(page)).toBe('text');
  expect(await paragraphs(page)).toEqual(['Einladung', 'Liebe Frau Beispiel,\nwir treffen uns am 14. März um 14 Uhr.', 'Bitte bringen Sie keine Geschenke mit. Der Eintritt kostet 3,50 €.']);
  await expect(page.locator('[data-app-read-text]')).toHaveAttribute('lang', 'de');
  await expect(page.locator('[data-app-read-original]')).toBeHidden();
  await expect(page.locator('[data-app-read-unsure]')).toBeHidden();
});

test('nothing is read aloud before a tap; a tap on a paragraph reads it', async ({ page }) => {
  await typed(page);
  await page.waitForTimeout(600);
  expect(await spoken(page)).toEqual([]);
  const second = page.locator('.app-read-paragraph').nth(1);
  await expect(second.getByRole('button')).toHaveAccessibleName('Liebe Frau Beispiel, wir treffen uns am 14. März um 14 Uhr. Vorlesen');
  await second.locator('[data-app-read-words]').click();
  await expect.poll(() => spoken(page)).toEqual(['Liebe Frau Beispiel,', 'wir treffen uns am 14. März um 14 Uhr.']);
  await expect(second).toHaveAttribute('data-speaking', 'false');
  await second.locator('[data-app-read-say]').click();
  await expect.poll(async () => (await spoken(page)).length).toBe(4);
});

test('“Alles vorlesen” reads every paragraph in order, marks the one being read and can be stopped', async ({ page }) => {
  await typed(page);
  const all = page.locator('[data-app-read-all]');
  await all.click();
  await expect(page.locator('.app-read-paragraph[data-speaking="true"]')).toHaveCount(1);
  await expect(all).toHaveAttribute('data-stop', 'true');
  await expect.poll(() => spoken(page), { timeout: 10_000 }).toEqual(['Einladung', 'Liebe Frau Beispiel,', 'wir treffen uns am 14. März um 14 Uhr.', 'Bitte bringen Sie keine Geschenke mit.', 'Der Eintritt kostet 3,50 €.']);
  await expect(all).toHaveAttribute('data-stop', 'false');
  await expect(page.locator('.app-read-paragraph[data-speaking="true"]')).toHaveCount(0);

  await all.click();
  await expect(all).toHaveAttribute('data-stop', 'true');
  // A second tap right away counts as the same tap; after that it stops.
  await page.waitForTimeout(700);
  await all.click();
  await expect(all).toHaveAttribute('data-stop', 'false');
  const said = (await spoken(page)).length;
  await page.waitForTimeout(600);
  expect((await spoken(page)).length).toBe(said);
});

test('the text can be corrected, and the correction is what is shown and read', async ({ page }) => {
  await typed(page);
  await page.locator('[data-app-read-change]').click();
  const field = page.locator('[data-app-read-field]');
  await expect(field).toHaveValue(LETTER);
  await field.fill(LETTER.replace('14 Uhr', '15 Uhr'));
  await page.locator('[data-app-read-done]').click();
  expect((await paragraphs(page))[1]).toContain('um 15 Uhr');
  await page.locator('.app-read-paragraph').nth(1).locator('[data-app-read-say]').click();
  await expect.poll(() => spoken(page)).toContain('wir treffen uns am 14. März um 15 Uhr.');
});

test('an empty field is not accepted', async ({ page }) => {
  await page.goto('/de/read/');
  await page.locator('[data-app-read-paste]').click();
  await page.locator('[data-app-read-done]').click();
  await expect(page.locator('[data-app-read-edit-note]')).toHaveText('Hier steht noch kein Text.');
  expect(await view(page)).toBe('edit');
});

test('text is shown as text, never as markup', async ({ page }) => {
  await typed(page, '<img src=x onerror="window.hacked=1"><b>fett</b>\n\n<script>window.hacked=1</script>');
  expect(await paragraphs(page)).toEqual(['<img src=x onerror="window.hacked=1"><b>fett</b>', '<script>window.hacked=1</script>']);
  expect(await page.locator('[data-app-read-text] img, [data-app-read-text] b, [data-app-read-text] script').count()).toBe(0);
  expect(await page.evaluate(() => (window as unknown as { hacked?: number }).hacked)).toBeUndefined();
});

test('“Zurück” goes one step at a time, and the back gesture does the same', async ({ page }) => {
  await page.goto('/de/');
  await page.locator('[data-app-read-link]').click();
  await page.locator('[data-app-read-paste]').click();
  await page.locator('[data-app-read-field]').fill(LETTER);
  await page.locator('[data-app-read-done]').click();
  await page.locator('[data-app-read-change]').click();
  expect(await view(page)).toBe('edit');
  await page.locator('[data-app-back]').click();
  await expect.poll(() => view(page)).toBe('text');
  await page.goBack();
  await expect.poll(() => view(page)).toBe('start');
  await expect(page).toHaveURL(/\/de\/read\/$/);
  await page.locator('[data-app-back]').click();
  await expect(page).toHaveURL(/\/de\/$/);
});

test('the text is gone after leaving, and was never stored or put into the address', async ({ page }) => {
  await typed(page);
  const kept = await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, history.state, location.href]));
  expect(kept).not.toContain('Beispiel');
  expect(kept).not.toContain('Geschenke');
  expect(await page.evaluate(async () => (await indexedDB.databases()).map((d) => d.name))).not.toContain('read');
  await page.locator('[data-app-back]').click();
  await expect.poll(() => view(page)).toBe('start');
  await expect(page.locator('.app-read-paragraph')).toHaveCount(0);
  await page.locator('[data-app-read-paste]').click();
  await expect(page.locator('[data-app-read-field]')).toHaveValue('');
  await page.reload();
  await expect(page.locator('.app-read-paragraph')).toHaveCount(0);
  expect(await view(page)).toBe('start');
});

test('the clipboard is only read on “Einfügen”', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/de/read/');
  await page.evaluate(() => {
    const w = window as unknown as { reads: number };
    w.reads = 0;
    const real = navigator.clipboard.readText.bind(navigator.clipboard);
    navigator.clipboard.readText = () => {
      w.reads += 1;
      return real();
    };
  });
  await page.evaluate(() => navigator.clipboard.writeText('Termin am Montag um 9 Uhr.'));
  await page.locator('[data-app-read-paste]').click();
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => (window as unknown as { reads: number }).reads)).toBe(0);
  await page.locator('[data-app-read-clipboard]').click();
  await expect(page.locator('[data-app-read-field]')).toHaveValue('Termin am Montag um 9 Uhr.');
  expect(await page.evaluate(() => (window as unknown as { reads: number }).reads)).toBe(1);
});

test('a language without a voice on the device: the text stays readable and says why nothing is read aloud', async ({ page }) => {
  await typed(page);
  await expect(page.locator('[data-app-read-all]')).toBeVisible();
  await page.locator('[data-app-read-language]').selectOption('tr');
  await expect(page.locator('[data-app-read-voice]')).toHaveText('Ihr Gerät hat keine Stimme für diese Sprache. Sie können den Text lesen.');
  await expect(page.locator('[data-app-read-all]')).toBeHidden();
  await expect(page.locator('.app-read-symbol').first()).toBeHidden();
  // No control offers what cannot be done, also not to a screen reader.
  await expect(page.locator('[data-app-read-say]').first()).toBeDisabled();
  await expect(page.locator('[data-app-read-say]').first()).toHaveAccessibleName('Einladung');
  await page.locator('[data-app-read-words]').first().click({ force: true });
  await page.waitForTimeout(300);
  expect(await spoken(page)).toEqual([]);
  await expect(page.locator('[data-app-read-text]')).toHaveAttribute('lang', 'tr');
  expect(await paragraphs(page)).toHaveLength(3);
  await page.locator('[data-app-read-language]').selectOption('de');
  await expect(page.locator('[data-app-read-all]')).toBeVisible();
  await expect(page.locator('[data-app-read-say]').first()).toBeEnabled();
});

test('when reading aloud fails, the page says so and offers no reading until the text is opened again', async ({ page }) => {
  await typed(page);
  const all = page.locator('[data-app-read-all]');
  await all.click();
  await expect(all).toHaveAttribute('data-stop', 'true');
  await page.evaluate(() => document.dispatchEvent(new CustomEvent('sprechhilfe-tonfehler')));
  await expect(page.locator('[data-app-read-voice]')).toHaveText(SOUND_ERROR);
  await expect(all).toBeHidden();
  await expect(page.locator('.app-read-symbol').first()).toBeHidden();
  await expect(page.locator('[data-app-read-say]').first()).toBeDisabled();
  expect(await paragraphs(page)).toHaveLength(3);

  await page.locator('[data-app-read-change]').click();
  await page.locator('[data-app-read-done]').click();
  await expect(all).toBeVisible();
  await expect(page.locator('[data-app-read-voice]')).toBeHidden();
  await expect(page.locator('[data-app-read-say]').first()).toBeEnabled();
});

/** “Einfacher erklären” can appear where “Fertig” was: the app ignores a tap there for a second (src/lib/client/stray-tap.ts), so a tap arriving twice opens nothing. */
const settled = (page: import('@playwright/test').Page) => page.waitForTimeout(1100);

test('“Einfacher erklären” takes one tap: it copies the request and opens ChatGPT without the text in the address', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const outside: string[] = [];
  const sent: string[] = [];
  context.on('request', (request) => {
    sent.push(`${request.url()} ${request.postData() ?? ''}`);
    // The statistics script is requested on every page; what it may report is tested with the statistics.
    if (!request.url().startsWith('http://localhost') && request.url() !== 'https://stats.msvg.eu/script.js') outside.push(request.url());
  });
  await typed(page);
  await settled(page);
  const go = page.locator('[data-app-read-explain]');
  await expect(go).toHaveAttribute('href', 'https://chatgpt.com/');
  await expect(go).toHaveAttribute('target', '_blank');
  await expect(go).toHaveAttribute('rel', 'noopener noreferrer');
  // What the tap does stands below it, and names the service.
  await expect(go).toHaveAccessibleDescription('Kopiert den Text und öffnet ChatGPT. Dort einfügen und senden.');
  await expect(page.locator('#app-read-explain-hint')).toBeVisible();
  expect(outside).toEqual([]);
  expect(await page.evaluate(() => navigator.clipboard.readText())).not.toContain('Beispiel');

  const [opened] = await Promise.all([context.waitForEvent('page'), go.click()]);
  await expect(page.locator('[data-app-read-explain-note]')).toHaveText('Der Text ist kopiert. Fügen Sie ihn in ChatGPT ein.');
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied.startsWith('Erkläre mir den folgenden Text in einfacher Sprache.')).toBe(true);
  expect(copied).toContain('Verändere keine Namen, Zahlen, Preise, Daten, Uhrzeiten oder Verneinungen.');
  expect(copied.endsWith(`"""\n${LETTER}\n"""`)).toBe(true);
  // Nothing but the empty page of the service was asked for: the text reaches it only when the person pastes it there.
  expect(outside).toEqual(['https://chatgpt.com/']);
  for (const word of ['Beispiel', 'Geschenke', 'Einladung']) expect(sent.join('\n')).not.toContain(word);
  await opened.close();
});

test('the request is written in the language of the text', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await typed(page, 'The surgery is closed on Friday.');
  await page.locator('[data-app-read-language]').selectOption('en');
  await settled(page);
  const [opened] = await Promise.all([context.waitForEvent('page'), page.locator('[data-app-read-explain]').click()]);
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toContain('Answer in English.');
  await opened.close();
});

test('without internet the explanation says so and opens nothing', async ({ page, context }) => {
  await typed(page);
  await settled(page);
  await context.setOffline(true);
  let opened = 0;
  context.on('page', () => opened++);
  await page.locator('[data-app-read-explain]').click();
  await expect(page.locator('[data-app-read-explain-note]')).toHaveText('Dafür brauchen Sie Internet.');
  expect(opened).toBe(0);
});

test('while everything is read, a tap on the paragraph being read stops', async ({ page }) => {
  await typed(page);
  await page.locator('[data-app-read-all]').click();
  const current = page.locator('.app-read-paragraph[data-speaking="true"]');
  await expect(current).toHaveCount(1);
  await expect(current.locator('[data-app-read-say]')).toHaveAttribute('data-stop', 'true');
  // A second tap counts only after the pause that protects against a trembling finger.
  await page.waitForTimeout(900);
  await current.locator('[data-app-read-words]').click();
  await expect(page.locator('.app-read-paragraph[data-speaking="true"]')).toHaveCount(0);
  await expect(page.locator('[data-app-read-all]')).toHaveAttribute('data-stop', 'false');
});

test('“Alles vorlesen” is a bar below the text and covers no paragraph at the end', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 500 });
  await typed(page);
  const found = await page.evaluate(() => {
    const bar = document.querySelector<HTMLElement>('.app-read-all')!.getBoundingClientRect();
    return { left: Math.round(bar.left), right: Math.round(bar.right), width: document.documentElement.clientWidth, background: getComputedStyle(document.querySelector('.app-read-all')!).backgroundColor };
  });
  expect(found.left).toBe(0);
  // The test browser draws a scroll bar beside the page; a phone does not.
  expect(found.right).toBeGreaterThanOrEqual(found.width - 16);
  expect(found.background).not.toBe('rgba(0, 0, 0, 0)');
  await page.locator('[data-app-read-change]').scrollIntoViewIfNeeded();
  const last = await page.locator('.app-read-paragraph').last().boundingBox();
  const bar = await page.locator('.app-read-all').boundingBox();
  expect(last!.y + last!.height).toBeLessThanOrEqual(bar!.y + 1);
});

for (const path of ['/de/read/', '/uk/read/', '/ru/read/']) {
  test(`${path}: at 320 px and 200 % text nothing is wider than the screen`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.addInitScript(() => {
      const style = document.createElement('style');
      style.textContent = 'html{font-size:200% !important}';
      const add = (): unknown => (document.documentElement ? document.documentElement.appendChild(style) : setTimeout(add, 0));
      add();
    });
    await typed(page, LETTER, path);
    const wide = await page.evaluate(() => {
      const width = document.documentElement.clientWidth;
      return [...document.querySelectorAll('[data-app-read] *')]
        .filter((e) => e.getClientRects().length > 0 && !e.closest('.sr-only') && e.getBoundingClientRect().right > width + 1)
        .map((e) => e.tagName + '.' + e.getAttribute('class'));
    });
    expect(wide).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  });
}

test('the help has a page “Lesen”, reached from the guide and back', async ({ page }) => {
  await page.goto('/de/help/guide/');
  await page.getByRole('link', { name: 'Lesen', exact: true }).click();
  await expect(page).toHaveURL(/\/de\/help\/guide-read\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Lesen');
  await expect(page.locator('[data-app-root]')).toContainText('Foto und Text bleiben auf Ihrem Gerät.');
  await page.locator('[data-app-back]').click();
  await expect(page).toHaveURL(/\/de\/help\/guide\/$/);
});
