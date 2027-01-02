#!/usr/bin/env node
/**
 * Everything after Marc's approval in one go: cut the version, wait for CI, publish the tag and the GitHub Release, upload to
 * production and look at the live site. Only Marc runs or orders it. Stops at the first problem; before the upload, nothing is live.
 *
 * Usage: npm run release:publish -- <patch|minor|major|x.y.z> [--dry-run]
 *        npm run release:publish            continues a release that was cut but stopped on the way
 */
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { setTimeout as pause } from 'node:timers/promises';
import { waitForCi } from './lib/ci-runs.mjs';
import { isPrerelease, nextVersion } from './lib/changelog.mjs';

const SITE = 'https://tapforwords.app';
const args = process.argv.slice(2);
const dry = args.includes('--dry-run');
const kind = args.find((a) => !a.startsWith('--'));
const root = new URL('../', import.meta.url);
process.chdir(root.pathname);

const out = (cmd, ...a) => execFileSync(cmd, a, { encoding: 'utf8' }).trim();
const run = (cmd, ...a) => execFileSync(cmd, a, { stdio: 'inherit' });
const pkg = () => JSON.parse(readFileSync('package.json', 'utf8'));
const repo = String(pkg().repository.url).match(/github\.com\/(.+?)(?:\.git)?$/)[1];
const step = (text) => console.log(`\n== ${text}`);

/** Like `run`, but other things can go on meanwhile. */
const alongside = (cmd, ...a) => {
  const child = spawn(cmd, a, { stdio: 'inherit' });
  const done = new Promise((resolve, reject) => {
    child.on('error', reject);
    child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`“${[cmd, ...a].join(' ')}” failed.`))));
  });
  return { done, stop: () => child.kill() };
};

async function until(what, minutes, check) {
  const end = Date.now() + minutes * 60_000;
  for (;;) {
    const problem = await check();
    if (!problem) return;
    if (Date.now() > end) throw new Error(`${what}: ${problem}`);
    await pause(5000);
  }
}

const released = (tag) => {
  try {
    out('gh', 'release', 'view', tag, '--repo', repo, '--json', 'tagName');
    return true;
  } catch {
    return false;
  }
};

async function main() {
  if (out('git', 'rev-parse', '--abbrev-ref', 'HEAD') !== 'main') throw new Error('Releases are cut on main.');
  if (out('git', 'status', '--porcelain')) throw new Error('Working directory is not clean.');
  run('git', 'fetch', '--quiet', 'origin', 'main');
  const cut = out('git', 'tag', '--points-at', 'HEAD').split('\n').includes(`v${pkg().version}`);
  if (!kind && !cut) throw new Error('The current commit is not a release. Say which one to cut: patch, minor, major or x.y.z.');
  if (kind && isPrerelease(nextVersion(pkg().version, kind))) throw new Error('Pre-releases do not go to production; use `npm run release`.');
  const ahead = out('git', 'rev-list', '--count', 'origin/main..HEAD');
  if (out('git', 'rev-list', '--count', 'HEAD..origin/main') !== '0' || (!cut && ahead !== '0')) throw new Error('main and origin/main differ.');
  out('npx', 'wrangler', '--version');

  if (kind) {
    if (dry) return run('node', 'scripts/release.mjs', kind, '--dry-run');
    step('CI of the approved state');
    await waitForCi(repo, out('git', 'rev-parse', 'HEAD'));
    run('npm', 'run', 'voices:fetch');
    step('Cut the version');
    // The same gates have just passed for this state, and CI runs them again for the release commit before anything is published.
    run('node', 'scripts/release.mjs', kind, '--skip-checks');
  } else if (dry) return console.log(`Would continue with v${pkg().version}.`);

  const { version } = pkg();
  const tag = `v${version}`;
  const head = out('git', 'rev-parse', 'HEAD');
  run('git', 'push', 'origin', 'main');

  step('CI of the release, and the build meanwhile');
  const build = alongside('npm', 'run', 'build');
  try {
    await Promise.all([waitForCi(repo, head), build.done]);
  } catch (error) {
    build.stop();
    throw error;
  }

  step(`Publish ${tag}`);
  if (out('git', 'rev-parse', `${tag}^{commit}`) !== head) throw new Error(`${tag} does not belong to the current commit.`);
  run('git', 'push', 'origin', `refs/tags/${tag}`);
  await until('GitHub Release', 10, () => (released(tag) ? null : `${tag} has not appeared; see the workflow “Release”`));

  step('Upload to production');
  run('npm', 'run', 'deploy:check');
  run('npx', 'wrangler', 'pages', 'deploy', 'dist', '--project-name', 'tapforwords', '--branch', 'main');

  step('Look at the live site');
  const expected = JSON.parse(readFileSync('dist/build.json', 'utf8'));
  // For a minute or so some places still answer with the version before.
  await until('Live site', 5, async () => {
    try {
      const live = await (await fetch(`${SITE}/build.json?at=${Date.now()}`, { signal: AbortSignal.timeout(15_000) })).json();
      if (live.build !== expected.build || live.version !== version) return `shows ${live.version} (${live.build})`;
      const pages = ['/', ...readdirSync('dist').filter((name) => /^[a-z]{2}$/.test(name) && existsSync(`dist/${name}/manifest.webmanifest`)).map((name) => `/${name}/`)];
      const answers = await Promise.all(pages.map(async (page) => [page, (await fetch(SITE + page, { signal: AbortSignal.timeout(15_000) })).status]));
      const bad = answers.filter(([, answer]) => answer !== 200);
      return bad.length ? `no answer for ${bad.map(([page]) => page).join(', ')}` : null;
    } catch (error) {
      return error.message;
    }
  });
  console.log(`\n${tag} is live: ${SITE}`);
}

main().catch((error) => {
  console.error(`\nStopped: ${error.message}`);
  process.exit(1);
});
