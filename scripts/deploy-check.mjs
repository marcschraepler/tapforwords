/** Looks at the state right before the upload by hand. Uploads nothing. */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { missingSheets } from './lib/board-pdfs.mjs';
import { missingInBuild, partnersInBuild } from './lib/deploy-ready.mjs';

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
const problems = [...missingInBuild('dist', JSON.parse(readFileSync('src/data/voices.json', 'utf8'))), ...missingSheets('dist'), ...(existsSync('dist') ? partnersInBuild('dist') : [])];

if (git('status', '--porcelain')) problems.push('there are uncommitted changes');
if (!git('tag', '--points-at', 'HEAD').split('\n').includes(`v${version}`)) problems.push(`the current commit is not the release v${version}`);
// The GitHub Release only exists after green CI, browser tests included.
try {
  execFileSync('gh', ['release', 'view', `v${version}`], { stdio: 'ignore' });
} catch {
  problems.push(`there is no GitHub Release v${version} yet (or gh cannot reach GitHub)`);
}
if (existsSync('dist/index.html') && statSync('dist/index.html').mtimeMs < Number(git('log', '-1', '--format=%ct')) * 1000) problems.push('the build is older than the last commit');

if (problems.length) {
  console.error(`Not ready to upload:\n${problems.map((p) => `- ${p}`).join('\n')}`);
  process.exit(1);
}
console.log(`dist is complete and belongs to v${version}.`);
