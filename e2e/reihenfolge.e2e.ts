import { expect, PNG, test, neueKachel, fertig } from './hilfen';
import type { Page } from '@playwright/test';

const ORDNUNG = 'navigator-sprechhilfe-ordnung';
const gezeigt = (page: Page) => page.locator('[data-sh-start] [data-sh-kacheln] > li:not([data-sh-aus]):not([data-sh-ausgeblendet])');
const kennungen = (page: Page) => gezeigt(page).evaluateAll((l) => l.map((li) => (li as HTMLElement).dataset.shId!));
const stand = (page: Page) => page.locator('[data-sh-start] .sh-stand');

/** Anordnung aus der Zeit mit getrennter Seite: eine eigene Kachel hinter den 18 mitgelieferten. */
const alt = async (page: Page, pfad: string) => {
  await page.goto(pfad);
  await page.evaluate((key) => {
    const r = [...document.querySelectorAll<HTMLElement>('[data-sh-start] [data-sh-kacheln] > li:not([data-sh-standard-aus])')].map((li) => li.dataset.shId!);
    let h = 0x811c9dc5;
    for (const z of 'Maman') h = Math.imul(h ^ z.charCodeAt(0), 0x01000193);
    localStorage.setItem('navigator-sprechhilfe-saetze', JSON.stringify(['Maman']));
    localStorage.setItem(key, JSON.stringify({ tafel: { r: [...r, `s:${(h >>> 0).toString(36)}`], aus: [] } }));
  }, ORDNUNG);
  await page.reload();
};

for (const [pfad, name] of [['/fr/', 'fr'], ['/de/', 'de']] as const)
  test(`${name}: alte Anordnung rückt auf, ein neues Foto steht am Ende und wird gezeigt`, async ({ page }) => {
    await alt(page, pfad);
    await expect(stand(page)).toContainText('4');
    const erste = await kennungen(page);
    await page.locator('[data-sh-start] [data-sh-seite="1"]').click();
    const zweite = await kennungen(page);
    expect(zweite).toHaveLength(6);
    expect(zweite[0]).toMatch(/^s:/);

    await neueKachel(page);
    await page.locator('[data-sh-bild-hinzu]').click();
    await page.locator('[data-sh-foto-wahl]').setInputFiles(PNG);
    await expect(page.locator('[data-sh-bild-aendern]')).toBeVisible();
    await page.locator('[data-sh-speichern]').click();
    const uebersicht = page.locator('.sh-uebersicht ul');
    await expect(uebersicht.last().locator('[data-kennung^="f:"]')).toBeFocused();
    expect(await uebersicht.evaluateAll((l) => l.map((u) => u.children.length))).toEqual([6, 6, 6, 2]);
    await fertig(page);
    await page.reload();
    expect(await kennungen(page)).toEqual(erste);
    for (let i = 0; i < 3; i++) await page.locator('[data-sh-start] [data-sh-seite="1"]').click();
    expect((await kennungen(page)).at(-1)).toMatch(/^f:/);
  });

test('Die drei Größen teilen dieselbe Folge', async ({ page }) => {
  await alt(page, '/fr/');
  const folgen: string[][] = [];
  for (const groesse of ['standard', 'gross', 'sehr-gross']) {
    await page.evaluate((g) => localStorage.setItem('navigator-sprechhilfe-kachelgroesse', g), groesse);
    await page.reload();
    const alle: string[] = [];
    for (;;) {
      alle.push(...(await kennungen(page)));
      const weiter = page.locator('[data-sh-start] [data-sh-seite="1"]');
      if (await weiter.isDisabled()) break;
      await weiter.click();
    }
    folgen.push(alle);
  }
  expect(folgen[0]).toHaveLength(19);
  expect(folgen[1]).toEqual(folgen[0]);
  expect(folgen[2]).toEqual(folgen[0]);
});
