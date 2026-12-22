/**
 * All quality gates in one place: locally, in CI and in the release script. Stops at the first failure.
 * Browser tests need Chromium once: `npx playwright install chromium`.
 */
import { spawnSync } from 'node:child_process';

const GATES = ['check', 'lint', 'build', 'native:web', 'test', 'test:e2e', 'test:e2e:native'];

for (const gate of GATES) {
  console.log(`\n$ npm run ${gate}`);
  const { status } = spawnSync('npm', ['run', gate], { stdio: 'inherit', env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' } });
  if (status !== 0) {
    console.error(`\nStopped: “${gate}” failed.`);
    process.exit(1);
  }
}
console.log(`\nAll ${GATES.length} gates passed.`);
