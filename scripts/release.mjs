#!/usr/bin/env node
/**
 * Cuts a release: raise the version, move [Unreleased] into a version section, commit, tag.
 * Pushes nothing: the tag push starts the release workflow (.github/workflows/release.yml).
 *
 * Usage: npm run release -- <patch|minor|major|x.y.z[-rc.1]> [--dry-run] [--skip-checks] [--allow-branch]
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { abschnitt, hatEintraege, istVorabversion, letzteVeroeffentlichung, naechsteVersion, schneideRelease } from './lib/changelog.mjs';

const args = process.argv.slice(2);
const flags = new Set(args.filter((a) => a.startsWith('--')));
const art = args.find((a) => !a.startsWith('--'));
if (!art) {
  console.error('Usage: npm run release -- <patch|minor|major|x.y.z[-rc.1]> [--dry-run] [--skip-checks] [--allow-branch]');
  process.exit(2);
}
const trocken = flags.has('--dry-run');

const wurzel = new URL('../', import.meta.url);
const pfad = (p) => new URL(p, wurzel);
const sh = (cmd, a, opt = {}) => (execFileSync(cmd, a, { cwd: wurzel, encoding: 'utf8', stdio: opt.stdio ?? ['ignore', 'pipe', 'inherit'], env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' } }) ?? '').trim();
const abbruch = (text) => {
  console.error(`Aborted: ${text}`);
  process.exit(1);
};

const pkg = JSON.parse(readFileSync(pfad('package.json'), 'utf8'));
const version = naechsteVersion(pkg.version, art);
const vorabversion = istVorabversion(version);
const tag = `v${version}`;
const repoUrl = String(pkg.repository?.url ?? '').replace(/^git\+/, '').replace(/\.git$/, '');
if (!repoUrl) abbruch('package.json has no repository.url.');

const branch = sh('git', ['rev-parse', '--abbrev-ref', 'HEAD']);
if (branch !== 'main' && !flags.has('--allow-branch')) abbruch(`Releases are cut on main (current: ${branch}). Override with --allow-branch.`);
if (sh('git', ['status', '--porcelain'])) abbruch('Working directory is not clean.');
if (sh('git', ['tag', '--list', tag])) abbruch(`Tag ${tag} already exists.`);

const changelog = readFileSync(pfad('CHANGELOG.md'), 'utf8');
if (!hatEintraege(abschnitt(changelog, 'Unreleased'))) {
  abbruch('There are no entries under [Unreleased]. There is no release without notes users can understand.');
}

console.log(`Release ${pkg.version} → ${version}${vorabversion ? ' (pre-release)' : ''}${trocken ? ' [dry run]' : ''}`);
if (trocken) {
  console.log('\nNotes:\n' + (abschnitt(changelog, 'Unreleased') ?? ''));
  process.exit(0);
}

// Write version and changelog first, then run the gates on exactly this state.
// If a gate fails, the working directory returns to the clean initial state.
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
    abbruch('A gate failed. Version and changelog have been reset; nothing was committed or tagged.');
  }
}

sh('git', ['add', ...dateien]);
sh('git', ['commit', '-m', `Release ${tag}`]);
sh('git', ['tag', '-a', tag, '-m', `Tap for Words ${version}`]);

console.log(`\n${tag} has been created locally. To publish:\n  git push origin ${branch} ${tag}`);
