/**
 * All quality gates in one place: locally, in CI and in the release script. Stops at the first failure.
 * The web build prints the boards as PDF and, like the browser tests, needs Chromium once: `npx playwright install chromium`.
 *
 * CI spreads the same gates over several machines:
 *   --no-browser   everything except the browser tests
 *   --shard=1/8    only this part of the browser tests (web and native), with the builds they need; the PDF files are
 *                  produced and checked once, with --no-browser
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { groupOf, listedTests } from './lib/test-groups.mjs';

const args = process.argv.slice(2);
const shard = args.find((a) => a.startsWith('--shard='));
const [part, parts] = (shard?.match(/^--shard=(\d+)\/(\d+)$/) ?? []).slice(1).map(Number);
const noBrowser = args.includes('--no-browser');
const unknown = args.filter((a) => a !== shard && a !== '--no-browser');
if (unknown.length || (shard && noBrowser) || (shard && !(part >= 1 && part <= parts))) {
  console.error('Usage: node scripts/verify.mjs [--no-browser | --shard=<part>/<parts>]');
  process.exit(1);
}

const npm = (gate) => ['npm', 'run', gate];
// `dist-read` is the build with the preview experiment “Read”: tested like the others, uploaded only to the preview.
const BASE = [npm('check'), npm('lint'), npm('build'), npm('native:web'), npm('build:read'), npm('test')];
const PROJECTS = ['--project=web', '--project=native', '--project=read'];
const testList = shard && join(mkdtempSync(join(tmpdir(), 'tests-')), 'group.txt');
const gates = shard
  ? [npm('build:web'), npm('native:web'), npm('build:read'), ['npx', 'playwright', 'test', ...PROJECTS, `--test-list=${testList}`]]
  : noBrowser ? BASE : [...BASE, npm('test:e2e'), npm('test:e2e:native'), npm('test:e2e:read')];

function writeTestList() {
  const list = (...more) => listedTests(execFileSync('npx', ['playwright', 'test', ...PROJECTS, '--list', ...more], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }));
  const all = list();
  const own = groupOf(all, part, parts);
  writeFileSync(testList, `${own.join('\n')}\n`);
  // A line Playwright does not recognise would drop its test without a word.
  if (list(`--test-list=${testList}`).join('\n') !== own.join('\n')) throw new Error('Playwright does not select exactly the tests of this group.');
  console.log(`\nGroup ${part} of ${parts}: ${own.length} of ${all.length} browser tests.`);
}

for (const [command, ...rest] of gates) {
  // Listing the native tests needs both builds, so it cannot happen earlier.
  if (testList && command === 'npx') writeTestList();
  const name = [command, ...rest].join(' ');
  console.log(`\n$ ${name}`);
  const { status } = spawnSync(command, rest, { stdio: 'inherit', env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' } });
  if (status !== 0) {
    console.error(`\nStopped: “${name}” failed.`);
    process.exit(1);
  }
}
console.log(`\nAll ${gates.length} gates passed.`);
