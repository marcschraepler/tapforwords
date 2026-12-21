import { expect, PNG, test, newTile, done } from './helpers';
import type { Page } from '@playwright/test';

const ORDER = 'navigator-sprechhilfe-ordnung';
const shown = (page: Page) => page.locator('[data-sh-start] [data-sh-kacheln] > li:not([data-sh-aus]):not([data-sh-ausgeblendet])');
const uids = (page: Page) => shown(page).evaluateAll((l) => l.map((li) => (li as HTMLElement).dataset.shId!));
const state = (page: Page) => page.locator('[data-sh-start] .sh-stand');

/** Arrangement from the time with a separate page: one own tile after the 18 bundled ones. */
const alt = async (page: Page, path: string) => {
  await page.goto(path);
  await page.evaluate((key) => {
    const r = [...document.querySelectorAll<HTMLElement>('[data-sh-start] [data-sh-kacheln] > li:not([data-sh-standard-aus])')].map((li) => li.dataset.shId!);
    let h = 0x811c9dc5;
    for (const z of 'Maman') h = Math.imul(h ^ z.charCodeAt(0), 0x01000193);
    localStorage.setItem('navigator-sprechhilfe-saetze', JSON.stringify(['Maman']));
    localStorage.setItem(key, JSON.stringify({ tafel: { r: [...r, `s:${(h >>> 0).toString(36)}`], aus: [] } }));
  }, ORDER);
  await page.reload();
};

for (const [path, name] of [['/fr/', 'fr'], ['/de/', 'de']] as const)
  test(`${name}: old arrangement moves up, a new photo is at the end and is shown`, async ({ page }) => {
    await alt(page, path);
    await expect(state(page)).toContainText('4');
    const first = await uids(page);
    await page.locator('[data-sh-start] [data-sh-seite="1"]').click();
    const second = await uids(page);
    expect(second).toHaveLength(6);
    expect(second[0]).toMatch(/^s:/);

    await newTile(page);
    await page.locator('[data-sh-bild-hinzu]').click();
    await page.locator('[data-sh-foto-wahl]').setInputFiles(PNG);
    await expect(page.locator('[data-sh-bild-aendern]')).toBeVisible();
    await page.locator('[data-sh-speichern]').click();
    const overview = page.locator('.sh-uebersicht ul');
    await expect(overview.last().locator('[data-kennung^="f:"]')).toBeFocused();
    expect(await overview.evaluateAll((l) => l.map((u) => u.children.length))).toEqual([6, 6, 6, 2]);
    await done(page);
    await page.reload();
    expect(await uids(page)).toEqual(first);
    for (let i = 0; i < 3; i++) await page.locator('[data-sh-start] [data-sh-seite="1"]').click();
    expect((await uids(page)).at(-1)).toMatch(/^f:/);
  });

test('the three sizes share the same sequence', async ({ page }) => {
  await alt(page, '/fr/');
  const follow: string[][] = [];
  for (const size of ['standard', 'gross', 'sehr-gross']) {
    await page.evaluate((g) => localStorage.setItem('navigator-sprechhilfe-kachelgroesse', g), size);
    await page.reload();
    const all: string[] = [];
    for (;;) {
      all.push(...(await uids(page)));
      const next = page.locator('[data-sh-start] [data-sh-seite="1"]');
      if (await next.isDisabled()) break;
      await next.click();
    }
    follow.push(all);
  }
  expect(follow[0]).toHaveLength(19);
  expect(follow[1]).toEqual(follow[0]);
  expect(follow[2]).toEqual(follow[0]);
});
