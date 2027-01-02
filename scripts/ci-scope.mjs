/**
 * CI: says whether this push needs the browser tests (`browser=true|false` for GITHUB_OUTPUT). Rules: scripts/lib/ci-scope.mjs.
 * If anything about it is unclear, they run.
 */
import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { testedBefore, withoutEffect } from './lib/ci-scope.mjs';
import { ciOf } from './lib/ci-runs.mjs';

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
const repo = process.env.GITHUB_REPOSITORY;
const head = git('rev-parse', 'HEAD').trim();

let base = null;
try {
  if (process.env.GITHUB_EVENT_NAME !== 'push') console.log('Not a push to main.');
  else {
    const ancestors = git('rev-list', '--first-parent', '--max-count=20', '--skip=1', 'HEAD').split('\n').filter(Boolean);
    base = testedBefore(
      ancestors,
      (ancestor) => git('diff', '--name-only', '--no-renames', '-z', ancestor, head).split('\0').filter(Boolean)
        .every((file) => withoutEffect(file, () => [git('show', `${ancestor}:${file}`), git('show', `${head}:${file}`)])),
      (ancestor) => ciOf(repo, ancestor),
    );
  }
} catch (error) {
  console.log(`Could not decide: ${error.message}`);
}
console.log(base ? `No browser tests: nothing they could see changed since ${base.slice(0, 8)}, which is green.` : 'The browser tests run.');
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `browser=${base === null}\n`);
