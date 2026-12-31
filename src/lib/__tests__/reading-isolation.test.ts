/**
 * The preview experiment “Read” exists only in builds made with PUBLIC_TFW_READING_EXPERIMENT=1 (docs/reading.md).
 * Checked on the built sites: `dist` (production) and `dist-native` (apps) have no trace of it, `dist-read` has all of it.
 */
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { APP_BASES, LANGUAGES } from '../bases';
import { experimentsInBuild } from '../../../scripts/lib/deploy-ready.mjs';
import { checkNative } from '../../../scripts/lib/native-validation.mjs';

const folder = (name: string) => resolve(process.cwd(), name);
const built = (name: string) => existsSync(join(folder(name), 'index.html'));
const experiments = (name: string): string[] => (JSON.parse(readFileSync(join(folder(name), 'build.json'), 'utf8')) as { experiments?: string[] }).experiments ?? [];
const files = (name: string) => (readdirSync(folder(name), { recursive: true }) as string[]).map((f) => f.split('\\').join('/'));
const text = (name: string, file: string) => readFileSync(join(folder(name), file), 'utf8');
const dock = (html: string) => [...html.match(/<nav class="app-actions"[\s\S]*?<\/nav>/)![0].matchAll(/data-app-(write|draw|read|settings)-link/g)].map((m) => m[1]);

/** What only the experiment writes into pages, scripts and styles. */
const TRACES = /data-app-read[-=\s>"']|app-action-pair|guide-read|read-models|read-ocr|PUBLIC_TFW_READING/;

// A preview upload with the experiment builds into `dist` as well; then this folder is not a production build.
describe.skipIf(!built('dist') || experiments('dist').length > 0)('Production build without the experiment “Read”', () => {
  const all = built('dist') ? files('dist') : [];

  it('has no page, no model and no script of it', () => {
    expect(all.filter((f) => /(^|\/)read\/|guide-read|read-models|(^|\/)read[-.][^/]*\.js$|\.onnx$/.test(f))).toEqual([]);
    expect(experimentsInBuild(folder('dist'))).toEqual([]);
    expect(Object.keys(JSON.parse(text('dist', 'build.json')) as object).sort()).toEqual(['build', 'version']);
  });

  it('has no trace of it in any page, script or style', () => {
    const found = all.filter((f) => /\.(html|js|mjs|css|json|xml|txt)$/.test(f) && !f.startsWith('pagefind/')).filter((f) => TRACES.test(text('dist', f)));
    expect(found).toEqual([]);
  });

  it.each(LANGUAGES)('%s: keeps the approved bar Write, Settings, Draw', (language) => {
    expect(dock(text('dist', `${APP_BASES[language].slice(1)}index.html`))).toEqual(['write', 'settings', 'draw']);
  });

  it('does not offer the help page “Read”', () => {
    for (const language of LANGUAGES) expect(text('dist', `${APP_BASES[language].slice(1)}help/guide/index.html`)).not.toContain('guide-read');
  });
});

describe.skipIf(!built('dist-native'))('App build without the experiment “Read”', () => {
  it('has no page, model, script or mark of it', () => {
    const all = files('dist-native');
    expect(all.filter((f) => /(^|\/)read\/|guide-read|read-models|\.wasm$/.test(f))).toEqual([]);
    expect(all.filter((f) => /\.(html|js|mjs|css)$/.test(f)).filter((f) => TRACES.test(text('dist-native', f)))).toEqual([]);
    for (const language of LANGUAGES) expect(dock(text('dist-native', `${APP_BASES[language].slice(1)}index.html`))).toEqual(['write', 'settings', 'draw']);
  });
});

describe.skipIf(!built('dist-read'))('Preview build with the experiment “Read”', () => {
  it('names the experiment, so that an upload to production and the app packages refuse it', () => {
    expect(experiments('dist-read')).toEqual(['reading']);
    expect(experimentsInBuild(folder('dist-read'))).toEqual(['the build contains the preview experiment "reading"']);
  });

  it.each(LANGUAGES)('%s: has the page, the help page and the bar Write, Draw, Read, Settings', (language) => {
    const base = APP_BASES[language].slice(1);
    expect(dock(text('dist-read', `${base}index.html`))).toEqual(['write', 'draw', 'read', 'settings']);
    for (const page of ['read/', 'help/guide-read/']) {
      const html = text('dist-read', `${base}${page}index.html`);
      expect(html, page).toContain('content="noindex');
      expect(html, page).toMatch(new RegExp(`<html[^>]* lang="${language === 'zh' ? 'zh' : language}`));
    }
    expect(text('dist-read', `${base}help/guide/index.html`)).toContain(`${APP_BASES[language]}help/guide-read/`);
    // The flag reaches the service worker from its page (src/pages/[...appBase]/sw.js.ts), not from worker.ts.
    for (const page of ['read/', 'help/guide-read/']) expect(text('dist-read', `${base}sw.js`), page).toContain(`"${APP_BASES[language]}${page}"`);
  });

  it('has the pinned recognition models, and nothing loads them before a photo is read', () => {
    const models = JSON.parse(readFileSync('src/data/reading-models.json', 'utf8')) as { set: string; models: Record<string, { bytes: number }> };
    for (const [key, model] of Object.entries(models.models)) expect(statSync(join(folder('dist-read'), 'read-models', models.set, `${key}.onnx`)).size, key).toBe(model.bytes);
    for (const key of ['latin', 'eslav', 'han']) expect(text('dist-read', `read-models/${models.set}/${key}.txt`).length, key).toBeGreaterThan(400);
    // Only the script that reads a photo names them; pages and the scripts every page loads do not.
    const naming = files('dist-read').filter((f) => /\.(html|js)$/.test(f) && !f.startsWith('pagefind/') && /read-models|read-ocr-worker/.test(text('dist-read', f)));
    expect(naming.map((f) => f.replace(/[.-][\w-]{8}\.js$/, '.js')).sort()).toEqual(['_astro/read-ocr.js']);
  });

  it('keeps the experiment out of the sitemap and out of the pages stored for offline use at the start', () => {
    const sitemaps = files('dist-read').filter((f) => /^sitemap-\d+\.xml$/.test(f)).map((f) => text('dist-read', f)).join('');
    expect(sitemaps).not.toMatch(/\/read\/|guide-read/);
    for (const language of LANGUAGES) expect(text('dist-read', `${APP_BASES[language].slice(1)}sw.js`)).not.toMatch(/read-models|\.onnx|traineddata/);
  });
});

describe('Guards against the experiment in a release', () => {
  it('finds a build that names it, and one that only has its pages', () => {
    const dir = mkdtempSync(join(tmpdir(), 'tfw-read-'));
    try {
      writeFileSync(join(dir, 'build.json'), '{"build":"b","version":"1.0.0"}');
      expect(experimentsInBuild(dir)).toEqual([]);
      mkdirSync(join(dir, 'read'));
      writeFileSync(join(dir, 'read', 'index.html'), '');
      expect(experimentsInBuild(dir)).toHaveLength(1);
      writeFileSync(join(dir, 'build.json'), '{"build":"b","version":"1.0.0","experiments":["reading"]}');
      expect(experimentsInBuild(dir)).toEqual(['the build contains the preview experiment "reading"']);
      expect(checkNative(dir).some((problem) => problem.includes('preview experiment'))).toBe(true);
      expect(checkNative(dir).some((problem) => problem.startsWith('read/index.html'))).toBe(true);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('has no route among the pages of every build', () => {
    const pages = readdirSync('src/pages', { recursive: true }).map(String).filter((f) => /\.(astro|ts)$/.test(f));
    expect(pages.filter((f) => /ReadPage|ReadHelpPage|experiments\/read/.test(readFileSync(join('src/pages', f), 'utf8')))).toEqual([]);
  });

  it('is wired into the upload to production, the app build and the quality gates', () => {
    expect(readFileSync('scripts/deploy-check.mjs', 'utf8')).toContain("experimentsInBuild('dist')");
    expect(readFileSync('scripts/native.mjs', 'utf8')).toContain("PUBLIC_TFW_READING_EXPERIMENT: ''");
    const verify = readFileSync('scripts/verify.mjs', 'utf8');
    for (const gate of ['build:read', 'test:e2e:read', '--project=read']) expect(verify).toContain(gate);
  });
});
