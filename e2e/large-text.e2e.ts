import { test, expect } from './helpers';

const LONG = 'Ich möchte heute Nachmittag mit meiner Tochter in die Stadt fahren und dort in Ruhe einen Kaffee trinken, bevor wir gemeinsam einkaufen gehen.';

for (const [width, height] of [[320, 568], [375, 667], [390, 844], [768, 1024], [667, 375]] as const)
  // The system font differs per device; Android and Linux run wider than the iPhone.
  for (const font of ['', 'Inter', 'Verdana']) {
  test(`${width}×${height} ${font || 'system font'}: enlarged text never lies under a button in the large view`, async ({ page }) => {
    // Every language at several text sizes: slow machines need longer than the default.
    test.setTimeout(180_000);
    await page.setViewportSize({ width, height });
    for (const path of ['/de/', '/pl/', '/tr/', '/uk/', '/ru/', '/zh/'])
      for (const size of [100, 130, 160, 200]) {
        await page.goto(path);
        await page.addStyleTag({ content: `html { font-size: ${size}% !important; } ${font && `html, body, .app { font-family: ${font}, sans-serif !important; }`}` });
        for (const [index, own] of [[0, ''], [1, ''], [4, ''], [0, LONG]] as const) {
          await page.locator('[data-app-start] .app-tile').nth(index).evaluate((b: HTMLElement) => b.click());
          if (own) await page.locator('[data-app-large-text]').evaluate((e, text) => { e.textContent = text; e.classList.add('app-large-long'); }, own);
          await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))));
          const found = await page.evaluate(() => {
            const inner = document.querySelector<HTMLElement>('.app-large-inner')!;
            const stage = document.querySelector<HTMLElement>('[data-app-large-stage]')!;
            const text = document.querySelector<HTMLElement>('[data-app-large-text]')!;
            const range = document.createRange();
            range.selectNodeContents(text);
            const problems: string[] = [];
            // Every line must be free or reachable by scrolling, never covered.
            for (const share of [0, 0.5, 1]) {
              stage.scrollTop = share * stage.scrollHeight;
              inner.scrollTop = share * inner.scrollHeight;
              const box = stage.getBoundingClientRect();
              const clips = getComputedStyle(stage).overflowY !== 'visible';
              const buttons = [...document.querySelectorAll<HTMLElement>('.app-large-buttons button, .app-large-header > *')].filter((b) => b.offsetParent).map((b) => b.getBoundingClientRect());
              for (const line of range.getClientRects()) {
                const top = clips ? Math.max(line.top, box.top) : line.top;
                const bottom = clips ? Math.min(line.bottom, box.bottom) : line.bottom;
                if (bottom - top < 2) continue;
                if (buttons.some((b) => b.top < bottom - 2 && b.bottom > top + 2 && b.left < line.right && b.right > line.left)) problems.push('covered');
              }
            }
            stage.scrollTop = 0;
            inner.scrollTop = 0;
            const first = range.getClientRects()[0];
            if (first.top < 0) problems.push('beginning out of reach');
            // The sentence is the message: it must be there without scrolling, the picture gives way.
            const area = stage.getBoundingClientRect();
            const last = [...range.getClientRects()].at(-1)!;
            if (!text.classList.contains('app-large-long') && last.bottom > Math.min(area.bottom, innerHeight) + 2) problems.push(`sentence needs scrolling by ${Math.round(last.bottom - Math.min(area.bottom, innerHeight))} of ${Math.round(area.height)}`);
            const wide = [...document.querySelectorAll<HTMLElement>('.app-large-buttons button')].filter((b) => b.offsetParent && b.getBoundingClientRect().right > innerWidth - 4);
            if (wide.length) problems.push('button sticks out');
            if (text.scrollWidth > text.clientWidth + 1) problems.push('too wide');
            return [...new Set(problems)];
          });
          expect.soft(found, `${path} ${size} % tile ${index} ${own ? 'long' : ''}`).toEqual([]);
          await page.locator('[data-app-close]').evaluate((b: HTMLElement) => b.click());
        }
      }
  });
}
