import { writeFileSync } from 'node:fs';
import { test, expect, done, tileManager } from './helpers';

/** With TFW_PDF_DIR the PDFs land in this folder for visual inspection. */
const FOLDER = process.env.TFW_PDF_DIR;

for (const count of [18, 30, 50]) {
  test(`board printing with ${count} tiles: rows stay whole, the page count fits`, async ({ page }) => {
    await page.goto('/de/help/print-board/');
    if (count > 18) {
      // Counted below: on a slow machine the page may not have drawn its tiles yet.
      await expect(page.locator('.std-feld')).toHaveCount(18);
      // Unhidden library tiles turn the 18 default tiles into the larger board.
      await page.evaluate((n) => {
        const all = Object.keys(JSON.parse(document.getElementById('app-print-data')!.textContent ?? '{}'));
        const fallbackValue = [...document.querySelectorAll('.std-feld')].length;
        const extra = all.slice(-(n - fallbackValue));
        localStorage.setItem('navigator-sprechhilfe-ordnung', JSON.stringify({ tafel: { r: [], aus: [], ein: extra } }));
      }, count);
      await page.reload();
    }
    await expect(page.locator('[data-app-print]')).toHaveAttribute('aria-disabled', 'false');
    await expect(page.locator('.std-feld')).toHaveCount(count);
    await page.emulateMedia({ media: 'print' });
    const rules = await page.locator('.std-reihe').first().evaluate((e) => getComputedStyle(e).breakInside);
    expect(rules).toBe('avoid');
    const pdf = await page.pdf({ preferCSSPageSize: true, format: 'A4' });
    const pages = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) ?? []).length;
    const rows = Math.ceil(count / 3);
    // Answers 22 mm plus at least 55 mm per row on 269 mm usable height.
    expect(pages).toBeGreaterThanOrEqual(Math.ceil((22 + rows * 55) / 269));
    expect(pages).toBeLessThanOrEqual(Math.ceil((22 + rows * 75) / 269) + 1);
    if (FOLDER) writeFileSync(`${FOLDER}/tafel-${count}.pdf`, pdf);
  });
}

test('board printing: the app header is absent in print, the source line is there', async ({ page }) => {
  await page.goto('/de/help/print-board/');
  await expect(page.locator('[data-app-print]')).toHaveAttribute('aria-disabled', 'false');
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.app-bar').first()).toBeHidden();
  await expect(page.locator('.std-herkunft')).toBeVisible();
  await expect(page.locator('[data-app-print]')).toBeHidden();
});

test('board printing: preview and paper put every tile in the same place, on every width', async ({ page }) => {
  await page.goto('/de/help/print-board/');
  await expect(page.locator('[data-app-print]')).toHaveAttribute('aria-disabled', 'false');
  /** Column and row of each tile, read from where it lies. */
  const places = () =>
    page.locator('.std-feld').evaluateAll((tiles) => {
      const boxes = tiles.map((e) => e.getBoundingClientRect());
      const steps = (values: number[]) => [...new Set(values.map(Math.round))].sort((a, b) => a - b);
      const [columns, rows] = [steps(boxes.map((b) => b.left)), steps(boxes.map((b) => b.top))];
      return tiles.map((e, i) => `${rows.indexOf(Math.round(boxes[i]!.top))}/${columns.indexOf(Math.round(boxes[i]!.left))} ${e.querySelector('strong')!.textContent}`);
    });
  await page.emulateMedia({ media: 'print' });
  await page.setViewportSize({ width: 718, height: 1047 });
  const paper = await places();
  expect(paper[17]).toMatch(/^5\/2 /);
  await page.emulateMedia({ media: 'screen' });
  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    expect(await places(), `${width} px`).toEqual(paper);
  }
});

test('board printing: preview and paper follow the order saved in “My start page”; there is nothing to arrange here', async ({ page }) => {
  const names = () => page.locator('.std-feld strong').allTextContents();
  await page.goto('/de/help/print-board/');
  await expect(page.locator('.std-feld')).toHaveCount(18);
  const before = await names();
  await page.goto('/de/');
  await tileManager(page);
  const tiles = page.locator('.app-arrange-tile');
  await tiles.nth(0).click();
  await tiles.nth(13).click();
  await done(page);
  await page.goto('/de/help/print-board/');
  const after = before.map((name, i) => (i === 0 ? before[13] : i === 13 ? before[0] : name));
  await expect.poll(names).toEqual(after);
  await page.emulateMedia({ media: 'print' });
  expect(await names()).toEqual(after);
  await expect(page.locator('[data-swap]')).toHaveCount(0);
});

test('board printing: the purpose is explained on the screen only, with one button', async ({ page }) => {
  await page.goto('/de/help/print-board/');
  const purpose = page.getByText('Drucken Sie Ihre Kacheln in ihrer aktuellen Reihenfolge.');
  await expect(purpose).toBeVisible();
  await expect(page.locator('main button:visible')).toHaveCount(1);
  await page.emulateMedia({ media: 'print' });
  await expect(purpose).toBeHidden();
});
