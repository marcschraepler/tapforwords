import type { Page } from '@playwright/test';
import { test, expect, kachelverwaltung } from './hilfen';

const reihenfolge = (page: Page) =>
  page.evaluate(() => [...document.querySelectorAll<HTMLElement>('[data-sh-start] [data-sh-kacheln] > li[data-sh-id]:not([data-sh-ausgeblendet])')].map((li) => li.dataset.shId ?? ''));
const getauscht = (r: string[], a: string, b: string) => r.map((k) => (k === a ? b : k === b ? a : k));

/** Vorläufige Reihenfolge in der Übersicht; die Tafel selbst ändert sich erst mit „Fertig“. */
const entwurf = (page: Page) => page.locator('.sh-anordnen-kachel').evaluateAll((alle) => alle.map((k) => (k as HTMLElement).dataset.kennung ?? ''));

const kachel = (page: Page, id: string) => page.locator(`.sh-anordnen-kachel[data-kennung="${id}"]`);
const sh = (page: Page) => page.locator('[data-sprechhilfe]');
const fertig = (page: Page) => page.locator('[data-sh-anordnen-fertig]').click();

async function mitte(page: Page, id: string) {
  const r = (await kachel(page, id).boundingBox())!;
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
}

async function oeffne(page: Page) {
  await page.goto('/de/');
  await kachelverwaltung(page);
  await expect(sh(page)).toHaveAttribute('data-sh-modus', 'anordnen');
}

/** Echte Berührungen über das DevTools-Protokoll: Nur sie scrollen und lösen `pointercancel` aus wie ein Finger. */
async function finger(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  const sende = (type: 'touchStart' | 'touchMove' | 'touchEnd', p?: { x: number; y: number }) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [p] : [] });
  return {
    ab: (p: { x: number; y: number }) => sende('touchStart', p),
    auf: () => sende('touchEnd'),
    nach: async (von: { x: number; y: number }, bis: { x: number; y: number }) => {
      for (let i = 1; i <= 10; i++) await sende('touchMove', { x: von.x + ((bis.x - von.x) * i) / 10, y: von.y + ((bis.y - von.y) * i) / 10 });
    },
  };
}

/** Die Großansicht nimmt Tipps in den ersten Momenten nicht an, damit der Tipp auf die Kachel nicht durchschlägt. */
async function oeffneBlatt(page: Page, id: string) {
  await page.locator(`[data-sh-kacheln] > li[data-sh-id="${id}"] .sh-kachel`).click();
  await expect(page.locator('dialog.sh-gross[open]')).toBeVisible();
  await page.waitForTimeout(700);
  await page.locator('[data-sh-gross-bearbeiten]').click();
  await expect(page.locator('dialog.sh-blatt[open]')).toBeVisible();
}

test('Maus: Ziehen tauscht nur zwei Plätze, nach „Fertig“ bleibt es auch nach dem Neuladen', async ({ page }) => {
  await oeffne(page);
  const vorher = await reihenfolge(page);
  expect(vorher).toHaveLength(18);
  const [a, b] = [vorher[7], vorher[0]];
  const [von, bis] = [await mitte(page, a), await mitte(page, b)];
  await page.mouse.move(von.x, von.y);
  await page.mouse.down();
  await page.mouse.move(bis.x, bis.y, { steps: 8 });
  await expect(kachel(page, b)).toHaveAttribute('data-sh-ziel', '');
  await page.mouse.up();
  const erwartet = getauscht(vorher, a, b);
  expect(await entwurf(page)).toEqual(erwartet);
  expect(await reihenfolge(page)).toEqual(vorher);
  await expect(kachel(page, a)).toHaveAttribute('aria-pressed', 'false');
  await fertig(page);
  await expect(sh(page)).not.toHaveAttribute('data-sh-modus', 'anordnen');
  expect(await reihenfolge(page)).toEqual(erwartet);
  await page.reload();
  expect(await reihenfolge(page)).toEqual(erwartet);
});

test('Finger: halten, von Seite 3 nach Seite 1 ziehen, die Ansicht scrollt am Rand mit', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await oeffne(page);
  const vorher = await reihenfolge(page);
  const [a, b] = [vorher[16], vorher[1]];
  await kachel(page, a).scrollIntoViewIfNeeded();
  const f = await finger(page);
  const von = await mitte(page, a);
  await f.ab(von);
  await expect(page.locator('.sh-anordnen-schatten')).toBeVisible();
  const oben = { x: 280, y: (await page.locator('header.sh-leiste').boundingBox())!.height + 8 };
  await f.nach(von, oben);
  await expect.poll(() => page.evaluate(() => Math.round(window.scrollY))).toBe(0);
  await f.nach(oben, await mitte(page, b));
  await expect(kachel(page, b)).toHaveAttribute('data-sh-ziel', '');
  await f.auf();
  expect(await entwurf(page)).toEqual(getauscht(vorher, a, b));
});

test('Finger: zügiges Wischen scrollt und verschiebt nichts, langsames Tippen wählt', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await oeffne(page);
  const vorher = await reihenfolge(page);
  const f = await finger(page);
  const von = await mitte(page, vorher[4]);
  await f.ab(von);
  await f.nach(von, { x: von.x, y: von.y - 200 });
  await f.auf();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(50);
  expect(await entwurf(page)).toEqual(vorher);
  await page.waitForTimeout(500);
  await f.ab(await mitte(page, vorher[9]));
  await page.waitForTimeout(900);
  await f.auf();
  await expect(kachel(page, vorher[9])).toHaveAttribute('aria-pressed', 'true');
});

test('Antippen: zwei Kacheln tauschen sofort, „Rückgängig“ nimmt jeden Schritt zurück', async ({ page }) => {
  await oeffne(page);
  const vorher = await reihenfolge(page);
  await kachel(page, 'hilfe').click();
  await kachel(page, vorher[12]).click();
  const einmal = getauscht(vorher, 'hilfe', vorher[12]);
  expect(await entwurf(page)).toEqual(einmal);
  await kachel(page, 'durst').click();
  await kachel(page, 'toilette').click();
  await page.locator('[data-sh-anordnen-zurueck]').click();
  expect(await entwurf(page)).toEqual(einmal);
  await page.locator('[data-sh-anordnen-zurueck]').click();
  expect(await entwurf(page)).toEqual(vorher);
  await fertig(page);
  await expect(sh(page)).not.toHaveAttribute('data-sh-modus', 'anordnen');
  await expect(page.locator('[data-sh-einstellungen-link]')).toBeFocused();
});

test('Zurück im Anordnen-Modus verwirft die Änderungen und lädt die Tafel nicht neu', async ({ page }) => {
  await page.goto('/de/');
  await page.evaluate(() => ((window as unknown as { __marke: number }).__marke = 1));
  const vorher = await reihenfolge(page);
  await oeffneBlatt(page, 'hilfe');
  await page.locator('[data-sh-position]').click();
  await expect(kachel(page, 'hilfe')).toHaveAttribute('aria-pressed', 'true');
  await kachel(page, 'durst').click();
  expect(await entwurf(page)).not.toEqual(vorher);
  await page.goBack();
  await expect(sh(page)).not.toHaveAttribute('data-sh-modus', 'anordnen');
  expect(await reihenfolge(page)).toEqual(vorher);
  expect(await page.evaluate(() => (window as unknown as { __marke?: number }).__marke)).toBe(1);
});

test('Aus dem Blatt: Kachel ist vorgewählt, nach „Fertig“ zeigt die Tafel sie am neuen Platz', async ({ page }) => {
  await page.goto('/de/');
  await oeffneBlatt(page, 'hilfe');
  await page.locator('[data-sh-position]').click();
  await expect(kachel(page, 'hilfe')).toHaveAttribute('aria-pressed', 'true');
  const vorher = await reihenfolge(page);
  await kachel(page, vorher[13]).click();
  await fertig(page);
  await expect(sh(page)).not.toHaveAttribute('data-sh-modus', 'anordnen');
  expect((await reihenfolge(page)).indexOf('hilfe')).toBe(13);
  await expect(page.locator('[data-sh-kacheln] > li[data-sh-id="hilfe"] .sh-kachel')).toBeFocused();
});

test('Nur mit der Tastatur: wählen, tauschen, Escape verwirft', async ({ page }) => {
  await oeffne(page);
  await kachel(page, 'hilfe').focus();
  await page.keyboard.press('Enter');
  await kachel(page, 'durst').focus();
  await page.keyboard.press('Enter');
  expect((await entwurf(page)).indexOf('durst')).toBe(0);
  await expect(kachel(page, 'hilfe')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(sh(page)).not.toHaveAttribute('data-sh-modus', 'anordnen');
  expect((await reihenfolge(page)).indexOf('hilfe')).toBe(0);
});

for (const [breite, hoehe] of [[320, 568], [375, 812], [667, 375], [768, 1024], [1440, 900]] as const)
  for (const pfad of ['/de/', '/pl/'])
    test(`${breite}×${hoehe} ${pfad}: nichts ragt seitlich heraus, Knöpfe stehen im Bild`, async ({ page }) => {
      await page.setViewportSize({ width: breite, height: hoehe });
      await page.goto(pfad);
      // Im Querformat steht die Zeile zum Blättern unter den Kacheln und scrollt mit.
      if (hoehe > 400) await expect(page.locator('[data-sh-einstellungen-link]')).toBeInViewport({ ratio: 1 });
      await kachelverwaltung(page);
      await expect(page.locator('.sh-anordnen-kachel')).toHaveCount(18);
      const zuBreit = await page.evaluate(() =>
        [...document.querySelectorAll('.sh-anordnen-kachel, .sh-anordnen, .sh-anordnen button, .sh-anordnen-wort')].filter((e) => e.scrollWidth > e.clientWidth + 1).length,
      );
      expect(zuBreit).toBe(0);
      await expect(page.locator('[data-sh-anordnen-fertig]')).toBeInViewport({ ratio: 1 });
    });

for (const breite of [320, 360, 375])
  test(`${breite} px: kein Wort bricht mittendrin um, in keiner Sprache`, async ({ page }) => {
    await page.setViewportSize({ width: breite, height: 812 });
    for (const pfad of ['/de/', '/', '/fr/', '/it/', '/es/', '/pt/', '/nl/', '/sv/', '/pl/']) {
      await page.goto(pfad);
      await page.evaluate(() => document.fonts.ready);
      await kachelverwaltung(page);
      await expect(page.locator('.sh-anordnen-kachel')).toHaveCount(18);
      const gebrochen = await page.locator('.sh-anordnen-wort').evaluateAll((alle) =>
        alle.flatMap((el) => {
          const text = el.firstChild as Text;
          return [...text.data.matchAll(/\S+/g)].filter((wort) => {
            const bereich = document.createRange();
            bereich.setStart(text, wort.index);
            bereich.setEnd(text, wort.index + wort[0].length);
            return new Set([...bereich.getClientRects()].map((r) => Math.round(r.top))).size > 1;
          }).map((wort) => wort[0]);
        }),
      );
      expect(gebrochen, pfad).toEqual([]);
    }
  });

for (const breite of [320, 360, 375, 430])
  for (const groesse of ['standard', 'gross'])
    test(`${breite} px, ${groesse}: Seitenzahl in der Mitte, Seite 1 mit gesperrtem „Zurück“ und ohne Regler; nichts springt`, async ({ page }) => {
      await page.setViewportSize({ width: breite, height: 812 });
      await page.addInitScript((g) => localStorage.setItem('navigator-sprechhilfe-kachelgroesse', g), groesse);
      for (const pfad of ['/de/', '/', '/fr/', '/it/', '/es/', '/pt/', '/nl/', '/sv/', '/pl/']) {
        await page.goto(pfad);
        await page.evaluate(() => document.fonts.ready);
        const leiste = page.locator('[data-sh-start] [data-sh-blaettern]');
        expect(await leiste.locator('button:visible').count(), pfad).toBe(3);
        await expect(leiste.locator('[data-sh-anfang]'), pfad).toHaveAttribute('aria-disabled', 'true');
        await expect(page.locator('[data-sh-anordnen-start], .sh-seitengruppe'), pfad).toHaveCount(0);
        await expect(page.locator('[data-sh-start] [data-sh-seite="-1"]'), pfad).toBeDisabled();
        const lage = (s: string) => page.locator(`[data-sh-start] ${s}`).evaluate((e) => [Math.round(e.getBoundingClientRect().x), Math.round(e.getBoundingClientRect().y), Math.round(e.getBoundingClientRect().width)]);
        const mitte = async () => page.locator('[data-sh-start] .sh-mitte').evaluate((e) => {
          const r = e.getBoundingClientRect();
          const l = e.parentElement!.getBoundingClientRect();
          return Math.round(r.left + r.width / 2 - (l.left + l.width / 2));
        });
        expect(Math.abs(await mitte()), pfad).toBeLessThanOrEqual(1);
        const weiter = await lage('[data-sh-seite="1"]');
        const stand = await lage('[data-sh-stand]');
        await page.locator('[data-sh-start] [data-sh-seite="1"]').click();
        expect(await lage('[data-sh-seite="1"]'), pfad).toEqual(weiter);
        expect(await lage('[data-sh-stand]'), pfad).toEqual(stand);
        const zurueck = await lage('[data-sh-seite="-1"]');
        expect(zurueck[2], pfad).toBeCloseTo(weiter[2]!, 0);
        const probleme = await page.locator('[data-sh-start] [data-sh-blaettern]').evaluate((leiste) => {
          const alle = [...leiste.querySelectorAll(':scope > *')].filter((e) => (e as HTMLElement).offsetWidth && getComputedStyle(e).visibility !== 'hidden');
          const rand = leiste.getBoundingClientRect().right + 1;
          return alle.flatMap((e, i) => {
            const r = e.getBoundingClientRect();
            const stoesst = alle.slice(i + 1).some((f) => {
              const q = f.getBoundingClientRect();
              return r.left < q.right - 1 && q.left < r.right - 1 && r.top < q.bottom - 1 && q.top < r.bottom - 1;
            });
            return stoesst || r.right > rand || e.scrollWidth > e.clientWidth + 1 ? [e.textContent!.trim()] : [];
          });
        });
        expect(probleme, pfad).toEqual([]);
      }
    });

test('Nur eine Seite: „Anpassen“ bleibt erreichbar, Blättern fehlt', async ({ page }) => {
  await page.goto('/de/');
  const alle = await reihenfolge(page);
  await page.evaluate((r) => localStorage.setItem('navigator-sprechhilfe-ordnung', JSON.stringify({ tafel: { r, aus: r.slice(4) } })), alle);
  await page.reload();
  await expect(page.locator('[data-sh-start] [data-sh-seite="1"]')).toBeHidden();
  await kachelverwaltung(page);
  await expect(page.locator('.sh-uebersicht h2')).toHaveText(['Startseite']);
  await expect(page.locator('[data-sh-blaettern]')).toBeHidden();
});

test('Ausgeblendete Kacheln holt „Kacheln anpassen“ zurück, auch wenn alle ausgeblendet sind', async ({ page }) => {
  await oeffne(page);
  await page.locator('[data-sh-anordnen-abbrechen]').click();
  await page.evaluate(() => {
    const ids = [...document.querySelectorAll<HTMLElement>('[data-sh-start] [data-sh-kacheln] > li[data-sh-id]')].map((li) => li.dataset.shId);
    localStorage.setItem('navigator-sprechhilfe-ordnung', JSON.stringify({ tafel: { r: ids, aus: ids } }));
  });
  await page.reload();
  await kachelverwaltung(page);
  const zurueckholen = page.locator('[data-sh-anordnen-ausgeblendete]');
  await zurueckholen.click();
  await page.locator('[data-sh-einblenden]').first().click();
  await page.locator('[data-sh-ausgeblendete-zu]').click();
  await expect(page.locator('.sh-anordnen-kachel')).toHaveCount(1);
  await expect(zurueckholen).toBeVisible();
});

test('Der Hinweis wechselt nach dem ersten Tipp, ohne dass Kacheln rutschen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await oeffne(page);
  const hinweis = page.locator('[data-sh-anordnen-text]');
  await expect(hinweis).toHaveText('Zwei Kacheln antippen, um sie zu tauschen.');
  const vorher = await mitte(page, 'durst');
  await kachel(page, 'hilfe').click();
  await expect(hinweis).toHaveText('Zweite Kachel antippen.');
  expect(await mitte(page, 'durst')).toEqual(vorher);
});

for (const [breite, hoehe] of [[320, 568], [375, 812], [667, 375], [768, 1024]])
  for (const groesse of ['standard', 'sehr-gross'])
    test(`${breite}×${hoehe}, ${groesse}: Beim Blättern bleiben „Weiter“ und ab Seite 2 „Zurück“ und Seitenzahl stehen`, async ({ page }) => {
      await page.setViewportSize({ width: breite, height: hoehe });
      await page.addInitScript((g) => {
        localStorage.setItem('navigator-sprechhilfe-kachelgroesse', g);
        localStorage.setItem('navigator-sprechhilfe-saetze', JSON.stringify(Array.from({ length: 6 }, (_, i) => `Eigener Satz ${i}`)));
      }, groesse);
      for (const pfad of ['/de/', '/', '/fr/', '/it/', '/es/', '/pt/', '/nl/', '/sv/', '/pl/']) {
        await page.goto(pfad);
        await page.evaluate(() => document.fonts.ready);
        const { seiten, abweichung, zuKlein } = await page.locator('[data-sh-start] [data-sh-blaettern]').evaluate((leiste) => {
          const immer = ['.sh-anfang', '[data-sh-seite="1"]', '.sh-stand'];
          const spaeter = ['[data-sh-seite="-1"]'];
          const weiter = leiste.querySelector<HTMLButtonElement>('[data-sh-seite="1"]')!;
          const lagen: Record<string, number[]>[] = [];
          const miss = (w: string) => {
            const links = leiste.getBoundingClientRect();
            const r = leiste.querySelector(w)!.getBoundingClientRect();
            return [r.left - links.left, r.top - links.top, r.width, r.height];
          };
          const erste = Object.fromEntries(immer.map((w) => [w, miss(w)]));
          for (;;) {
            lagen.push(Object.fromEntries([...immer, ...spaeter].map((w) => [w, miss(w)])));
            if (weiter.disabled) break;
            weiter.click();
          }
          const ab2 = lagen.slice(1);
          return {
            seiten: lagen.length,
            abweichung: [
              ...immer.filter((w) => lagen.some((l) => l[w].some((v, i) => Math.abs(v - lagen[0][w][i]) > 0.5))),
              ...spaeter.filter((w) => ab2.some((l) => l[w].some((v, i) => Math.abs(v - ab2[0][w][i]) > 0.5))),
            ],
            zuKlein: ['.sh-anfang', '[data-sh-seite="1"]'].filter((w) => erste[w][2] && Math.min(erste[w][2], erste[w][3]) < 44),
          };
        });
        expect(seiten, pfad).toBeGreaterThan(groesse === 'standard' ? 2 : 9);
        expect(abweichung, pfad).toEqual([]);
        expect(zuKlein, pfad).toEqual([]);
      }
    });

test('Große Schrift und große Kacheln: Die Seitennavigation ragt in keiner Sprache heraus', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    localStorage.setItem('navigator-sprechhilfe-kachelgroesse', 'gross');
    addEventListener('DOMContentLoaded', () => (document.documentElement.style.fontSize = '24px'));
  });
  for (const pfad of ['/de/', '/', '/fr/', '/it/', '/es/', '/pt/', '/nl/', '/sv/', '/pl/']) {
    await page.goto(pfad);
    await page.evaluate(() => document.fonts.ready);
    const zuBreit = await page.locator('[data-sh-start] [data-sh-blaettern]').evaluate((leiste) =>
      [leiste, ...leiste.children].filter((e) => e.scrollWidth > e.clientWidth + 1).length);
    expect(zuBreit, pfad).toBe(0);
  }
});

for (const ausgang of ['abbrechen', 'fertig', 'zurueck-taste'])
  test(`Ausgang „${ausgang}“ führt auf die vorher gezeigte Kachelseite`, async ({ page }) => {
    await page.goto('/de/');
    await page.locator('[data-sh-start] [data-sh-seite="1"]').click();
    const stand = page.locator('[data-sh-start] [data-sh-stand]');
    await expect(stand).toHaveText('2 von 3');
    const vorher = await reihenfolge(page);
    await kachelverwaltung(page);
    await kachel(page, 'hilfe').click();
    await kachel(page, vorher[15]).click();
    // Die Zurück-Taste führt erst in die Einstellungen, deren „Zurück“ dann auf die Tafel.
    if (ausgang === 'zurueck-taste') {
      await page.goBack();
      await expect(page).toHaveURL(/\/de\/help\/$/);
      await page.locator('[data-sh-zurueck]').click();
    } else await page.locator(`[data-sh-anordnen-${ausgang}]`).click();
    await expect(sh(page)).not.toHaveAttribute('data-sh-modus', 'anordnen');
    await expect(stand).toHaveText('2 von 3');
    if (ausgang !== 'zurueck-taste') await expect(page.locator('[data-sh-einstellungen-link]')).toBeFocused();
    const erwartet = ausgang === 'fertig' ? getauscht(vorher, 'hilfe', vorher[15]) : vorher;
    expect(await reihenfolge(page)).toEqual(erwartet);
    await page.reload();
    expect(await reihenfolge(page)).toEqual(erwartet);
  });

for (const [breite, hoehe, schrift] of [[320, 568, 16], [375, 812, 16], [390, 844, 24], [667, 375, 16]])
  test(`${breite}×${hoehe}, Schrift ${schrift}: „Abbrechen“ steht rechts neben der Überschrift und bleibt beim Scrollen sichtbar`, async ({ page }) => {
    await page.setViewportSize({ width: breite, height: hoehe });
    await page.addInitScript((px) => addEventListener('DOMContentLoaded', () => (document.documentElement.style.fontSize = `${px}px`)), schrift);
    for (const pfad of ['/de/', '/', '/fr/', '/it/', '/es/', '/pt/', '/nl/', '/sv/', '/pl/']) {
      await page.goto(`${pfad}#kacheln-anordnen`);
      await expect(sh(page)).toHaveAttribute('data-sh-modus', 'anordnen');
      const knopf = page.locator('[data-sh-anordnen-abbrechen]');
      const [k, u] = [(await knopf.boundingBox())!, (await page.locator('.sh-titel').boundingBox())!];
      expect(Math.min(k.width, k.height), pfad).toBeGreaterThanOrEqual(44);
      expect(k.x, pfad).toBeGreaterThanOrEqual(u.x + u.width - 1);
      expect(Math.abs(k.y + k.height / 2 - u.y - u.height / 2), pfad).toBeLessThan(4);
      expect(k.x + k.width, pfad).toBeLessThanOrEqual(breite);
      expect(await page.locator('.sh-titel').evaluate((e) => e.scrollWidth - e.clientWidth), pfad).toBeLessThanOrEqual(0);
      await page.locator('.sh-anordnen-kachel').last().scrollIntoViewIfNeeded();
      await expect(knopf, pfad).toBeInViewport({ ratio: 1 });
    }
  });

const groesse = (page: Page, wert: string) => page.locator(`[data-sh-groesse-wahl="${wert}"]`);
const sichtbar = (page: Page) => page.locator('[data-sh-kacheln] > li:not([data-sh-aus]):not([data-sh-ausgeblendet])');

test('Größe und Reihenfolge: gemeinsam gespeichert, auch nach dem Neuladen; alle Kacheln bleiben', async ({ page }) => {
  await oeffne(page);
  const vorher = await reihenfolge(page);
  await groesse(page, 'gross').click();
  await expect(page.locator('.sh-uebersicht section')).toHaveCount(5);
  await kachel(page, 'hilfe').click();
  await kachel(page, 'durst').click();
  await fertig(page);
  await expect(sh(page)).not.toHaveAttribute('data-sh-modus', 'anordnen');
  for (let i = 0; i < 2; i++) {
    await expect(sichtbar(page)).toHaveCount(4);
    await expect(page.locator('[data-sh-stand]')).toHaveText('1 von 5');
    await expect(page.locator('[data-sh-anfang]')).toBeVisible();
    expect(await reihenfolge(page)).toEqual(getauscht(vorher, 'hilfe', 'durst'));
    await page.reload();
  }
});

for (const weg of ['Abbrechen', 'Zurück', 'Escape'])
  test(`${weg} verwirft Größe und Reihenfolge`, async ({ page }) => {
    await oeffne(page);
    const vorher = await reihenfolge(page);
    await groesse(page, 'sehr-gross').click();
    await kachel(page, 'hilfe').click();
    await kachel(page, 'durst').click();
    if (weg === 'Abbrechen') await page.getByRole('button', { name: weg }).click();
    else if (weg === 'Zurück') {
      // Zurück führt in die Einstellungen, aus denen die Kachelverwaltung geöffnet wurde; deren „Zurück“ auf die Tafel.
      await page.goBack();
      await page.locator('[data-sh-zurueck]').click();
    } else await page.keyboard.press('Escape');
    await expect(sh(page)).not.toHaveAttribute('data-sh-modus', 'anordnen');
    await expect(sichtbar(page)).toHaveCount(6);
    expect(await reihenfolge(page)).toEqual(vorher);
    expect(await page.evaluate(() => localStorage.getItem('navigator-sprechhilfe-kachelgroesse'))).toBeNull();
  });

test('Größe mit den Pfeiltasten wählen; Screenreader hören Gruppe, Zahl und Name', async ({ page }) => {
  await oeffne(page);
  const gruppe = page.getByRole('radiogroup', { name: 'Kacheln pro Seite' });
  await gruppe.getByRole('radio', { name: '6 Standard' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(gruppe.getByRole('radio', { name: '4 Groß' })).toBeChecked();
  await expect(gruppe.getByRole('radio', { name: '4 Groß' })).toBeFocused();
  await expect(page.locator('.sh-uebersicht section')).toHaveCount(5);
});

test('Die Kacheln der Übersicht behalten bei jeder Größe ihre Maße', async ({ page }) => {
  for (const [breite, hoehe] of [[375, 812], [768, 1024]]) {
    await page.setViewportSize({ width: breite, height: hoehe });
    await oeffne(page);
    const masse = async () => {
      const r = (await kachel(page, 'hilfe').boundingBox())!;
      return [Math.round(r.width), Math.round(r.height)];
    };
    const vorher = await masse();
    for (const g of ['gross', 'sehr-gross']) {
      await groesse(page, g).click();
      expect(await masse(), g).toEqual(vorher);
    }
  }
});

for (const [breite, hoehe, schrift] of [[320, 568, 16], [375, 812, 16], [390, 844, 24], [667, 375, 16]])
  test(`${breite}×${hoehe}, Schrift ${schrift}: Die Größenauswahl bleibt in allen Sprachen kompakt und lesbar`, async ({ page }) => {
    await page.setViewportSize({ width: breite, height: hoehe });
    await page.addInitScript((px) => addEventListener('DOMContentLoaded', () => (document.documentElement.style.fontSize = `${px}px`)), schrift);
    for (const pfad of ['/de/', '/', '/fr/', '/it/', '/es/', '/pt/', '/nl/', '/sv/', '/pl/']) {
      await page.goto(`${pfad}#kacheln-anordnen`);
      await expect(sh(page)).toHaveAttribute('data-sh-modus', 'anordnen');
      await page.evaluate(() => document.fonts.ready);
      const knoepfe = await page.locator('[data-sh-groesse-wahl]').evaluateAll((alle) => alle.map((k) => {
        const r = k.getBoundingClientRect();
        const name = k.querySelector('.sh-groesse-name')!;
        const bruch = [...name.textContent!.matchAll(/\S+/g)].some((wort) => {
          const b = document.createRange();
          b.setStart(name.firstChild!, wort.index);
          b.setEnd(name.firstChild!, wort.index + wort[0].length);
          return new Set([...b.getClientRects()].map((x) => Math.round(x.top))).size > 1;
        });
        return { oben: Math.round(r.top), klein: Math.min(r.width, r.height) < 44, hoehe: r.height, ueber: k.scrollWidth > k.clientWidth + 1 || r.right > innerWidth, bruch };
      }));
      expect(new Set(knoepfe.map((k) => k.oben)).size, pfad).toBe(1);
      expect(knoepfe.some((k) => k.klein || k.ueber || k.bruch), `${pfad} ${JSON.stringify(knoepfe)}`).toBe(false);
      expect(Math.max(...knoepfe.map((k) => k.hoehe)), pfad).toBeLessThan(schrift * 6);
    }
  });

for (const [breite, hoehe] of [[320, 568], [390, 844], [768, 1024]])
  test(`${breite}×${hoehe}: Schreiben und Zeichnen fluchten mit den Kachelspalten, das Zahnrad steht oben`, async ({ page }) => {
    await page.setViewportSize({ width: breite, height: hoehe });
    for (const pfad of ['/de/', '/', '/fr/', '/pl/']) {
      await page.goto(pfad);
      const kanten = (s: string) => page.locator(s).evaluateAll((l) => l.filter((e) => (e as HTMLElement).offsetParent).slice(0, 2).flatMap((e) => [e.getBoundingClientRect().left, e.getBoundingClientRect().right].map(Math.round)));
      expect(await kanten('.sh-aktion'), pfad).toEqual(await kanten('[data-sh-start] .sh-kachel'));
      const zahnrad = (await page.locator('.sh-leiste [data-sh-einstellungen-link]').boundingBox())!;
      expect(Math.min(zahnrad.width, zahnrad.height), pfad).toBeGreaterThanOrEqual(44);
      expect(zahnrad.x + zahnrad.width, pfad).toBeLessThanOrEqual(breite);
    }
  });
