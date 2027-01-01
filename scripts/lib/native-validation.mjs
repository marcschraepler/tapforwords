/** Checks the finished web part of the app: post-processing works with text replacements that would otherwise miss unnoticed. */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { isWebsite } from '../../native/web/pages.ts';
import { BOARD_IDS } from '../../src/lib/board-ids.ts';
import { partnersInBuild, readingInBuild } from './deploy-ready.mjs';
import { POLICY } from './native.mjs';

const LANGUAGES = ['', 'de/', 'fr/', 'it/', 'sv/', 'es/', 'pt/', 'nl/', 'pl/', 'tr/', 'uk/', 'ru/', 'zh/'];
const REQUIRED_PAGES = ['', 'write/', 'help/', 'help/my-topics/', 'my-card/', 'boards/', 'boards/mine/', ...BOARD_IDS.map((id) => `boards/${id}/`)];
// Catches what got in by accident. 60 MB until the recordings of the aphasia card were added (26.12.2026, then 62 MB).
const MAX_SIZE = 70 * 1024 * 1024;
const BRIDGE = '<script src="/bridge.js"></script>';
const HEAD = `<head>${POLICY}${BRIDGE}`;
/** Hidden or disabled features that do not belong in the package. */
const HIDDEN = /data-app-word-internal=|data-app-update(?:-note)?(?=[ >=])|\/api\/wort/;

export function checkNative(folder) {
  const probleme = [...readingInBuild(folder), ...partnersInBuild(folder, { any: true })];
  let size = 0;
  let backPages = 0;
  const files = readdirSync(folder, { withFileTypes: true, recursive: true })
    .filter((e) => e.isFile())
    .map((e) => relative(folder, join(e.parentPath, e.name)).split(sep).join('/'));

  const present = (path) => {
    const target = join(folder, decodeURIComponent(path.endsWith('/') ? `${path}index.html` : path));
    return existsSync(target) && statSync(target).isFile();
  };

  for (const path of files) {
    size += statSync(join(folder, path)).size;
    if (/(^|\/)(sw\.js|manifest\.webmanifest)$|\.wasm$|tts-worker|sprechhilfe-stimmen|^pdf\/|^read-models\/|(^|\/)(read|help\/guide-read)\/index\.html$/.test(path)) probleme.push(`${path}: does not belong in the app`);
    if (/\.js$/.test(path)) {
      const script = readFileSync(join(folder, path), 'utf8');
      if (script.includes('/api/wort')) probleme.push(`${path}: disabled word search in the package`);
      // Shared with the website and idle in the app: the forms are not in the package, and the bridge switches off the counting of tiles.
      const others = [...new Set([...script.matchAll(/["'`]\/api\/([\w-]+)/g)].map((m) => m[1]))].filter((name) => !['kontakt', 'kachel', 'wort'].includes(name));
      if (others.length) probleme.push(`${path}: server address in the package (/api/${others.join(', /api/')})`);
    }
    if (!/\.(html|css)$/.test(path)) continue;
    const text = readFileSync(join(folder, path), 'utf8');
    const style = path.endsWith('.css') ? text : [...text.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((t) => t[1]).join('');
    if (/display-mode\s*:\s*standalone/.test(style)) probleme.push(`${path}: style for display-mode: standalone left over`);
    if (!path.endsWith('.html') || path === 'webview-outdated.html') continue;

    if (text.split(BRIDGE).length !== 2 || !text.includes(HEAD)) probleme.push(`${path}: bridge missing, duplicated or not at the start`);
    if (HIDDEN.test(text.replace(/<(script|style)[\s\S]*?<\/\1>/g, ''))) probleme.push(`${path}: hidden or disabled feature`);
    if (/<form[^>]*\saction="\/api\//.test(text)) probleme.push(`${path}: form that cannot be sent from the app`);
    if (text.includes('rel="manifest"')) probleme.push(`${path}: manifest linked`);
    if (text.includes('stats.msvg.eu')) probleme.push(`${path}: reference to analytics`);
    if (/<script[^>]*\ssrc="(?:https?:)?\/\//.test(text)) probleme.push(`${path}: script from a third-party server`);
    for (const [, json] of text.matchAll(/<script type="application\/json" id="app-audio">([\s\S]*?)<\/script>/g)) {
      try {
        if (JSON.stringify(JSON.parse(json).laden) !== '{}') probleme.push(`${path}: voices offered for later download`);
      } catch {
        probleme.push(`${path}: audio data is not valid JSON`);
      }
    }
    for (const [, base] of text.matchAll(/data-app-word-base="([^"]*)"/g)) {
      backPages++;
      if (!base.startsWith('https://tapforwords.app/app/')) probleme.push(`${path}: return link does not lead into the app (${base})`);
    }
    for (const [, reference] of text.matchAll(/\s(?:href|src)="(\/(?!\/)[^"]*)"/g)) {
      const target = reference.split(/[?#]/)[0];
      if (!isWebsite(target) && !present(target)) probleme.push(`${path}: broken reference (${reference})`);
    }
  }

  for (const language of LANGUAGES) {
    for (const page of REQUIRED_PAGES) {
      const path = `${language}${page}index.html`;
      if (!files.includes(path)) probleme.push(`${path}: page missing`);
    }
  }
  if (backPages !== LANGUAGES.length) probleme.push(`return links on ${backPages} instead of ${LANGUAGES.length} pages`);
  if (size > MAX_SIZE) probleme.push(`web part too large: ${Math.round(size / 1024 / 1024)} MB`);
  return probleme;
}
