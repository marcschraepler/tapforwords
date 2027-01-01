/**
 * Builds the current state, committed or not, and uploads it to the fixed preview address. Never touches production.
 * The preview also has the invented partners, so it has a folder of its own and `dist` stays what tapforwords.app gets.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { missingInBuild } from './lib/deploy-ready.mjs';

// Cloudflare Pages publishes only the branch "main" to tapforwords.app; every other name gets an address of its own.
const BRANCH = 'vorschau';
const DIST = 'dist-preview';
const ADDRESS = `https://${BRANCH}.tapforwords.pages.dev`;
const run = (command, ...args) => execFileSync(command, args, { stdio: 'inherit', env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' } });

run('npm', 'run', 'build:preview');
run('node', 'scripts/generate-board-pdfs.mjs', DIST);

const problems = missingInBuild(DIST, JSON.parse(readFileSync('src/data/voices.json', 'utf8')));
if (problems.length) {
  console.error(`Not ready to upload:\n${problems.map((p) => `- ${p}`).join('\n')}`);
  process.exit(1);
}

run('npx', 'wrangler', 'pages', 'deploy', DIST, '--project-name', 'tapforwords', '--branch', BRANCH, '--commit-dirty=true');
const { build, version } = JSON.parse(readFileSync(`${DIST}/build.json`, 'utf8'));
console.log(`Preview ${version} (${build}): ${ADDRESS}`);
