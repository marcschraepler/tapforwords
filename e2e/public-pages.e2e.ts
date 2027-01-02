import { test, expect } from './helpers';

const LANGUAGES = ['', 'de/', 'fr/', 'it/', 'sv/', 'es/', 'pt/', 'nl/', 'pl/', 'tr/', 'uk/', 'ru/', 'zh/'];

test('on a computer the column shows headline, description, try instruction and QR code without scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  for (const language of LANGUAGES) {
    await page.goto(`/${language}`);
    for (const part of ['.app-column h1, .app-column h2', '.app-column-description', '.app-column-try', '.app-column-code']) await expect(page.locator(part).first(), `/${language} ${part}`).toBeInViewport({ ratio: 1 });
    expect(await page.locator('.app-column').evaluate((e) => e.scrollWidth - e.clientWidth), language).toBeLessThanOrEqual(0);
  }
});

test('the address on the start page does not look like a link, because it is none; other screens and phones are as before', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  const address = page.locator('.app-column-address');
  for (const [path, line] of [['/de/', 'none'], ['/de/write/', 'underline']] as const) {
    await page.goto(path);
    await expect(address).toHaveCSS('text-decoration-line', line);
    await expect(page.locator('.app-column [data-app-copy]')).toBeVisible();
  }
  await page.goto('/de/');
  expect(await address.evaluate((e) => getComputedStyle(e).color)).toBe(await page.locator('.app-column').evaluate((e) => getComputedStyle(e).color));
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator('.app-column')).toBeHidden();
});

/** What a visitor has to see before scrolling, on the two smallest common computer screens. */
const FIRST_SCREEN: [path: string, parts: string[]][] = [
  ['', ['.app-column-title', '.app-column-description', '.app-column-try', '.app-column-capabilities', '.app-column-features', '.app-column-qr']],
  ['about/', ['.us-welt-anliegen', '.us-welt-prinzipien', '.us-welt-start p', '.app-site-try']],
  ['background/', ['.uh-oben', '.uh-rahmen section:nth-child(1)', '.uh-rahmen section:nth-child(2)', '.app-site-try']],
];
for (const [width, height] of [[1280, 720], [1366, 768]] as const)
  test(`${width} × ${height}: purpose, limits and the way to the app are visible at once in every language`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width, height });
    for (const language of LANGUAGES)
      for (const [path, parts] of FIRST_SCREEN) {
        await page.goto(`/${language}${path}`);
        for (const part of parts) await expect(page.locator(part), `/${language}${path} ${part}`).toBeInViewport({ ratio: 1 });
      }
  });

test('the button in the header opens the app and shows there that it is open; the link below the design decisions opens the documentation', async ({ page }) => {
  for (const path of ['/about/', '/background/', '/de/about/', '/de/background/']) {
    await page.goto(path);
    await page.locator('.app-site-try').focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(new RegExp(`^http://[^/]+${path.startsWith('/de/') ? '/de/' : '/'}$`));
    await expect(page.locator('[data-app-start] .app-tile').first()).toBeVisible();
    await expect(page.locator('.app-site-try')).toHaveAttribute('aria-current', 'page');
  }
  await page.goto('/background/');
  await page.locator('.uh-belege .app-site-link').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#uh-doku-h')).toBeInViewport({ ratio: 1 });
  await expect(page.locator('details[open]')).toHaveCount(0);
});

test('on a computer the header is one row in every language, in the order name, pages, language, button', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  for (const language of LANGUAGES)
    for (const path of ['', 'about/', 'background/']) {
      await page.goto(`/${language}${path}`);
      const boxes = await page.locator('.app-site-header :is(.app-site-brand, .app-site-nav a, .app-site-language-button, .app-site-try)').evaluateAll((all) => all.map((e) => { const r = e.getBoundingClientRect(); return { left: r.left, right: r.right, middle: r.top + r.height / 2, height: r.height }; }));
      expect(boxes).toHaveLength(5);
      for (const [i, box] of boxes.entries()) {
        expect(box.height, `/${language}${path}`).toBeGreaterThanOrEqual(44);
        expect(Math.abs(box.middle - boxes[0]!.middle), `/${language}${path}`).toBeLessThanOrEqual(2);
        if (i) expect(box.left, `/${language}${path}`).toBeGreaterThan(boxes[i - 1]!.right);
      }
    }
});

test('on “About the app” and “For professionals” words of up to 20 letters stay whole in paragraphs', async ({ page }) => {
  for (const path of ['/de/about/', '/de/background/', '/de/help/about/'])
    for (const width of [320, 360, 390, 430]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(path);
      const broken = await page.locator('main :is(p, dd)').evaluateAll((all) => all.flatMap((e) => {
        const range = document.createRange();
        const words: string[] = [];
        const walker = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
        while (walker.nextNode())
          for (const word of walker.currentNode.nodeValue!.matchAll(/(?<!\p{L})\p{L}{9,20}(?!\p{L})/gu)) {
            range.setStart(walker.currentNode, word.index);
            range.setEnd(walker.currentNode, word.index + word[0].length);
            if (new Set([...range.getClientRects()].filter((r) => r.width > 1).map((r) => Math.round(r.top))).size > 1) words.push(word[0]);
          }
        return words;
      }));
      expect(broken, `${path} ${width} px`).toEqual([]);
    }
});

test('beside the column the app still works and its rows lead to boards, drawing, card and research', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  await page.locator('[data-app-start] .app-tile').first().click();
  await expect(page.locator('[data-app-large-text]')).toBeVisible();
  for (const [index, heading] of [[0, /boards/], [1, /draw/], [2, /my-card/]] as const) {
    await page.goto('/');
    await page.locator('.app-column-rows a').nth(index).click();
    await expect(page).toHaveURL(heading);
  }
  await page.goto('/');
  await page.locator('.app-column-professionals a').click();
  await expect(page).toHaveURL(/\/background\/$/);
});

test('the column belongs to the computer, not to the phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.locator('.app-column')).toBeHidden();
});

test('details open and close by keyboard and keep the focus', async ({ page }) => {
  for (const path of ['/about/', '/background/']) {
    await page.goto(path);
    const details = page.locator('details[data-site-disclosure]').first();
    const summary = details.locator('summary');
    await summary.focus();
    await page.keyboard.press('Enter');
    await expect(details).toHaveAttribute('open', '');
    await page.keyboard.press('Space');
    await expect(details).not.toHaveAttribute('open');
    await expect(summary).toBeFocused();
  }
});

for (const id of ['uh-first-use', 'uh-aphasia-card', 'uh-word-finding', 'uh-studien-0-0', 'uh-quellen'])
  test(`an address with #${id} opens the section it is in`, async ({ page }) => {
    await page.goto(`/background/#${id}`);
    const target = page.locator(`[id="${id}"]`);
    await expect(target).toBeInViewport();
    expect(await target.evaluate((e) => e.closest('details')!.open)).toBe(true);
    expect(new URL(page.url()).hash).toBe(`#${id}`);
    await page.goto('/about/');
    await page.goto('/background/');
    await page.evaluate((hash) => { location.hash = hash; }, id);
    await expect(target).toBeInViewport();
  });

for (const [width, size] of [[320, 100], [390, 200], [1280, 200]] as const)
  test(`${width} px, ${size} % text: nothing is cut off in any language, open or closed`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width, height: 844 });
    const wrong: string[] = [];
    for (const language of LANGUAGES)
      for (const path of ['about/', 'background/']) {
        await page.goto(`/${language}${path}`);
        await page.addStyleTag({ content: `html { font-size: ${size}% !important; }` });
        for (const open of [false, true]) {
          const over = await page.evaluate((o) => {
            document.querySelectorAll('details').forEach((d) => { d.open = o; });
            const cut = [...document.querySelectorAll<HTMLElement>('.app-site-main :is(p, li, h1, h2, h3, h4, a, summary, dd)')].filter((e) => e.checkVisibility() && !e.closest('.sr-only') && e.getBoundingClientRect().right > innerWidth + 1);
            return [document.documentElement.scrollWidth - innerWidth, cut.length];
          }, open);
          if (over[0]! > 0 || over[1]! > 0) wrong.push(`/${language}${path} open=${open} ${over.join(' ')}`);
        }
      }
    expect(wrong).toEqual([]);
  });

test('a link from another page of the website to an anchor opens its section', async ({ page }) => {
  await page.goto('/about/');
  await page.evaluate(() => {
    const link = Object.assign(document.createElement('a'), { href: '/background/#uh-aphasia-card', textContent: 'anchor', id: 'to-anchor' });
    document.querySelector('.app-site-main')!.prepend(link);
  });
  await page.locator('#to-anchor').click();
  await expect(page).toHaveURL(/\/background\/#uh-aphasia-card$/);
  await expect(page.locator('#uh-aphasia-card')).toBeInViewport();
});

test('printing shows every section and closes it again afterwards', async ({ page }) => {
  await page.goto('/background/');
  await page.evaluate(() => dispatchEvent(new Event('beforeprint')));
  await expect(page.locator('details[data-site-disclosure]:not([open])')).toHaveCount(0);
  await page.evaluate(() => dispatchEvent(new Event('afterprint')));
  await expect(page.locator('details[data-site-disclosure][open]')).toHaveCount(0);
});

test('the hint beside the app follows between writing, finding a word and the found word', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  const hint = page.locator('.app-column-try');
  const WRITE = '← Write a message to show or have read aloud.';
  const FIND = '← Describe what you mean.';
  await page.goto('/write/');
  await expect(hint).toHaveText(WRITE);
  await page.waitForTimeout(700);
  await page.locator('[data-app-mode="wort-finden"]').click();
  await expect(page.locator('#app-wordfield')).toBeVisible();
  await expect(hint).toHaveText(FIND);
  await page.goBack();
  await expect(page.locator('#app-writefield')).toBeVisible();
  await expect(hint).toHaveText(WRITE);
  await page.goForward();
  await expect(page.locator('#app-wordfield')).toBeVisible();
  await expect(hint).toHaveText(FIND);
  await page.reload();
  await expect(hint).toHaveText(FIND);

  await page.goto('/de/write/#wort-finden');
  await expect(hint).toHaveText('← Beschreiben Sie, was Sie meinen.');
  await page.goto('/#leave');
  await page.goto('/write/#wort=coffee');
  await expect(page.locator('[data-app-board="wort-gefunden"]')).toBeVisible();
  await expect(hint).toBeHidden();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator('.app-column')).toBeHidden();
});

test('beside the selection the hint names the next step, and the way to a board and back works', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  for (const language of LANGUAGES) {
    await page.goto(`/${language}boards/`);
    for (const part of ['.app-column-try', '.app-column-code']) await expect(page.locator(part), `/${language}boards/ ${part}`).toBeInViewport({ ratio: 1 });
    expect(await page.locator('.app-column').evaluate((e) => e.scrollWidth - e.clientWidth), language).toBeLessThanOrEqual(0);
  }
  await page.goto('/boards/');
  await expect(page.locator('.app-column-try')).toHaveText('← Choose a topic.');
  await page.waitForTimeout(700);
  await page.locator('.app-boards a').first().click();
  await expect(page).toHaveURL(/\/boards\/hospital\/$/);
  await expect(page.locator('.app-column-try')).toHaveCount(0);
  await page.goBack();
  await expect(page.locator('.app-column-try')).toHaveText('← Choose a topic.');
});
