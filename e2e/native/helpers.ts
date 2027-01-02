/** Plays the native side in the browser: `@capacitor/core` reads both globals and calls these functions instead of the plugins. */
import { test as base, expect, type Page } from '@playwright/test';
import { nativePort } from '../ports';
import { STORAGE_KEYS } from '../../src/lib/constants';
import { NEW_START_STORED } from '../../src/lib/new-device';

export type Call = { plugin: string; method: string; optionen: Record<string, unknown> };

const PLUGINS: Record<string, string[]> = {
  App: ['minimizeApp'],
  Print: ['print'],
  Appearance: ['set'],
  SystemBars: ['setStyle'],
  Save: ['save'],
  Share: ['share'],
  Filesystem: ['writeFile', 'readFile', 'deleteFile', 'mkdir', 'rmdir', 'readdir'],
  SpeechOutput: ['voices', 'speak', 'stop'],
  Dictation: ['availability', 'start', 'stop', 'cancel'],
};

function plattform({ name, plugins }: { name: string; plugins: Record<string, string[]> }): void {
  type FileEntry = Record<string, string>;
  const w = window as unknown as Record<string, unknown> & { dateien: (d?: FileEntry) => Promise<FileEntry> };
  const calls: Call[] = [];
  const fail: Record<string, string> = {};
  const listener: Record<string, ((data: unknown) => void)[]> = {};
  const voices = [{ id: 'de-de-x-a-local', language: 'de-DE', quality: 400 }];

  const send = (plugin: string, event: string, data: unknown) => (listener[`${plugin}.${event}`] ?? []).forEach((f) => f(data));
  const missing = (path: string) => Promise.reject(new Error(`File does not exist: ${path}`));

  async function fileSystem(method: string, o: Record<string, unknown>): Promise<unknown> {
    const d = await w.dateien();
    const path = String(o.path);
    const folder = `${path}/`;
    if (method === 'writeFile') {
      d[path] = String(o.data);
      await w.dateien(d);
      return { uri: `file:///cache/${path}` };
    }
    if (method === 'readFile') return path in d ? { data: d[path] } : missing(path);
    if (method === 'readdir') return { files: Object.keys(d).filter((p) => p.startsWith(folder)).map((p) => ({ name: p.slice(folder.length), type: 'file' })) };
    if (method === 'deleteFile') {
      if (!(path in d)) return missing(path);
      delete d[path];
    }
    if (method === 'rmdir') Object.keys(d).filter((p) => p.startsWith(folder)).forEach((p) => delete d[p]);
    await w.dateien(d);
    return {};
  }

  w.CapacitorCustomPlatform = { name };
  w.native = { calls, fail, send };
  w.Capacitor = {
    PluginHeaders: Object.entries(plugins).map(([plugin, methods]) => ({
      name: plugin,
      methods: [...methods.map((m) => ({ name: m, rtype: 'promise' })), { name: 'addListener', rtype: 'callback' }, { name: 'removeListener', rtype: 'promise' }],
    })),
    nativePromise: async (plugin: string, method: string, optionen: Record<string, unknown> = {}) => {
      calls.push({ plugin, method, optionen });
      const reason = fail[`${plugin}.${method}`];
      if (reason) throw new Error(reason);
      if (plugin === 'Filesystem') return fileSystem(method, optionen);
      if (plugin === 'Dictation' && method === 'availability') return { state: w.dictation ?? 'unavailable' };
      if (plugin === 'SpeechOutput') {
        if (method === 'voices') return { ready: true, voices };
        if (method === 'speak') {
          setTimeout(() => send(plugin, 'speech', { id: optionen.id, kind: 'begin' }), 0);
          setTimeout(() => send(plugin, 'speech', { id: optionen.id, kind: 'end' }), 50);
        }
      }
      return {};
    },
    nativeCallback: (plugin: string, method: string, optionen: { eventName: string }, callback: (data: unknown) => void) => {
      if (method === 'addListener') (listener[`${plugin}.${optionen.eventName}`] ??= []).push(callback);
      return Promise.resolve(String(calls.length));
    },
  };
}

export const test = base.extend<{ plattformName: 'android' | 'ios'; dateien: Record<string, string> }>({
  plattformName: ['android', { option: true }],
  // Playwright requires an object pattern here, even without dependencies.
  // eslint-disable-next-line no-empty-pattern
  dateien: async ({}, use) => use({}),
  // eslint-disable-next-line no-empty-pattern
  baseURL: async ({}, use, info) => use(`http://localhost:${nativePort(info.parallelIndex)}`),
  // A new device whose introduction has been closed; otherwise it covers the tiles.
  storageState: async ({ baseURL }, use) =>
    use({ cookies: [], origins: [{ origin: baseURL!, localStorage: [{ name: STORAGE_KEYS.FIRST_USE, value: 'gesehen' }, { name: STORAGE_KEYS.ORDER, value: NEW_START_STORED }] }] }),
  page: async ({ page, context, baseURL, plattformName, dateien: files }, use) => {
    const foreign: string[] = [];
    const error: string[] = [];
    await context.route((url) => url.protocol.startsWith('http') && url.origin !== baseURL, (route) => {
      foreign.push(route.request().url());
      return route.abort();
    });
    // The files live outside the page and, as on the device, survive reload and deleted web storage.
    await context.exposeFunction('dateien', (updated?: Record<string, string>) => {
      if (updated) {
        for (const k of Object.keys(files)) delete files[k];
        Object.assign(files, updated);
      }
      return { ...files };
    });
    await context.addInitScript(plattform, { name: plattformName, plugins: PLUGINS });
    page.on('pageerror', (e) => error.push(e.message));
    page.on('console', (m) => m.type() === 'error' && error.push(m.text()));
    await use(page);
    expect(foreign, 'Verbindungen nach außen').toEqual([]);
    expect(error, 'Fehler in der Konsole').toEqual([]);
  },
});
export { expect };

export const calls = (page: Page, plugin?: string) =>
  page.evaluate((p) => (window as unknown as { native: { calls: Call[] } }).native.calls.filter((a) => !p || a.plugin === p), plugin);

export const fail = (page: Page, method: string, reason = 'kaputt') =>
  page.evaluate(([m, g]) => void ((window as unknown as { native: { fail: Record<string, string> } }).native.fail[m!] = g!), [method, reason]);

export const send = (page: Page, plugin: string, event: string, data: unknown) =>
  page.evaluate(([p, e, d]) => (window as unknown as { native: { send: (p: string, e: string, d: unknown) => void } }).native.send(p as string, e as string, d), [plugin, event, data] as const);
