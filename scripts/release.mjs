#!/usr/bin/env node
/**
 * Schneidet ein Release: Version erhöhen, [Unreleased] in einen Versionsabschnitt verschieben, committen, taggen.
 * Pusht nichts: Der Tag-Push startet den Release-Workflow (.github/workflows/release.yml).
 *
 * Aufruf: npm run release -- <patch|minor|major|x.y.z[-rc.1]> [--dry-run] [--skip-checks] [--allow-branch]
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { abschnitt, hatEintraege, istVorabversion, letzteVeroeffentlichung, naechsteVersion, schneideRelease } from './lib/changelog.mjs';

const args = process.argv.slice(2);
const flags = new Set(args.filter((a) => a.startsWith('--')));
const art = args.find((a) => !a.startsWith('--'));
if (!art) {
  console.error('Aufruf: npm run release -- <patch|minor|major|x.y.z[-rc.1]> [--dry-run] [--skip-checks] [--allow-branch]');
  process.exit(2);
}
const trocken = flags.has('--dry-run');

const wurzel = new URL('../', import.meta.url);
const pfad = (p) => new URL(p, wurzel);
const sh = (cmd, a, opt = {}) => (execFileSync(cmd, a, { cwd: wurzel, encoding: 'utf8', stdio: opt.stdio ?? ['ignore', 'pipe', 'inherit'], env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' } }) ?? '').trim();
const abbruch = (text) => {
  console.error(`Abbruch: ${text}`);
  process.exit(1);
};

const pkg = JSON.parse(readFileSync(pfad('package.json'), 'utf8'));
const version = naechsteVersion(pkg.version, art);
const vorabversion = istVorabversion(version);
const tag = `v${version}`;
const repoUrl = String(pkg.repository?.url ?? '').replace(/^git\+/, '').replace(/\.git$/, '');
if (!repoUrl) abbruch('package.json hat kein repository.url.');

const branch = sh('git', ['rev-parse', '--abbrev-ref', 'HEAD']);
if (branch !== 'main' && !flags.has('--allow-branch')) abbruch(`Releases entstehen auf main (aktuell: ${branch}). Mit --allow-branch übergehen.`);
if (sh('git', ['status', '--porcelain'])) abbruch('Arbeitsverzeichnis ist nicht sauber.');
if (sh('git', ['tag', '--list', tag])) abbruch(`Tag ${tag} existiert bereits.`);

const changelog = readFileSync(pfad('CHANGELOG.md'), 'utf8');
if (!hatEintraege(abschnitt(changelog, 'Unreleased'))) {
  abbruch('Unter [Unreleased] stehen keine Einträge. Ohne nutzerverständliche Notizen gibt es kein Release.');
}

console.log(`Release ${pkg.version} → ${version}${vorabversion ? ' (Vorabversion)' : ''}${trocken ? ' [Probelauf]' : ''}`);
if (trocken) {
  console.log('\nNotizen:\n' + (abschnitt(changelog, 'Unreleased') ?? ''));
  process.exit(0);
}

// Erst Version und Changelog schreiben, dann die Gates auf genau diesem Stand laufen lassen.
// Schlägt ein Gate fehl, kehrt das Arbeitsverzeichnis in den sauberen Ausgangszustand zurück.
if (version !== pkg.version) sh('npm', ['version', version, '--no-git-tag-version']);
const dateien = ['package.json', 'package-lock.json'];
if (!vorabversion) {
  const datum = new Date().toISOString().slice(0, 10);
  writeFileSync(pfad('CHANGELOG.md'), schneideRelease(changelog, { version, datum, vorherige: letzteVeroeffentlichung(changelog), repoUrl }));
  dateien.push('CHANGELOG.md');
}

if (!flags.has('--skip-checks')) {
  try {
    for (const schritt of [['run', 'check'], ['run', 'lint'], ['run', 'build'], ['run', 'test']]) {
      console.log(`\n$ npm ${schritt.join(' ')}`);
      sh('npm', schritt, { stdio: 'inherit' });
    }
  } catch {
    sh('git', ['checkout', '--', ...dateien]);
    abbruch('Ein Gate ist fehlgeschlagen. Version und Changelog sind zurückgesetzt; es wurde nichts committet oder getaggt.');
  }
}

sh('git', ['add', ...dateien]);
sh('git', ['commit', '-m', `Release ${tag}`]);
sh('git', ['tag', '-a', tag, '-m', `Tap for Words ${version}`]);

console.log(`\n${tag} ist lokal erstellt. Zum Veröffentlichen:\n  git push origin ${branch} ${tag}`);
