import { expect, offlineBereit, PNG, test } from './hilfen';
import type { Page } from '@playwright/test';

const KEY = 'navigator-sprechhilfe-darstellung';
const DUNKEL = 'rgb(18, 24, 32)';
const grund = (page: Page) => page.locator('.sh').evaluate((e) => getComputedStyle(e).backgroundColor);
const waehle = (page: Page, wahl: string) => page.addInitScript(([k, w]) => localStorage.getItem(k!) ?? localStorage.setItem(k!, w!), [KEY, wahl]);

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

test('Wahl in den Einstellungen gilt sofort, überall und nach dem Neuladen', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/de/help/');
  const hell = await grund(page);
  expect(hell).not.toBe(DUNKEL);
  const zeile = page.getByRole('link', { name: /^Darstellung/ });
  await expect(zeile).toContainText('Hell');
  await zeile.click();
  await page.getByRole('radio', { name: 'Dunkel' }).click();
  await expect(page.getByRole('radio', { name: 'Dunkel' })).toHaveAttribute('aria-checked', 'true');
  await expect(page).toHaveURL(/\/help\/appearance\/$/);
  expect(await grund(page)).toBe(DUNKEL);
  await page.locator('a.sh-zurueck').click();
  await expect(page).toHaveURL(/\/de\/help\/$/);
  await expect(page.getByRole('link', { name: /^Darstellung/ })).toContainText('Dunkel');
  expect(await grund(page)).toBe(DUNKEL);
  for (const pfad of ['/de/', '/de/write/', '/fr/', '/de/my-card/']) {
    await page.goto(pfad);
    expect(await grund(page), pfad).toBe(DUNKEL);
  }
  await page.goto('/de/help/appearance/');
  await page.getByRole('radio', { name: 'Hell' }).click();
  expect(await grund(page)).toBe(hell);
});

test('„Systemeinstellung“ folgt dem Gerät ohne Neuladen', async ({ page }) => {
  await waehle(page, 'system');
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/de/');
  expect(await grund(page)).not.toBe(DUNKEL);
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect.poll(() => grund(page)).toBe(DUNKEL);
  await page.emulateMedia({ colorScheme: 'light' });
  await expect.poll(() => grund(page)).not.toBe(DUNKEL);
});

test('Auswahl per Tastatur', async ({ page }) => {
  await page.goto('/de/help/appearance/');
  await page.getByRole('radio', { name: 'Hell' }).focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('radio', { name: 'Dunkel' })).toBeFocused();
  await expect(page.getByRole('radio', { name: 'Dunkel' })).toHaveAttribute('aria-checked', 'true');
  expect(await grund(page)).toBe(DUNKEL);
});

test('die Seite ist schon beim ersten Zeichnen dunkel', async ({ page }) => {
  await waehle(page, 'dunkel');
  await page.addInitScript(() => {
    const w = window as unknown as { erste?: boolean };
    new MutationObserver((_, o) => {
      if (!document.body) return;
      w.erste = document.documentElement.classList.contains('dark');
      o.disconnect();
    }).observe(document, { childList: true, subtree: true });
  });
  await page.goto('/de/');
  expect(await page.evaluate(() => (window as unknown as { erste?: boolean }).erste)).toBe(true);
});

for (const [breite, hoehe] of [[320, 568], [390, 844], [667, 375], [768, 1024]] as const) {
  test(`Kacheln stehen dunkel genau dort, wo sie hell stehen (${breite}×${hoehe})`, async ({ page }) => {
    await page.setViewportSize({ width: breite, height: hoehe });
    await page.goto('/de/');
    const lage = () =>
      page.locator('.sh-kachel:visible, .sh-jn-knopf, .sh-kachel:visible .sh-wort, .sh-aktion').evaluateAll((l) => l.map((e) => { const r = e.getBoundingClientRect(); return [e.textContent!.trim(), r.x, r.y, r.width, r.height].map((z) => (typeof z === 'number' ? Math.round(z) : z)); }));
    const hell = await lage();
    expect(hell.length).toBeGreaterThan(10);
    await page.evaluate((k) => localStorage.setItem(k, 'dunkel'), KEY);
    await page.reload();
    expect(await grund(page)).toBe(DUNKEL);
    expect(await lage()).toEqual(hell);
  });
}

test('Bilder und Fotos behalten ihre Farben', async ({ page }) => {
  await waehle(page, 'dunkel');
  await page.goto('/de/');
  const bild = page.locator('.sh-kachel .sh-bild:visible').first();
  expect(await bild.evaluate((e) => { const s = getComputedStyle(e); return [s.filter, s.mixBlendMode, s.opacity, s.backgroundColor]; })).toEqual(['none', 'normal', '1', 'rgb(255, 255, 255)']);
  await page.getByRole('button', { name: 'Kacheln anpassen' }).click();
  await page.getByRole('button', { name: 'Neue Kachel' }).click();
  await page.locator('#sh-neuer-satz').fill('Mein Garten');
  await page.locator('input[type=file]').first().setInputFiles(PNG);
  const foto = page.locator('[data-sprechhilfe] dialog[open] img:visible').first();
  await expect(foto).toBeVisible();
  expect(await foto.evaluate((e) => { const s = getComputedStyle(e); return [s.filter, s.mixBlendMode, s.opacity]; })).toEqual(['none', 'normal', '1']);
});

test('gedruckt wird immer hell', async ({ page }) => {
  const farben = () =>
    page.evaluate(() =>
      [...document.querySelectorAll('.sh, .sh *, body')].filter((e) => e.getClientRects().length).map((e) => { const s = getComputedStyle(e); return [e.tagName, s.color, s.backgroundColor, s.borderTopColor].join(' '); }),
    );
  for (const pfad of ['/de/help/print-board/', '/de/my-card/print/', '/de/']) {
    await page.goto(pfad);
    await page.evaluate((k) => localStorage.removeItem(k), KEY);
    await page.reload();
    await page.emulateMedia({ media: 'print' });
    const hell = await farben();
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(255, 255, 255)');
    await page.evaluate((k) => localStorage.setItem(k, 'dunkel'), KEY);
    await page.reload();
    expect(await page.locator('html').getAttribute('class')).toContain('dark');
    expect(await farben(), pfad).toEqual(hell);
    await page.emulateMedia({ media: 'screen' });
  }
});

test('das Sperrbild ist in beiden Darstellungen dasselbe', async ({ page }) => {
  const karte = { kopf: 'aphasie', eigen: '', schwer: [], bitten: ['zeit'], eigeneBitte: '', dank: false, name: 'Erika Muster', kontaktName: '', kontaktTelefon: '', aufSperrbild: true };
  await page.addInitScript((k) => localStorage.setItem('navigator-sprechhilfe-karte', JSON.stringify(k)), karte);
  const bild = async () => {
    await page.goto('/de/aphasia-card/');
    const link = page.locator('a[data-sh-bild-speichern]');
    await expect(link).toHaveAttribute('href', /^blob:/);
    return link.evaluate(async (a) => {
      const b = await crypto.subtle.digest('SHA-256', await (await fetch((a as HTMLAnchorElement).href)).arrayBuffer());
      return [...new Uint8Array(b)].join();
    });
  };
  const hell = await bild();
  await page.evaluate((k) => localStorage.setItem(k, 'dunkel'), KEY);
  expect(await bild()).toBe(hell);
});

test('offline bleibt die Darstellung wählbar', async ({ page, context }) => {
  await page.goto('/de/');
  await offlineBereit(page);
  await context.setOffline(true);
  await page.goto('/de/help/appearance/');
  await page.getByRole('radio', { name: 'Dunkel' }).click();
  await page.goto('/de/');
  expect(await grund(page)).toBe(DUNKEL);
  await context.setOffline(false);
});

test.describe('am Rechner', () => {
  test.use({ viewport: { width: 1440, height: 900 }, hasTouch: false, isMobile: false });
  test('nur die App im Handyrahmen wird dunkel, nicht die Website', async ({ page }) => {
    await page.goto('/de/');
    const website = () => page.evaluate(() => [document.body, document.querySelector('header')!, document.querySelector('footer')!].map((e) => { const s = getComputedStyle(e); return [s.color, s.backgroundColor]; }));
    const vorher = await website();
    await page.evaluate((k) => localStorage.setItem(k, 'dunkel'), KEY);
    await page.reload();
    expect(await grund(page)).toBe(DUNKEL);
    expect(await website()).toEqual(vorher);
    await page.getByRole('link', { name: 'Über die App' }).first().click();
    await expect(page).toHaveURL(/about/);
    expect(await page.locator('html').evaluate((e) => [e.classList.contains('dark'), getComputedStyle(e).colorScheme])).toEqual([false, 'light only']);
  });
});
