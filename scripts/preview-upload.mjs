/** Builds the current state, committed or not, and uploads it to the fixed preview address. Never touches production. */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { missingInBuild } from './lib/deploy-ready.mjs';

// Cloudflare Pages publishes only the branch "main" to tapforwords.app; every other name gets an address of its own.
const BRANCH = 'vorschau';
const ADDRESS = `https://${BRANCH}.tapforwords.pages.dev`;
const run = (command, ...args) => execFileSync(command, args, { stdio: 'inherit', env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' } });

run('npm', 'run', 'build');

const problems = missingInBuild('dist', JSON.parse(readFileSync('src/data/voices.json', 'utf8')));
if (problems.length) {
  console.error(`Not ready to upload:\n${problems.map((p) => `- ${p}`).join('\n')}`);
  process.exit(1);
}

run('npx', 'wrangler', 'pages', 'deploy', 'dist', '--project-name', 'tapforwords', '--branch', BRANCH, '--commit-dirty=true');
const { build, version } = JSON.parse(readFileSync('dist/build.json', 'utf8'));
console.log(`Preview ${version} (${build}): ${ADDRESS}`);
