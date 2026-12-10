#!/usr/bin/env node
/**
 * Gibt die Release-Notizen einer Version aus CHANGELOG.md aus (für GitHub Releases).
 * Aufruf: node scripts/release-notes.mjs 1.0.0
 */
import { readFileSync } from 'node:fs';
import { hatEintraege, releaseNotizen } from './lib/changelog.mjs';

const version = (process.argv[2] ?? '').replace(/^v/, '');
if (!version) {
  console.error('Aufruf: node scripts/release-notes.mjs <version>');
  process.exit(2);
}
const notizen = releaseNotizen(readFileSync(new URL('../CHANGELOG.md', import.meta.url), 'utf8'), version);
if (!hatEintraege(notizen)) {
  console.error(`CHANGELOG.md hat keine Einträge für Version ${version}.`);
  process.exit(1);
}
process.stdout.write(`${notizen}\n`);
