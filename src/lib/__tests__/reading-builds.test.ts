/**
 * “Read” belongs to the web app and not to the apps for the stores (docs/reading.md).
 * Checked on the built sites: `dist` has all of it in every language, `dist-native` has no trace of it.
 */
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { APP_BASES, LANGUAGES } from '../bases';
import { readingInBuild } from '../../../scripts/lib/deploy-ready.mjs';
import { checkNative } from '../../../scripts/lib/native-validation.mjs';

const folder = (name: string) => resolve(process.cwd(), name);
const built = (name: string) => existsSync(join(folder(name), 'index.html'));
const files = (name: string) => (readdirSync(folder(name), { recursive: true }) as string[]).map((f) => f.split('\\').join('/'));
const text = (name: string, file: string) => readFileSync(join(folder(name), file), 'utf8');
const dock = (html: string) => [...html.match(/<nav class="app-actions"[\s\S]*?<\/nav>/)![0].matchAll(/data-app-(write|draw|read|settings)-link/g)].map((m) => m[1]);

/** What only “Read” writes into pages, scripts and styles. The address of its help page is no trace: the rules of the statistics name every page. */
const TRACES = /data-app-read[-=\s>"']|app-action-pair|read-models|read-ocr/;

describe.skipIf(!built('dist-native'))('App build without “Read”', () => {
  it('has no page, model, script or mark of it, and keeps the bar Write, Settings, Draw', () => {
    const all = files('dist-native');
    expect(all.filter((f) => /(^|\/)read\/|guide-read|read-models|\.wasm$|\.onnx$/.test(f))).toEqual([]);
    expect(all.filter((f) => /\.(html|js|mjs|css)$/.test(f)).filter((f) => TRACES.test(text('dist-native', f)))).toEqual([]);
    expect(all.filter((f) => f.endsWith('.html')).filter((f) => /guide-read|\/read\//.test(text('dist-native', f)))).toEqual([]);
    expect(readingInBuild(folder('dist-native'))).toEqual([]);
    for (const language of LANGUAGES) {
      const base = APP_BASES[language].slice(1);
      expect(dock(text('dist-native', `${base}index.html`))).toEqual(['write', 'settings', 'draw']);
      expect(text('dist-native', `${base}help/guide/index.html`)).not.toContain('guide-read');
    }
  });
});

describe.skipIf(!built('dist'))('Web build with “Read”', () => {
  it('carries no mark of a preview', () => {
    expect(Object.keys(JSON.parse(text('dist', 'build.json')) as object).sort()).toEqual(['build', 'version']);
  });

  it.each(LANGUAGES)('%s: has the page, the help page and the bar Write, Draw, Read, Settings', (language) => {
    const base = APP_BASES[language].slice(1);
    expect(dock(text('dist', `${base}index.html`))).toEqual(['write', 'draw', 'read', 'settings']);
    for (const page of ['read/', 'help/guide-read/']) {
      const html = text('dist', `${base}${page}index.html`);
      // An app screen, like “Write”: not a search result (seo.config.mjs).
      expect(html, page).toContain('content="noindex');
      expect(html, page).toMatch(new RegExp(`<html[^>]* lang="${language === 'zh' ? 'zh' : language}`));
    }
    expect(text('dist', `${base}help/guide/index.html`)).toContain(`${APP_BASES[language]}help/guide-read/`);
    // The flag reaches the service worker from its page (src/pages/[...appBase]/sw.js.ts), not from worker.ts.
    for (const page of ['read/', 'help/guide-read/']) expect(text('dist', `${base}sw.js`), page).toContain(`"${APP_BASES[language]}${page}"`);
  });

  it('has the pinned recognition models, and nothing loads them before a photo is read', () => {
    const models = JSON.parse(readFileSync('src/data/reading-models.json', 'utf8')) as { set: string; models: Record<string, { bytes: number }> };
    for (const [key, model] of Object.entries(models.models)) expect(statSync(join(folder('dist'), 'read-models', models.set, `${key}.onnx`)).size, key).toBe(model.bytes);
    for (const key of ['latin', 'eslav', 'han']) expect(text('dist', `read-models/${models.set}/${key}.txt`).length, key).toBeGreaterThan(400);
    // Only the script that reads a photo names them; pages and the scripts every page loads do not.
    const naming = files('dist').filter((f) => /\.(html|js)$/.test(f) && !f.startsWith('pagefind/') && /read-models|read-ocr-worker/.test(text('dist', f)));
    expect(naming.map((f) => f.replace(/[.-][\w-]{8}\.js$/, '.js')).sort()).toEqual(['_astro/read-ocr.js']);
  });

  it('keeps the pages out of the sitemap and the models out of what is stored for offline use at the start', () => {
    const sitemaps = files('dist').filter((f) => /^sitemap-\d+\.xml$/.test(f)).map((f) => text('dist', f)).join('');
    expect(sitemaps).not.toMatch(/\/read\/|guide-read/);
    for (const language of LANGUAGES) expect(text('dist', `${APP_BASES[language].slice(1)}sw.js`)).not.toMatch(/read-models|\.onnx|traineddata/);
  });
});

describe('Guards against “Read” in the apps for the stores', () => {
  it('finds a build that has its pages or its models', () => {
    const dir = mkdtempSync(join(tmpdir(), 'tfw-read-'));
    try {
      expect(readingInBuild(dir)).toEqual([]);
      mkdirSync(join(dir, 'read'));
      writeFileSync(join(dir, 'read', 'index.html'), '');
      expect(readingInBuild(dir)).toHaveLength(1);
      mkdirSync(join(dir, 'read-models'));
      expect(readingInBuild(dir)).toHaveLength(2);
      expect(checkNative(dir).filter((problem) => problem.includes('“Read”'))).toHaveLength(2);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('has no route among the pages of every build', () => {
    const pages = readdirSync('src/pages', { recursive: true }).map(String).filter((f) => /\.(astro|ts)$/.test(f));
    expect(pages.filter((f) => /ReadPage|ReadHelpPage|routes-web\/read/.test(readFileSync(join('src/pages', f), 'utf8')))).toEqual([]);
  });

  it('leaves the pages and the models out of the app build, and its page script too', () => {
    expect(readFileSync('astro.config.mjs', 'utf8')).toContain("process.env.PUBLIC_TFW_NATIVE !== '1' ? [readingModels(), partnerAdmin()] : []");
    expect(readFileSync('src/lib/client/app.ts', 'utf8')).toContain("import.meta.env.PUBLIC_TFW_NATIVE !== '1' && root.querySelector('[data-app-read]')");
  });
});
