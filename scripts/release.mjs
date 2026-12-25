#!/usr/bin/env node
/**
 * Cuts a release: raise the version, move [Unreleased] into a version section, commit, tag.
 * Runs every gate except the browser tests; those run once, in CI, and the release workflow waits for them. `--full` runs them here too.
 * Pushes nothing: the tag push starts the release workflow (.github/workflows/release.yml).
 *
 * Usage: npm run release -- <patch|minor|major|x.y.z[-rc.1]> [--dry-run] [--full] [--skip-checks] [--allow-branch]
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { section, hasEntries, isPrerelease, lastPublication, nextVersion, cutRelease } from './lib/changelog.mjs';

const args = process.argv.slice(2);
const flags = new Set(args.filter((a) => a.startsWith('--')));
const kind = args.find((a) => !a.startsWith('--'));
if (!kind) {
  console.error('Usage: npm run release -- <patch|minor|major|x.y.z[-rc.1]> [--dry-run] [--full] [--skip-checks] [--allow-branch]');
  process.exit(2);
}
const dry = flags.has('--dry-run');

const root = new URL('../', import.meta.url);
const path = (p) => new URL(p, root);
const sh = (cmd, a, opt = {}) => (execFileSync(cmd, a, { cwd: root, encoding: 'utf8', stdio: opt.stdio ?? ['ignore', 'pipe', 'inherit'], env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' } }) ?? '').trim();
const abort = (text) => {
  console.error(`Aborted: ${text}`);
  process.exit(1);
};

const pkg = JSON.parse(readFileSync(path('package.json'), 'utf8'));
const version = nextVersion(pkg.version, kind);
const prerelease = isPrerelease(version);
const tag = `v${version}`;
const repoUrl = String(pkg.repository?.url ?? '').replace(/^git\+/, '').replace(/\.git$/, '');
if (!repoUrl) abort('package.json has no repository.url.');

const branch = sh('git', ['rev-parse', '--abbrev-ref', 'HEAD']);
if (branch !== 'main' && !flags.has('--allow-branch')) abort(`Releases are cut on main (current: ${branch}). Override with --allow-branch.`);
if (sh('git', ['status', '--porcelain'])) abort('Working directory is not clean.');
if (sh('git', ['tag', '--list', tag])) abort(`Tag ${tag} already exists.`);

const changelog = readFileSync(path('CHANGELOG.md'), 'utf8');
if (!hasEntries(section(changelog, 'Unreleased'))) {
  abort('There are no entries under [Unreleased]. There is no release without notes users can understand.');
}

console.log(`Release ${pkg.version} → ${version}${prerelease ? ' (pre-release)' : ''}${dry ? ' [dry run]' : ''}`);
if (dry) {
  console.log('\nNotes:\n' + (section(changelog, 'Unreleased') ?? ''));
  process.exit(0);
}

// Write version and changelog first, then run the gates on exactly this state.
// If a gate fails, the working directory returns to the clean initial state.
if (version !== pkg.version) sh('npm', ['version', version, '--no-git-tag-version']);
const files = ['package.json', 'package-lock.json'];
if (!prerelease) {
  const date = new Date().toISOString().slice(0, 10);
  writeFileSync(path('CHANGELOG.md'), cutRelease(changelog, { version, date, previous: lastPublication(changelog), repoUrl }));
  files.push('CHANGELOG.md');
  const citation = readFileSync(path('CITATION.cff'), 'utf8');
  writeFileSync(path('CITATION.cff'), citation.replace(/^version: .*$/m, `version: ${version}`).replace(/^date-released: .*$/m, `date-released: ${date}`));
  files.push('CITATION.cff');
}

if (!flags.has('--skip-checks')) {
  try {
    sh('npm', ['run', 'verify', ...(flags.has('--full') ? [] : ['--', '--no-browser'])], { stdio: 'inherit' });
  } catch {
    sh('git', ['checkout', '--', ...files]);
    abort('A gate failed. Version and changelog have been reset; nothing was committed or tagged.');
  }
}

sh('git', ['add', ...files]);
sh('git', ['commit', '-m', `Release ${tag}`]);
sh('git', ['tag', '-a', tag, '-m', `Tap for Words ${version}`]);

console.log(`\n${tag} has been created locally. To publish:\n  git push origin ${branch}\nWhen CI is green:\n  git push origin ${tag}\nWhen the GitHub Release is there:\n  npm run deploy`);
