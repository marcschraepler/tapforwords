/** The CI runs of a commit on `main`, asked from GitHub with `gh`. */
import { execFileSync } from 'node:child_process';
import { setTimeout as pause } from 'node:timers/promises';
import { ciVerdict } from './ci-verdict.mjs';

/** @param {string} repo owner/name @param {string} commit */
export const ciOf = (repo, commit) =>
  ciVerdict(JSON.parse(execFileSync('gh', ['api', `repos/${repo}/actions/workflows/ci.yml/runs?head_sha=${commit}&event=push&branch=main`], { encoding: 'utf8' })).workflow_runs);

const STEP = 20_000;
const MISSING_AFTER = 5 * 60_000;
const END = 60 * 60_000;

/** Resolves when CI is green for the commit; throws if it is red, missing or takes too long. */
export async function waitForCi(repo, commit) {
  const start = Date.now();
  let state = '';
  for (;;) {
    let verdict = 'unknown';
    try {
      verdict = ciOf(repo, commit);
    } catch {
      console.log('GitHub did not answer; asking again.');
    }
    if (verdict !== state) console.log(`CI for ${commit.slice(0, 7)}: ${(state = verdict)}`);
    if (verdict === 'green') return;
    if (verdict === 'red') throw new Error('CI did not pass for this commit. No release.');
    const waited = Date.now() - start;
    if (verdict === 'missing' && waited > MISSING_AFTER) throw new Error('There is no CI run for this commit: push `main` as well.');
    if (waited > END) throw new Error('CI did not finish in time.');
    await pause(STEP);
  }
}
