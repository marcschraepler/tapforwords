/**
 * Release workflow: the browser and other gates ran once, in CI, for the push of this commit to `main`.
 * Waits for that run and fails if it is red, cancelled or missing. After a re-run of CI, re-run the release workflow.
 */
import { execFileSync } from 'node:child_process';
import { setTimeout as pause } from 'node:timers/promises';
import { ciVerdict } from './lib/ci-verdict.mjs';

const [commit] = process.argv.slice(2);
const repo = process.env.GITHUB_REPOSITORY;
if (!commit || !repo) {
  console.error('Usage: GITHUB_REPOSITORY=<owner/repo> node scripts/ci-green.mjs <commit>');
  process.exit(2);
}

const STEP = 20_000;
const MISSING_AFTER = 5 * 60_000;
const END = 60 * 60_000;
const start = Date.now();
let state = '';
for (;;) {
  let runs = null;
  try {
    runs = JSON.parse(execFileSync('gh', ['api', `repos/${repo}/actions/workflows/ci.yml/runs?head_sha=${commit}&event=push&branch=main`], { encoding: 'utf8' })).workflow_runs;
  } catch {
    console.log('GitHub did not answer; asking again.');
  }
  const verdict = runs ? ciVerdict(runs) : 'unknown';
  if (verdict !== state) console.log(`CI for ${commit.slice(0, 7)}: ${(state = verdict)}`);
  if (verdict === 'green') process.exit(0);
  const waited = Date.now() - start;
  if (verdict === 'red') {
    console.error('CI did not pass for this commit. No release.');
    process.exit(1);
  }
  if ((verdict === 'missing' && waited > MISSING_AFTER) || waited > END) {
    console.error(verdict === 'missing' ? 'There is no CI run for this commit: push `main` as well.' : 'CI did not finish in time.');
    process.exit(1);
  }
  await pause(STEP);
}
