#!/usr/bin/env node
/**
 * Prints the release notes of a version from CHANGELOG.md (for GitHub Releases).
 * Usage: node scripts/release-notes.mjs 1.0.0
 */
import { readFileSync } from 'node:fs';
import { hasEntries, releaseNotes } from './lib/changelog.mjs';

const version = (process.argv[2] ?? '').replace(/^v/, '');
if (!version) {
  console.error('Usage: node scripts/release-notes.mjs <version>');
  process.exit(2);
}
const notes = releaseNotes(readFileSync(new URL('../CHANGELOG.md', import.meta.url), 'utf8'), version);
if (!hasEntries(notes)) {
  console.error(`CHANGELOG.md has no entries for version ${version}.`);
  process.exit(1);
}
process.stdout.write(`${notes}\n`);
