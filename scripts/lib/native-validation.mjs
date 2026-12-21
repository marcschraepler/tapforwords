/** Checks the finished web part of the app: post-processing works with text replacements that would otherwise miss unnoticed. */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { istWebseite } from '../../native/web/pages.ts';
import { RICHTLINIE } from './native.mjs';

const SPRACHEN = ['', 'de/', 'fr/', 'it/', 'sv/', 'es/', 'pt/', 'nl/', 'pl/'];
const PFLICHTSEITEN = ['', 'write/', 'help/', 'my-card/'];
const HOECHSTGROESSE = 60 * 1024 * 1024;
const BRUECKE = '<script src="/bridge.js"></script>';
const KOPF = `<head>${RICHTLINIE}${BRUECKE}`;
/** Hidden or disabled features that do not belong in the package. */
const VERSTECKT = /data-sh-wort-intern=|data-sh-update(?=[ >=])|\/api\/wort/;

export function pruefeNativ(ordner) {
  const probleme = [];
  let groesse = 0;
  let rueckSeiten = 0;
  const dateien = readdirSync(ordner, { withFileTypes: true, recursive: true })
    .filter((e) => e.isFile())
    .map((e) => relative(ordner, join(e.parentPath, e.name)).split(sep).join('/'));

  const vorhanden = (pfad) => {
    const ziel = join(ordner, decodeURIComponent(pfad.endsWith('/') ? `${pfad}index.html` : pfad));
    return existsSync(ziel) && statSync(ziel).isFile();
  };

  for (const pfad of dateien) {
    groesse += statSync(join(ordner, pfad)).size;
    if (/(^|\/)(sw\.js|manifest\.webmanifest)$|\.wasm$|tts-worker|sprechhilfe-stimmen/.test(pfad)) probleme.push(`${pfad}: does not belong in the app`);
    if (/\.js$/.test(pfad) && readFileSync(join(ordner, pfad), 'utf8').includes('/api/wort')) probleme.push(`${pfad}: disabled word search in the package`);
    if (!/\.(html|css)$/.test(pfad)) continue;
    const text = readFileSync(join(ordner, pfad), 'utf8');
    const stil = pfad.endsWith('.css') ? text : [...text.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((t) => t[1]).join('');
    if (/display-mode\s*:\s*standalone/.test(stil)) probleme.push(`${pfad}: style for display-mode: standalone left over`);
    if (!pfad.endsWith('.html') || pfad === 'webview-outdated.html') continue;

    if (text.split(BRUECKE).length !== 2 || !text.includes(KOPF)) probleme.push(`${pfad}: bridge missing, duplicated or not at the start`);
    if (VERSTECKT.test(text.replace(/<(script|style)[\s\S]*?<\/\1>/g, ''))) probleme.push(`${pfad}: hidden or disabled feature`);
    if (text.includes('rel="manifest"')) probleme.push(`${pfad}: manifest linked`);
    if (text.includes('stats.msvg.eu')) probleme.push(`${pfad}: reference to analytics`);
    if (/<script[^>]*\ssrc="(?:https?:)?\/\//.test(text)) probleme.push(`${pfad}: script from a third-party server`);
    for (const [, json] of text.matchAll(/<script type="application\/json" id="sh-audio">([\s\S]*?)<\/script>/g)) {
      try {
        if (JSON.stringify(JSON.parse(json).laden) !== '{}') probleme.push(`${pfad}: voices offered for later download`);
      } catch {
        probleme.push(`${pfad}: audio data is not valid JSON`);
      }
    }
    for (const [, basis] of text.matchAll(/data-sh-wort-basis="([^"]*)"/g)) {
      rueckSeiten++;
      if (!basis.startsWith('https://tapforwords.app/app/')) probleme.push(`${pfad}: return link does not lead into the app (${basis})`);
    }
    for (const [, verweis] of text.matchAll(/\s(?:href|src)="(\/(?!\/)[^"]*)"/g)) {
      const ziel = verweis.split(/[?#]/)[0];
      if (!istWebseite(ziel) && !vorhanden(ziel)) probleme.push(`${pfad}: broken reference (${verweis})`);
    }
  }

  for (const sprache of SPRACHEN) {
    for (const seite of PFLICHTSEITEN) {
      const pfad = `${sprache}${seite}index.html`;
      if (!dateien.includes(pfad)) probleme.push(`${pfad}: page missing`);
    }
  }
  if (rueckSeiten !== SPRACHEN.length) probleme.push(`return links on ${rueckSeiten} instead of ${SPRACHEN.length} pages`);
  if (groesse > HOECHSTGROESSE) probleme.push(`web part too large: ${Math.round(groesse / 1024 / 1024)} MB`);
  return probleme;
}
