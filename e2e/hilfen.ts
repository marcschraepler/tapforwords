import { test as basis, expect, type Page } from '@playwright/test';

/** Eine Sprachausgabe, die mitschreibt. Ihre Stimmen lassen sich zurückhalten, wie auf langsamen Geräten. */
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
    // Ohne Teilen-Menü wird die Sicherung als Datei heruntergeladen.
    await context.addInitScript(() => Object.defineProperty(navigator, 'canShare', { configurable: true, value: undefined }));
    await request.post('/__stoerung', { data: {} });
    await use(page);
    await request.post('/__stoerung', { data: {} });
  },
});
export { expect };

export const PNG = 'public/apple-touch-icon.png';

/** Die ersten 500 ms nach dem Öffnen überhört die App, damit kein zweiter Tipp durchrutscht. */
export const schliesse = async (page: Page) => {
  await page.waitForTimeout(700);
  await page.locator('[data-sh-schliessen]').click();
};

export const gesprochen = (page: Page) => page.evaluate(() => (window as unknown as { gesprochen: string[] }).gesprochen);

/** Wartet, bis der Worker die Seite bedient: Erst dann ist alles Pflichtige gespeichert. */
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

/** Eigene Kacheln stehen auf einem hinteren Blatt. */
export async function blaettereBis(page: Page, auswahl: string): Promise<void> {
  const ziel = page.locator(auswahl).first();
  await expect(ziel).toBeAttached();
  for (let i = 0; i < 30 && !(await ziel.isVisible()); i++) await page.locator('[data-sh-seite="1"]').click();
}

/** Die Kachelverwaltung liegt nur hinter dem Zahnrad: Einstellungen, dann „Meine Kacheln“ ganz oben. */
export async function kachelverwaltung(page: Page): Promise<void> {
  await page.locator('[data-sh-einstellungen-link]').click();
  await page.locator('[data-sh-einstellungen] a[href$="#kacheln-anordnen"]').click();
  await expect(page.locator('[data-sprechhilfe]')).toHaveAttribute('data-sh-modus', 'anordnen');
  // Der Seitenwechsel blendet noch über; Messungen und Gesten erst danach.
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))));
}

/** „Neue Kachel“ steht in der Kachelverwaltung über der Größenwahl. */
export async function neueKachel(page: Page): Promise<void> {
  await kachelverwaltung(page);
  await page.locator('[data-sh-kachel-neu]').click();
}

/** Verlässt die Kachelverwaltung mit „Fertig“, zurück auf die Tafel. */
export async function fertig(page: Page): Promise<void> {
  await page.locator('[data-sh-anordnen-fertig]').click();
  await expect(page.locator('[data-sprechhilfe]')).not.toHaveAttribute('data-sh-modus', 'anordnen');
}
