/** Prüft den fertigen Web-Teil der App: Die Nachbearbeitung arbeitet mit Textersetzungen, die sonst unbemerkt ins Leere gehen. */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { istWebseite } from '../../native/web/seiten.ts';
import { RICHTLINIE } from './nativ.mjs';

const SPRACHEN = ['', 'de/', 'fr/', 'it/', 'sv/', 'es/', 'pt/', 'nl/', 'pl/'];
const PFLICHTSEITEN = ['', 'write/', 'help/', 'my-card/'];
const HOECHSTGROESSE = 60 * 1024 * 1024;
const BRUECKE = '<script src="/bruecke.js"></script>';
const KOPF = `<head>${RICHTLINIE}${BRUECKE}`;
/** Versteckte oder abgeschaltete Funktionen, die nicht ins Paket gehören. */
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
    if (/(^|\/)(sw\.js|manifest\.webmanifest)$|\.wasm$|tts-worker|sprechhilfe-stimmen/.test(pfad)) probleme.push(`${pfad}: gehört nicht in die App`);
    if (/\.js$/.test(pfad) && readFileSync(join(ordner, pfad), 'utf8').includes('/api/wort')) probleme.push(`${pfad}: abgeschaltete Wortsuche im Paket`);
    if (!/\.(html|css)$/.test(pfad)) continue;
    const text = readFileSync(join(ordner, pfad), 'utf8');
    const stil = pfad.endsWith('.css') ? text : [...text.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((t) => t[1]).join('');
    if (/display-mode\s*:\s*standalone/.test(stil)) probleme.push(`${pfad}: Stil für display-mode: standalone übrig`);
    if (!pfad.endsWith('.html') || pfad === 'webview-alt.html') continue;

    if (text.split(BRUECKE).length !== 2 || !text.includes(KOPF)) probleme.push(`${pfad}: Brücke fehlt, steht doppelt oder nicht am Anfang`);
    if (VERSTECKT.test(text.replace(/<(script|style)[\s\S]*?<\/\1>/g, ''))) probleme.push(`${pfad}: versteckte oder abgeschaltete Funktion`);
    if (text.includes('rel="manifest"')) probleme.push(`${pfad}: Manifest verlinkt`);
    if (text.includes('stats.msvg.eu')) probleme.push(`${pfad}: Verweis auf die Statistik`);
    if (/<script[^>]*\ssrc="(?:https?:)?\/\//.test(text)) probleme.push(`${pfad}: Skript von fremdem Server`);
    for (const [, json] of text.matchAll(/<script type="application\/json" id="sh-audio">([\s\S]*?)<\/script>/g)) {
      try {
        if (JSON.stringify(JSON.parse(json).laden) !== '{}') probleme.push(`${pfad}: Stimmen zum Nachladen angeboten`);
      } catch {
        probleme.push(`${pfad}: Tondaten sind kein gültiges JSON`);
      }
    }
    for (const [, basis] of text.matchAll(/data-sh-wort-basis="([^"]*)"/g)) {
      rueckSeiten++;
      if (!basis.startsWith('https://tapforwords.app/app/')) probleme.push(`${pfad}: Rücklink führt nicht in die App (${basis})`);
    }
    for (const [, verweis] of text.matchAll(/\s(?:href|src)="(\/(?!\/)[^"]*)"/g)) {
      const ziel = verweis.split(/[?#]/)[0];
      if (!istWebseite(ziel) && !vorhanden(ziel)) probleme.push(`${pfad}: Verweis ins Leere (${verweis})`);
    }
  }

  for (const sprache of SPRACHEN) {
    for (const seite of PFLICHTSEITEN) {
      const pfad = `${sprache}${seite}index.html`;
      if (!dateien.includes(pfad)) probleme.push(`${pfad}: Seite fehlt`);
    }
  }
  if (rueckSeiten !== SPRACHEN.length) probleme.push(`Rücklinks auf ${rueckSeiten} statt ${SPRACHEN.length} Seiten`);
  if (groesse > HOECHSTGROESSE) probleme.push(`Web-Teil zu groß: ${Math.round(groesse / 1024 / 1024)} MB`);
  return probleme;
}
