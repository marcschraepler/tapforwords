/** Spielt im Browser die native Seite: `@capacitor/core` liest beide Globalen und ruft statt der Plugins diese Funktionen. */
import { test as basis, expect, type Page } from '@playwright/test';

export type Aufruf = { plugin: string; methode: string; optionen: Record<string, unknown> };

const PLUGINS: Record<string, string[]> = {
  App: ['minimizeApp'],
  Drucken: ['drucken'],
  Darstellung: ['setze'],
  SystemBars: ['setStyle'],
  Speichern: ['speichern'],
  Share: ['share'],
  Filesystem: ['writeFile', 'readFile', 'deleteFile', 'mkdir', 'rmdir', 'readdir'],
  Sprachausgabe: ['stimmen', 'sprechen', 'stoppen'],
};

function plattform({ name, plugins }: { name: string; plugins: Record<string, string[]> }): void {
  type Datei = Record<string, string>;
  const w = window as unknown as Record<string, unknown> & { dateien: (d?: Datei) => Promise<Datei> };
  const aufrufe: Aufruf[] = [];
  const scheitern: Record<string, string> = {};
  const hoerer: Record<string, ((daten: unknown) => void)[]> = {};
  const stimmen = [{ id: 'de-de-x-a-local', sprache: 'de-DE', qualitaet: 400 }];

  const sende = (plugin: string, ereignis: string, daten: unknown) => (hoerer[`${plugin}.${ereignis}`] ?? []).forEach((f) => f(daten));
  const fehlt = (pfad: string) => Promise.reject(new Error(`File does not exist: ${pfad}`));

  async function dateisystem(methode: string, o: Record<string, unknown>): Promise<unknown> {
    const d = await w.dateien();
    const pfad = String(o.path);
    const ordner = `${pfad}/`;
    if (methode === 'writeFile') {
      d[pfad] = String(o.data);
      await w.dateien(d);
      return { uri: `file:///cache/${pfad}` };
    }
    if (methode === 'readFile') return pfad in d ? { data: d[pfad] } : fehlt(pfad);
    if (methode === 'readdir') return { files: Object.keys(d).filter((p) => p.startsWith(ordner)).map((p) => ({ name: p.slice(ordner.length), type: 'file' })) };
    if (methode === 'deleteFile') {
      if (!(pfad in d)) return fehlt(pfad);
      delete d[pfad];
    }
    if (methode === 'rmdir') Object.keys(d).filter((p) => p.startsWith(ordner)).forEach((p) => delete d[p]);
    await w.dateien(d);
    return {};
  }

  w.CapacitorCustomPlatform = { name };
  w.nativ = { aufrufe, scheitern, sende };
  w.Capacitor = {
    PluginHeaders: Object.entries(plugins).map(([plugin, methoden]) => ({
      name: plugin,
      methods: [...methoden.map((m) => ({ name: m, rtype: 'promise' })), { name: 'addListener', rtype: 'callback' }, { name: 'removeListener', rtype: 'promise' }],
    })),
    nativePromise: async (plugin: string, methode: string, optionen: Record<string, unknown> = {}) => {
      aufrufe.push({ plugin, methode, optionen });
      const grund = scheitern[`${plugin}.${methode}`];
      if (grund) throw new Error(grund);
      if (plugin === 'Filesystem') return dateisystem(methode, optionen);
      if (plugin === 'Sprachausgabe') {
        if (methode === 'stimmen') return { bereit: true, stimmen };
        if (methode === 'sprechen') {
          setTimeout(() => sende(plugin, 'sprache', { id: optionen.id, art: 'beginn' }), 0);
          setTimeout(() => sende(plugin, 'sprache', { id: optionen.id, art: 'ende' }), 50);
        }
      }
      return {};
    },
    nativeCallback: (plugin: string, methode: string, optionen: { eventName: string }, rueckruf: (daten: unknown) => void) => {
      if (methode === 'addListener') (hoerer[`${plugin}.${optionen.eventName}`] ??= []).push(rueckruf);
      return Promise.resolve(String(aufrufe.length));
    },
  };
}

export const test = basis.extend<{ plattformName: 'android' | 'ios'; dateien: Record<string, string> }>({
  plattformName: ['android', { option: true }],
  // Playwright verlangt hier ein Objektmuster, auch ohne Abhängigkeiten.
  // eslint-disable-next-line no-empty-pattern
  dateien: async ({}, use) => use({}),
  page: async ({ page, context, plattformName, dateien }, use) => {
    const fremd: string[] = [];
    const fehler: string[] = [];
    await context.route(/^(?!http:\/\/localhost:4174)https?:/, (route) => {
      fremd.push(route.request().url());
      return route.abort();
    });
    // Die Dateien liegen außerhalb der Seite und überstehen wie auf dem Gerät Neuladen und gelöschten Web-Speicher.
    await context.exposeFunction('dateien', (neu?: Record<string, string>) => {
      if (neu) {
        for (const k of Object.keys(dateien)) delete dateien[k];
        Object.assign(dateien, neu);
      }
      return { ...dateien };
    });
    await context.addInitScript(plattform, { name: plattformName, plugins: PLUGINS });
    page.on('pageerror', (e) => fehler.push(e.message));
    page.on('console', (m) => m.type() === 'error' && fehler.push(m.text()));
    await use(page);
    expect(fremd, 'Verbindungen nach außen').toEqual([]);
    expect(fehler, 'Fehler in der Konsole').toEqual([]);
  },
});
export { expect };

export const aufrufe = (page: Page, plugin?: string) =>
  page.evaluate((p) => (window as unknown as { nativ: { aufrufe: Aufruf[] } }).nativ.aufrufe.filter((a) => !p || a.plugin === p), plugin);

export const scheitere = (page: Page, methode: string, grund = 'kaputt') =>
  page.evaluate(([m, g]) => void ((window as unknown as { nativ: { scheitern: Record<string, string> } }).nativ.scheitern[m!] = g!), [methode, grund]);

export const sende = (page: Page, plugin: string, ereignis: string, daten: unknown) =>
  page.evaluate(([p, e, d]) => (window as unknown as { nativ: { sende: (p: string, e: string, d: unknown) => void } }).nativ.sende(p as string, e as string, d), [plugin, ereignis, daten] as const);
