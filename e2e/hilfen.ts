import { test as basis, expect, type Page } from '@playwright/test';

/** A speech output that records. Its voices can be held back, as on slow devices. */
function fakeStimme(spaet: boolean): void {
  const stimme = { voiceURI: 'anna', name: 'Anna', lang: 'de-DE', localService: true, default: true };
  const w = window as unknown as { gesprochen: string[]; stimmenDa: () => void };
  let stimmen = spaet ? [] : [stimme];
  const hoerer: (() => void)[] = [];
  w.gesprochen = [];
  w.stimmenDa = () => {
    stimmen = [stimme];
    hoerer.forEach((f) => f());
  };
  class Ansage {
    onstart?: () => void;
    onend?: () => void;
    constructor(public text: string) {}
  }
  Object.defineProperty(window, 'SpeechSynthesisUtterance', { configurable: true, value: Ansage });
  Object.defineProperty(window, 'speechSynthesis', {
    configurable: true,
    value: {
      speaking: false,
      pending: false,
      paused: false,
      getVoices: () => stimmen,
      speak: (a: Ansage) => {
        w.gesprochen.push(a.text);
        setTimeout(() => a.onstart?.(), 0);
        setTimeout(() => a.onend?.(), 50);
      },
      cancel: () => undefined,
      resume: () => undefined,
      addEventListener: (_: string, f: () => void) => hoerer.push(f),
      removeEventListener: () => undefined,
    },
  });
}

export const test = basis.extend<{ stimmenSpaet: boolean }>({
  stimmenSpaet: [false, { option: true }],
  page: async ({ page, context, stimmenSpaet, request }, use) => {
    await context.route(/^(?!http:\/\/localhost:4173)https?:/, (route) => route.abort());
    await context.addInitScript(fakeStimme, stimmenSpaet);
    // Without a share menu, the backup is downloaded as a file.
    await context.addInitScript(() => Object.defineProperty(navigator, 'canShare', { configurable: true, value: undefined }));
    await request.post('/__stoerung', { data: {} });
    await use(page);
    await request.post('/__stoerung', { data: {} });
  },
});
export { expect };

export const PNG = 'public/apple-touch-icon.png';

/** The app ignores the first 500 ms after opening, so that no second tap slips through. */
export const schliesse = async (page: Page) => {
  await page.waitForTimeout(700);
  await page.locator('[data-sh-schliessen]').click();
};

export const gesprochen = (page: Page) => page.evaluate(() => (window as unknown as { gesprochen: string[] }).gesprochen);

/** Waits until the worker serves the page: only then is everything mandatory stored. */
export async function offlineBereit(page: Page): Promise<void> {
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
}

export async function gestaltet(page: Page, pfad: string): Promise<void> {
  const fehlt: string[] = [];
  const merke = (url: string) => url.includes('/_astro/') && fehlt.push(url);
  page.on('requestfailed', (a) => merke(a.url()));
  page.on('response', (a) => a.status() >= 400 && merke(a.url()));
  await page.goto(pfad, { waitUntil: 'load' });
  await expect(page.locator('[data-sprechhilfe]')).toBeVisible();
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('[data-sh-gross]') ?? document.body).fontFamily)).not.toBe('Times');
  expect(fehlt).toEqual([]);
}

export const durst = (page: Page) => page.locator('[data-satz="Ich habe Durst."]').first();

/** Custom tiles are on a later sheet. */
export async function blaettereBis(page: Page, auswahl: string): Promise<void> {
  const ziel = page.locator(auswahl).first();
  await expect(ziel).toBeAttached();
  for (let i = 0; i < 30 && !(await ziel.isVisible()); i++) await page.locator('[data-sh-seite="1"]').click();
}

/** Tile management is only behind the gear: settings, then “Meine Kacheln” at the very top. */
export async function kachelverwaltung(page: Page): Promise<void> {
  await page.locator('[data-sh-einstellungen-link]').click();
  await page.locator('[data-sh-einstellungen] a[href$="#kacheln-anordnen"]').click();
  await expect(page.locator('[data-sprechhilfe]')).toHaveAttribute('data-sh-modus', 'anordnen');
  // The page change is still cross-fading; measurements and gestures only afterwards.
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))));
}

/** “Neue Kachel” is in tile management above the size selection. */
export async function neueKachel(page: Page): Promise<void> {
  await kachelverwaltung(page);
  await page.locator('[data-sh-kachel-neu]').click();
}

/** Leaves tile management with “Fertig”, back to the board. */
export async function fertig(page: Page): Promise<void> {
  await page.locator('[data-sh-anordnen-fertig]').click();
  await expect(page.locator('[data-sprechhilfe]')).not.toHaveAttribute('data-sh-modus', 'anordnen');
}
