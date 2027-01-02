/**
 * Release workflow: the browser and other gates ran once, in CI, for the push of this commit to `main`.
 * Waits for that run and fails if it is red, cancelled or missing. After a re-run of CI, re-run the release workflow.
 */
import { waitForCi } from './lib/ci-runs.mjs';

const [commit] = process.argv.slice(2);
const repo = process.env.GITHUB_REPOSITORY;
if (!commit || !repo) {
  console.error('Usage: GITHUB_REPOSITORY=<owner/repo> node scripts/ci-green.mjs <commit>');
  process.exit(2);
}
try {
  await waitForCi(repo, commit);
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
