import { readdirSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { expect, newTile, PNG, test, tileManager } from './helpers';
import { layoutFaults, show, type View } from './layout-audit';

test.use({
  permissions: ['microphone'],
  launchOptions: { args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] },
});

const LANGUAGES = ['de', 'en', 'fr', 'it', 'es', 'pt', 'nl', 'sv', 'pl', 'tr', 'uk', 'ru', 'zh'];
const base = (language: string) => (language === 'en' ? '/' : `/${language}/`);

const VIEWS: View[] = [
  { width: 320, height: 568 },
  { width: 360, height: 740, inter: true },
  { width: 320, height: 568, text: 200, wide: true },
  { width: 390, height: 844, dark: true },
  { width: 390, height: 844, text: 150, inter: true },
  { width: 430, height: 932, inter: true },
  { width: 667, height: 375 },
  { width: 768, height: 1024 },
  { width: 1280, height: 800 },
  { width: 320, height: 568, text: 200, inter: true },
  { width: 390, height: 844, text: 200, inter: true },
  { width: 320, height: 568, larger: true, inter: true },
  { width: 390, height: 844, larger: true, inter: true },
  { width: 667, height: 375, larger: true, inter: true },
  { width: 768, height: 1024, larger: true, inter: true },
  { width: 390, height: 844, text: 150, larger: true, inter: true },
];

/** For the other languages: the sizes at which a longer word runs out of space first. */
const BRIEF = [0, 1, 2, 3, 6, 8, 9, 11, 12].map((i) => VIEWS[i]!);

/** Long words and a long sentence, as people write them; nothing about them can be shortened by the app. */
const LONG = 'Donaudampfschifffahrtsgesellschaft: Ich möchte heute Nachmittag mit meiner Tochter in die Stadt fahren und dort in Ruhe einen Kaffee trinken.';

const tap = (page: Page, selector: string) => page.locator(selector).first().evaluate((e: HTMLElement) => e.click());

/** Everything a person can have in front of them that has no address of its own. */
const STATES: Record<string, (page: Page) => Promise<void>> = {
  board: async () => undefined,
  'large view': async (page) => tap(page, '[data-app-start] .app-tile'),
  'large view with a long own sentence': async (page) => tap(page, `[data-app-start] [data-sentence="${LONG}"]`),
  'arranging tiles': tileManager,
  'hidden tiles': async (page) => {
    await page.evaluate(() => localStorage.setItem('navigator-sprechhilfe-ordnung', JSON.stringify({ tafel: { r: ['hilfe'], aus: ['langsamer', 'nicht-das', 'entscheiden', 'mit-mir-reden', 'verstehe'], fest: true } })));
    await page.reload();
    await tileManager(page);
    await tap(page, '[data-app-arrange-hidden]');
    await expect(page.locator('[data-app-unhide]')).toHaveCount(5);
  },
  'question before discarding the order': async (page) => {
    await tileManager(page);
    await page.locator('.app-arrange-tile').nth(0).click();
    await page.locator('.app-arrange-tile').nth(1).click();
    await tap(page, '[data-app-arrange-leave]');
    await expect(page.locator('dialog[data-app-alarm]')).toBeVisible();
  },
  'new tile, empty': newTile,
  'new tile with photo and long text': async (page) => {
    await newTile(page);
    await page.locator('#app-new-sentence').fill(LONG);
    await page.locator('input[type=file]').first().setInputFiles(PNG);
    await expect(page.locator('[data-app-current-image] img')).toBeVisible();
  },
  'choosing a picture': async (page) => {
    await newTile(page);
    await tap(page, '[data-app-image-add]');
  },
  'choosing a symbol': async (page) => {
    await newTile(page);
    await tap(page, '[data-app-image-add]');
    await tap(page, '[data-app-symbol-choice]');
  },
  recording: async (page) => {
    await newTile(page);
    await tap(page, '[data-app-recording-open]');
    await tap(page, '[data-app-record]');
    await expect(page.locator('[data-app-record]')).toHaveAttribute('data-running', 'true');
    await page.waitForTimeout(1200);
    await tap(page, '[data-app-record]');
    await expect(page.locator('[data-app-recording-listen]')).toBeVisible();
  },
  'recording refused': async (page) => {
    await page.evaluate(() => (navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('', 'NotAllowedError'))));
    await newTile(page);
    await tap(page, '[data-app-recording-open]');
    await tap(page, '[data-app-record]');
    await expect(page.locator('[data-app-record]')).toHaveAttribute('data-running', 'false');
  },
  'question before discarding': async (page) => {
    await newTile(page);
    await page.locator('#app-new-sentence').fill(LONG);
    await tap(page, '[data-app-sheet-close]');
    await expect(page.locator('dialog[data-app-alarm]')).toBeVisible();
  },
  'editing a saved tile': async (page) => {
    await tap(page, `[data-app-start] [data-sentence="${LONG}"]`);
    await tap(page, '[data-app-large-edit]');
    await expect(page.locator('dialog[data-app-sheet]')).toBeVisible();
  },
  'question before loading a backup': async (page) => {
    await page.goto(`${new URL(page.url()).pathname}help/backup/`);
    await page.locator('[data-app-backup-file]').setInputFiles({ name: 's.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ typ: 'x' })) });
    await page.locator('dialog[data-app-restore]').evaluate((d: HTMLDialogElement) => d.open || d.showModal());
  },
  'question before resetting the whole app': async (page) => {
    await page.goto(`${new URL(page.url()).pathname}help/reset/`);
    await tap(page, '[data-app-full]');
    await expect(page.locator('[data-app-full-confirm]')).toBeVisible();
  },
  'writing with the message that text is missing': async (page) => {
    await tap(page, '[data-app-write-link]');
    // On a slow machine the first tap can come before the new page listens.
    await expect(async () => {
      await tap(page, '[data-app-show]');
      await expect(page.locator('[data-app-empty]')).toBeVisible({ timeout: 500 });
    }).toPass();
  },
};

/** Faults with the views in which they occur, so that one report shows everything. */
async function look(page: Page, where: string, views = VIEWS, ignore?: RegExp): Promise<void> {
  const found = new Map<string, string[]>();
  for (const view of views) {
    await show(page, view);
    // The widest font of all at 200 %: everything must be readable and reachable, but long words may break.
    const torn = view.wide ? /^word torn/ : undefined;
    for (const fault of await layoutFaults(page)) if (!ignore?.test(fault) && !torn?.test(fault)) found.set(fault, [...(found.get(fault) ?? []), `${view.width}×${view.height} ${view.text ?? 100} %${view.larger ? ' larger' : ''}`]);
  }
  expect.soft([...found].map(([fault, at]) => `${fault} [${at.join(', ')}]`), where).toEqual([]);
}

for (const language of LANGUAGES) {
  test(`${language}: nothing is cut, covered or too small in any state of the board`, async ({ page }) => {
    test.setTimeout(180_000);
    await page.addInitScript((text) => {
      localStorage.setItem('navigator-sprechhilfe-erstinfo', 'gesehen');
      localStorage.setItem('navigator-sprechhilfe-saetze', JSON.stringify([text]));
    }, LONG);
    for (const [name, open] of Object.entries(STATES)) {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto('about:blank');
      await page.goto(base(language));
      await open(page);
      await look(page, `${language}, ${name}`);
    }
  });
}

/** Every built page, so that a new one is checked without anybody adding it here. */
const PAGES = readdirSync('dist', { recursive: true, encoding: 'utf8' })
  .filter((file) => file.endsWith('index.html'))
  .map((file) => `/${file.slice(0, -'index.html'.length)}`)
  .sort();
const languageOf = (path: string) => /^\/(de|fr|it|es|pt|nl|sv|pl|tr|uk|ru|zh)\//.exec(path)?.[1] ?? 'en';

for (const language of LANGUAGES) {
  test(`${language}: every page fits, and the board does not jump while it loads`, async ({ page }) => {
    test.setTimeout(180_000);
    const pages = PAGES.filter((path) => languageOf(path) === language);
    expect(pages.length).toBeGreaterThan(40);
    await page.addInitScript(() => {
      localStorage.setItem('navigator-sprechhilfe-erstinfo', 'gesehen');
      const w = window as unknown as { shift: number; moved: string[] };
      w.shift = 0;
      w.moved = [];
      new PerformanceObserver((list) => {
        for (const e of list.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean; sources: { node: Node | null; previousRect: DOMRect; currentRect: DOMRect }[] })[]) {
          if (e.hadRecentInput) continue;
          w.shift += e.value;
          // Happens rarely and only on the CI machines: the report has to say what moved.
          const box = (r: DOMRect) => `${Math.round(r.y)}/${Math.round(r.width)}×${Math.round(r.height)}`;
          w.moved.push(`${e.value.toFixed(4)} at ${Math.round(e.startTime)} ms: ${e.sources.map((x) => `${x.node instanceof Element ? x.node.getAttribute('class') ?? x.node.nodeName : x.node?.textContent} ${box(x.previousRect)} → ${box(x.currentRect)}`).join(', ')}`);
        }
      }).observe({ type: 'layout-shift', buffered: true });
    });
    for (const path of pages) {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready.then(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)))));
      // Only where people tap at once. On pages for reading the value depends on how fast the machine loads the font.
      if (path === base(language)) {
        const { shift, moved } = await page.evaluate(() => { const { shift, moved } = window as unknown as { shift: number; moved: string[] }; return { shift, moved }; });
        expect.soft(shift, `${path} jumps while loading: ${moved.join('; ')}`).toBeLessThan(0.04);
      }
      await look(page, path, language === 'de' ? VIEWS : BRIEF);
    }
  });
}

for (const language of LANGUAGES)
  test(`${language}: words on the tiles stay whole in every tile size, on every sheet`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto(base(language));
    for (const size of ['standard', 'gross', 'sehr-gross'])
      for (const board of ['', 'boards/home/', 'boards/doctor/', 'boards/travel/', 'boards/office/']) {
        await page.evaluate((s) => localStorage.setItem('navigator-sprechhilfe-kachelgroesse', s), size);
        await page.goto(`${base(language)}${board}`);
        const next = page.locator('[data-app-page="1"]').first();
        for (let sheet = 1; ; sheet++) {
          for (const view of [{ width: 320, height: 568, inter: true }, { width: 360, height: 740, inter: true }, { width: 390, height: 844, text: 150, inter: true }, { width: 1280, height: 800 }]) {
            await show(page, view);
            expect.soft((await layoutFaults(page)).filter((f) => f.startsWith('word')), `${board || 'home'} ${size} sheet ${sheet}, ${view.width} px`).toEqual([]);
          }
          if (!(await next.isVisible()) || !(await next.isEnabled())) break;
          await next.evaluate((b: HTMLElement) => b.click());
        }
      }
  });

for (const [width, height] of [[320, 568], [412, 800], [820, 1180]] as const) {
  test(`${width} px: way back, title, text and cards of the settings share one left edge`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.addInitScript(() => localStorage.setItem('navigator-sprechhilfe-erstinfo', 'gesehen'));
    for (const path of PAGES.filter((p) => /^\/de\/(help|my-card|legal-notice|privacy)\//.test(p))) {
      await page.goto(path);
      const off = await page.evaluate(() => {
        const visible = (e: Element) => e.getClientRects().length > 0 && e.getBoundingClientRect().width > 1;
        // A paragraph waiting for its message has no text and so no edge.
        const empty = (e: Element) => e.matches('p') && !e.textContent!.trim();
        // The text, not the box around it: padding would hide a shift.
        const left = (e: Element) => {
          const text = document.createRange();
          text.selectNodeContents(e);
          return (e.matches('p, h1, h2, h3, address, legend') ? text : e).getBoundingClientRect().left;
        };
        const edge = left(document.querySelector('.app-bar-below .app-title')!);
        const inside = '.app-list-group, .app-article-steps, .app-article-note, .sk-idcard, .std-blatt, li, label, dialog, [class*="skd-"], .app-message';
        const blocks = [...document.querySelectorAll('.app-content :is(p, h2, h3, address, legend, textarea, .app-list-group, .app-article-steps, .app-article-note, .app-button-main)')].filter(
          (e) => visible(e) && !empty(e) && !e.parentElement!.closest(inside) && getComputedStyle(e).textAlign !== 'center',
        );
        const arrow = document.querySelector('.app-bar-below .app-back path');
        return [...(arrow && visible(arrow) ? [arrow] : []), ...blocks]
          .filter((e) => Math.abs(left(e) - edge) > 1.5)
          .map((e) => `${e.tagName}.${e.getAttribute('class')} ${left(e)} instead of ${edge}`);
      });
      expect.soft(off, path).toEqual([]);
    }
  });
}

for (const path of ['help/print-board/', 'my-card/print/']) {
  test(`print view ${path}: nothing is cut on A4 in any language`, async ({ page }) => {
    await page.addInitScript((text) => localStorage.setItem('navigator-sprechhilfe-saetze', JSON.stringify([text])), LONG);
    for (const language of LANGUAGES) {
      await page.emulateMedia({ media: 'screen' });
      await page.goto(base(language) + path);
      await page.waitForTimeout(300);
      await page.emulateMedia({ media: 'print' });
      // A4 less the usual margins, at 96 dpi. Paper has no controls.
      await look(page, `${language}, ${path}`, [{ width: 718, height: 1047 }], /^(control|cannot)/);
    }
  });
}

test('the check itself notices every kind of fault', async ({ page }) => {
  const faults = async (html: string) => {
    await page.setContent(`<!doctype html><meta name="viewport" content="width=device-width"><body style="margin:0;font:16px sans-serif">${html}`);
    return (await layoutFaults(page)).join('\n');
  };
  await page.setViewportSize({ width: 320, height: 568 });
  const button = (style: string, text = 'Weiter') => `<button style="${style}">${text}</button>`;
  expect(await faults(`<p>Text</p>${button('width:80px;height:48px')}`)).toBe('');
  expect(await faults('<div style="width:400px;height:20px"></div>')).toContain('80 px too wide');
  expect(await faults('<p style="width:60px;overflow:hidden;white-space:nowrap">Aphasiekarte zeigen</p>')).toContain('text cut at the side');
  expect(await faults('<p style="width:90px;height:20px;overflow:hidden">Aphasiekarte zeigen und lesen</p>')).toContain('text cut in height');
  expect(await faults('<p style="width:20px;overflow-wrap:anywhere">Tippen</p>')).toContain('word torn apart');
  expect(await faults('<p style="width:90px;font:700 17px sans-serif;overflow-wrap:anywhere">Krankenhaus und Pflege</p>')).toContain('word broken: “Krankenhaus”');
  expect(await faults('<p style="width:140px;font:700 17px sans-serif;overflow-wrap:anywhere">Krankenhaus und Pflege</p>')).not.toContain('word broken');
  expect(await faults(button('width:80px;height:30px'))).toContain('control only 80 × 30 px');
  expect(await faults(button('width:80px;height:48px') + button('width:80px;height:48px;margin-left:-20px', 'Zurück'))).toContain('controls overlap');
  expect(await faults(`${button('width:80px;height:48px')}<div style="position:fixed;inset:0;background:#fff">Hinweis</div>`)).toContain('cannot be reached');
});
