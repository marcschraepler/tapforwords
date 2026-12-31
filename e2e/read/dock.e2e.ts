import { expect, test } from './helpers';

/** Approved for the web app: Write, Draw, Read, Settings, in this order (Marc, 31.12.2026). */
const DOCK: [path: string, labels: [string, string, string, string]][] = [
  ['/', ['Write', 'Draw', 'Read', 'Settings']],
  ['/de/', ['Schreiben', 'Zeichnen', 'Lesen', 'Einstellungen']],
  ['/fr/', ['Écrire', 'Dessiner', 'Lire', 'Réglages']],
  ['/it/', ['Scrivi', 'Disegna', 'Leggi', 'Impostazioni']],
  ['/es/', ['Escribir', 'Dibujar', 'Leer', 'Ajustes']],
  ['/pt/', ['Escrever', 'Desenhar', 'Ler', 'Ajustes']],
  ['/nl/', ['Schrijven', 'Tekenen', 'Lezen', 'Instellingen']],
  ['/sv/', ['Skriv', 'Rita', 'Läs', 'Inställningar']],
  ['/pl/', ['Pisz', 'Rysuj', 'Czytaj', 'Ustawienia']],
  ['/tr/', ['Yaz', 'Çiz', 'Oku', 'Ayarlar']],
  ['/uk/', ['Написати', 'Малювати', 'Читати', 'Налаштування']],
  ['/ru/', ['Написать', 'Рисовать', 'Читать', 'Настройки']],
  ['/zh/', ['写字', '画画', '阅读', '设置']],
];
const WIDTHS = [320, 360, 390, 430];

const measured = () =>
  [...document.querySelectorAll<HTMLElement>('[data-app-actions] .app-action')].map((entry) => {
    const word = entry.querySelector('span')!;
    const box = entry.getBoundingClientRect();
    const text = document.createRange();
    text.selectNodeContents(word);
    return {
      label: word.textContent!.trim(),
      top: Math.round(box.top),
      left: Math.round(box.left),
      width: box.width,
      height: box.height,
      lines: Math.round(word.getBoundingClientRect().height / parseFloat(getComputedStyle(word).lineHeight)),
      fits: text.getBoundingClientRect().width <= box.width + 0.5,
      size: parseFloat(getComputedStyle(word).fontSize),
    };
  });

// A phone without the system font shows the stand-in first and the web font a moment later. A row more or less between
// the two would move the answers under the finger.
test('the bar has the same number of rows with the web font and with its stand-in, in every language', async ({ browser, baseURL }) => {
  test.setTimeout(120_000);
  // As on a phone: no classic scrollbar, which would take 15 px from the bar.
  const context = await browser.newContext({ baseURL, viewport: { width: 320, height: 740 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  const rows = async (font: string) => {
    await page.addStyleTag({ content: `html:root .app * { font-family: ${font}, sans-serif !important; }` });
    await page.evaluate(() => document.fonts.ready);
    const counts: number[] = [];
    for (let width = 320; width <= 440; width += 8) {
      await page.setViewportSize({ width, height: 740 });
      counts.push(await page.evaluate(() => new Set([...document.querySelectorAll('[data-app-actions] .app-action')].map((e) => Math.round(e.getBoundingClientRect().top))).size));
    }
    return counts;
  };
  for (const [path] of DOCK) {
    await page.goto(path);
    expect(await rows("'Inter'"), path).toEqual(await rows("'Inter Fallback'"));
  }
  await context.close();
});

for (const [path, labels] of DOCK) {
  test(`${path}: Write, Draw, Read, Settings, each word whole, at every phone width`, async ({ page }) => {
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 740 });
      await page.goto(path);
      const entries = await page.evaluate(measured);
      expect(entries.map((e) => e.label), `${width}px`).toEqual(labels);
      for (const e of entries) {
        expect(e.lines, `${e.label} at ${width}px`).toBe(1);
        expect(e.fits, `${e.label} at ${width}px`).toBe(true);
        expect(e.height, `${e.label} at ${width}px`).toBeGreaterThanOrEqual(44);
        expect(e.width, `${e.label} at ${width}px`).toBeGreaterThanOrEqual(44);
        // Nothing is made smaller to fit: where four words are too wide, the second pair moves below the first.
        expect(e.size, `${e.label} at ${width}px`).toBe(17);
      }
      // One row, or two rows of two: reading order stays the order on the screen, and no entry stands alone.
      const rows = [...new Set(entries.map((e) => e.top))];
      expect([1, 2], `${width}px`).toContain(rows.length);
      if (rows.length === 2) expect(entries.map((e) => e.top), `${width}px`).toEqual([rows[0], rows[0], rows[1], rows[1]]);
      for (const row of rows) {
        const inRow = entries.filter((e) => e.top === row);
        expect(inRow.map((e) => e.left), `${width}px`).toEqual([...inRow.map((e) => e.left)].sort((a, b) => a - b));
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${width}px`).toBe(true);
    }
  });
}

test('every entry opens its page, and “Zurück” returns to the home page', async ({ page }) => {
  for (const [link, target] of [['write', '/de/write/'], ['draw', '/de/draw/'], ['read', '/de/read/'], ['settings', '/de/help/']] as const) {
    await page.goto('/de/');
    await page.locator(`[data-app-${link}-link]`).click();
    await expect(page).toHaveURL(new RegExp(`${target}$`));
    await page.locator('[data-app-back]').click();
    await expect(page).toHaveURL(/\/de\/$/);
  }
});

test('the bar stays a column on the left in landscape, with all four entries', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto('/de/');
  const entries = await page.evaluate(measured);
  expect(entries.map((e) => e.label)).toEqual(['Schreiben', 'Zeichnen', 'Lesen', 'Einstellungen']);
  expect(new Set(entries.map((e) => e.left)).size).toBe(1);
  expect(entries.map((e) => e.top)).toEqual([...entries.map((e) => e.top)].sort((a, b) => a - b));
  for (const e of entries) expect(e.height).toBeGreaterThanOrEqual(44);
  expect(entries.at(-1)!.top + entries.at(-1)!.height).toBeLessThanOrEqual(390);
});
