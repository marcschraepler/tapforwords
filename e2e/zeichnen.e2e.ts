import type { Page } from '@playwright/test';
import { test, expect, fertig } from './hilfen';

const SCHLUESSEL = 'navigator-sprechhilfe-zeichnung';
const flaeche = (page: Page) => page.locator('[data-sh-zeichenflaeche]');
const rueckgaengig = (page: Page) => page.locator('[data-sh-zeichnen-zurueck]');
const leeren = (page: Page) => page.locator('[data-sh-zeichnen-leeren]');
const gespeichert = (page: Page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? 'null') as { striche: unknown[] } | null, SCHLUESSEL);
const tinte = (page: Page) =>
  flaeche(page).evaluate((c: HTMLCanvasElement) => {
    const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i]! > 0) n++;
    return n;
  });

async function strich(page: Page, punkte: [number, number][]): Promise<void> {
  const r = (await flaeche(page).boundingBox())!;
  const [x0, y0] = punkte[0]!;
  await page.mouse.move(r.x + x0, r.y + y0);
  await page.mouse.down();
  for (const [x, y] of punkte.slice(1)) await page.mouse.move(r.x + x, r.y + y, { steps: 4 });
  await page.mouse.up();
}

test('Zeichnen: Strich, Punkt, Rückgängig, Leeren und Zurückholen, bleibt nach Neuladen und Drehen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/de/');
  await page.locator('[data-sh-zeichnen-link]').click();
  await expect(page).toHaveURL(/\/de\/draw\/$/);
  await expect(page.locator('h1')).toHaveText('Zeichnen');
  // Nach dem Seitenwechsel richtet sich die Fläche erst ein (Standardgröße eines Canvas: 300 × 150).
  await expect.poll(() => flaeche(page).evaluate((c: HTMLCanvasElement) => c.height)).toBeGreaterThan(150);
  // Solange der Seitenübergang läuft, liegt sein Bild über der Seite.
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running'));
  await expect(rueckgaengig(page)).toHaveAttribute('aria-disabled', 'true');
  await expect(leeren(page)).toHaveAttribute('aria-disabled', 'true');
  // Die Fläche füllt den Platz zwischen Kopf und Knöpfen; nichts scrollt.
  const r = (await flaeche(page).boundingBox())!;
  expect(r.height).toBeGreaterThan(450);
  await expect(rueckgaengig(page)).toBeInViewport();
  expect(await page.evaluate(() => document.scrollingElement!.scrollHeight - innerHeight)).toBeLessThanOrEqual(1);

  await strich(page, [[40, 60], [120, 140], [200, 90]]);
  await strich(page, [[250, 250]]);
  await expect.poll(async () => (await gespeichert(page))?.striche.length).toBe(2);
  expect(await tinte(page)).toBeGreaterThan(100);
  await expect(rueckgaengig(page)).toHaveAttribute('aria-disabled', 'false');

  await rueckgaengig(page).click();
  await expect.poll(async () => (await gespeichert(page))?.striche.length).toBe(1);

  await leeren(page).click();
  await expect(leeren(page)).toHaveAttribute('aria-disabled', 'true');
  await expect(rueckgaengig(page)).toHaveAttribute('aria-disabled', 'false');
  expect(await tinte(page)).toBe(0);
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await rueckgaengig(page).click();
  await expect.poll(async () => (await gespeichert(page))?.striche.length).toBe(1);
  const vorher = await tinte(page);
  expect(vorher).toBeGreaterThan(100);

  await page.reload();
  await expect.poll(() => tinte(page)).toBeGreaterThan(100);
  await expect(rueckgaengig(page)).toHaveAttribute('aria-disabled', 'false');

  await page.setViewportSize({ width: 844, height: 390 });
  await expect.poll(() => tinte(page)).toBeGreaterThan(30);
  await expect(rueckgaengig(page)).toBeInViewport();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(() => tinte(page)).toBe(vorher);
  expect((await gespeichert(page))?.striche.length).toBe(1);
});

test('Zeichnen: Zurück führt auf das zuvor offene Blatt der Tafel', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/de/');
  const stand = page.locator('[data-sh-stand]');
  await page.locator('[data-sh-seite="1"]').click();
  await page.locator('[data-sh-seite="1"]').click();
  await expect(stand).toHaveText(/^3 /);
  await page.locator('[data-sh-zeichnen-link]').click();
  await expect(flaeche(page)).toBeVisible();
  await page.locator('a.sh-zurueck').click();
  await expect(stand).toHaveText(/^3 /);
});

test('Zeichnen: ein zweiter Finger zeichnet nicht und zoomt nicht', async ({ page }) => {
  await page.goto('/de/draw/');
  expect(await flaeche(page).evaluate((c) => getComputedStyle(c).touchAction)).toBe('none');
  await flaeche(page).evaluate((c) => {
    const r = c.getBoundingClientRect();
    const ev = (typ: string, id: number, x: number) => c.dispatchEvent(new PointerEvent(typ, { pointerId: id, pointerType: 'touch', isPrimary: id === 1, clientX: r.left + x, clientY: r.top + 50, bubbles: true }));
    ev('pointerdown', 1, 20);
    ev('pointerdown', 2, 200);
    ev('pointermove', 2, 240);
    ev('pointermove', 1, 60);
    ev('pointerup', 2, 240);
    ev('pointerup', 1, 60);
  });
  await expect.poll(async () => (await gespeichert(page))?.striche.length).toBe(1);
});

test('Zeichnen ist ohne Netz erreichbar und schickt keine Inhalte weg', async ({ page }) => {
  const anfragen: string[] = [];
  page.on('request', (a) => a.method() !== 'GET' && anfragen.push(a.url()));
  await page.goto('/de/draw/');
  await strich(page, [[30, 30], [90, 90]]);
  await page.locator('a.sh-zurueck').click();
  expect(anfragen.filter((u) => !u.includes('/__stoerung'))).toEqual([]);
});

for (const [breite, hoehe] of [[320, 568], [390, 844], [844, 390]] as const) {
  for (const sprache of ['de', 'en', 'es', 'fr', 'it', 'nl', 'pl', 'pt', 'sv']) {
    test(`Leiste und Zeichnen ${sprache} ${breite}×${hoehe}: nichts abgeschnitten`, async ({ page }) => {
      await page.setViewportSize({ width: breite, height: hoehe });
      await page.goto(sprache === 'en' ? '/' : `/${sprache}/`);
      const ueberlauf = (auswahl: string) =>
        page.locator(auswahl).evaluateAll((els) => els.filter((e) => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1).map((e) => e.textContent?.trim()));
      await expect(page.locator('.sh-aktion').first()).toBeVisible();
      expect(await ueberlauf('.sh-aktion, .sh-aktion span')).toEqual([]);
      expect(await ueberlauf('.sh-blaettern button, .sh-stand')).toEqual([]);
      await page.locator('[data-sh-zeichnen-link]').click();
      await expect(flaeche(page)).toBeVisible();
      expect(await ueberlauf('.sh-zeichen-knoepfe .sh-knopf, .sh-zeichen-knoepfe span')).toEqual([]);
      await expect(leeren(page)).toBeInViewport();
      const f = (await flaeche(page).boundingBox())!;
      expect(f.width * f.height).toBeGreaterThan(breite * hoehe * 0.3);
    });
  }
}

test('Blättern: Seite 1 ohne „Zurück“, ab Seite 2 mit; Seitenzahl, „Weiter“ und Leiste bleiben an ihrem Platz', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/de/');
  const weiter = page.locator('[data-sh-seite="1"]');
  const leiste = page.locator('.sh-aktionen');
  const lage = async () => [(await weiter.boundingBox())!, (await leiste.boundingBox())!, (await page.locator('[data-sh-stand]').boundingBox())!].map((b) => [Math.round(b.x), Math.round(b.y), Math.round(b.width)]);
  await expect(page.locator('[data-sh-anordnen-start]')).toHaveCount(0);
  await expect(page.locator('[data-sh-seite="-1"]')).toBeDisabled();
  const eins = await lage();
  await weiter.click();
  await expect(page.locator('[data-sh-seite="-1"]')).toBeEnabled();
  expect(await lage()).toEqual(eins);
  // Je Größe 2, 4 oder 6 Kacheln auf einem Blatt: Leiste und „Weiter“ springen nicht.
  for (const groesse of ['2', '4', '6']) {
    await page.evaluate((g) => localStorage.setItem('navigator-sprechhilfe-kachelgroesse', g), groesse);
    await page.goto('/de/');
    expect((await lage())[1], groesse).toEqual(eins[1]);
  }
});

test('Neue Kachel in der Kachelverwaltung, erreichbar auch über „Meine Kacheln“ in den Einstellungen', async ({ page }) => {
  await page.goto('/de/help/');
  await page.getByRole('link', { name: 'Meine Kacheln' }).click();
  await expect(page.locator('[data-sprechhilfe]')).toHaveAttribute('data-sh-modus', 'anordnen');
  const neu = page.locator('[data-sh-kachel-neu]');
  await expect(neu).toBeVisible();
  await neu.click();
  await page.locator('#sh-neuer-satz').fill('Mein Garten');
  await page.locator('[data-sh-neu] [type="submit"]').click();
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await expect(page.locator('.sh-anordnen-kachel', { hasText: 'Mein Garten' })).toBeVisible();
  await fertig(page);
  await expect(neu).toBeHidden();
  await expect(page.locator('.sh-aktionen [data-sh-kachel-neu]')).toHaveCount(0);
});

for (const [breite, hoehe, dunkel] of [[320, 568, false], [390, 844, true]] as const)
  test(`Erste Seite ${breite} px${dunkel ? ', dunkel' : ''}: führt von jeder Seite direkt zu Seite 1 und steht immer am selben Platz`, async ({ page }) => {
    await page.setViewportSize({ width: breite, height: hoehe });
    if (dunkel) await page.addInitScript(() => localStorage.setItem('navigator-sprechhilfe-darstellung', 'dunkel'));
    await page.goto('/de/');
    const erste = page.getByRole('button', { name: 'Zur ersten Seite' });
    const stand = page.locator('[data-sh-start] [data-sh-stand]');
    await expect(erste).toBeVisible();
    await expect(erste).toHaveAttribute('aria-disabled', 'true');
    const kasten = (await erste.boundingBox())!;
    expect(Math.min(kasten.width, kasten.height)).toBeGreaterThanOrEqual(44);
    await erste.click({ force: true });
    await expect(stand).toHaveText(/^1 von/);
    const gesamt = Number((await stand.textContent())!.split(' ').at(-1));
    for (let ziel = 2; ziel <= gesamt; ziel++) {
      for (let i = 1; i < ziel; i++) await page.locator('[data-sh-start] [data-sh-seite="1"]').click();
      await expect(stand).toHaveText(`${ziel} von ${gesamt}`);
      expect(await erste.boundingBox()).toEqual(kasten);
      await expect(erste).toHaveAttribute('aria-disabled', 'false');
      await erste.click();
      await expect(stand).toHaveText(`1 von ${gesamt}`);
    }
    await page.locator('[data-sh-start] [data-sh-seite="1"]').click();
    await page.getByRole('heading', { level: 1 }).click();
    await expect(stand).toHaveText(`1 von ${gesamt}`);
  });
