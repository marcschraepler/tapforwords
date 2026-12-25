/**
 * All quality gates in one place: locally, in CI and in the release script. Stops at the first failure.
 * The web build prints the boards as PDF and, like the browser tests, needs Chromium once: `npx playwright install chromium`.
 *
 * CI spreads the same gates over several machines:
 *   --no-browser   everything except the browser tests
 *   --shard=1/4    only this part of the browser tests (web and native), with the builds they need; the PDF files are
 *                  produced and checked once, with --no-browser
 */
import { spawnSync } from 'node:child_process';

const args = process.argv.slice(2);
const shard = args.find((a) => a.startsWith('--shard='));
const noBrowser = args.includes('--no-browser');
const unknown = args.filter((a) => a !== shard && a !== '--no-browser');
if (unknown.length || (shard && noBrowser) || (shard && !/^--shard=[1-9]\d*\/[1-9]\d*$/.test(shard))) {
  console.error('Usage: node scripts/verify.mjs [--no-browser | --shard=<part>/<parts>]');
  process.exit(1);
}

const npm = (gate) => ['npm', 'run', gate];
const BASE = [npm('check'), npm('lint'), npm('build'), npm('native:web'), npm('test')];
const gates = shard
  ? [npm('build:web'), npm('native:web'), ['npx', 'playwright', 'test', '--project=web', '--project=native', shard]]
  : noBrowser ? BASE : [...BASE, npm('test:e2e'), npm('test:e2e:native')];

for (const [command, ...rest] of gates) {
  const name = [command, ...rest].join(' ');
  console.log(`\n$ ${name}`);
  const { status } = spawnSync(command, rest, { stdio: 'inherit', env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' } });
  if (status !== 0) {
    console.error(`\nStopped: “${name}” failed.`);
    process.exit(1);
  }
}
console.log(`\nAll ${gates.length} gates passed.`);
