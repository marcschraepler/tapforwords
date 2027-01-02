/**
 * Builds the current state, committed or not, and uploads it to the fixed preview address. Never touches production.
 * It has a folder of its own, so that `dist` stays what tapforwords.app gets; experiments switched on only here: src/lib/suggestions-flag.ts. Settings and database come from `env.preview` in wrangler.jsonc.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { missingInBuild } from './lib/deploy-ready.mjs';

// Cloudflare Pages publishes only the branch "main" to tapforwords.app; every other name gets an address of its own.
const BRANCH = 'vorschau';
const DIST = 'dist-preview';
const ADDRESS = `https://${BRANCH}.tapforwords.pages.dev`;
const run = (command, ...args) => execFileSync(command, args, { stdio: 'inherit', env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1', PUBLIC_TFW_SUGGESTIONS: '1' } });

run('npx', 'astro', 'build', '--outDir', DIST);
run('node', 'scripts/generate-board-pdfs.mjs', DIST);

const problems = missingInBuild(DIST, JSON.parse(readFileSync('src/data/voices.json', 'utf8')));
if (problems.length) {
  console.error(`Not ready to upload:\n${problems.map((p) => `- ${p}`).join('\n')}`);
  process.exit(1);
}

run('npx', 'wrangler', 'pages', 'deploy', DIST, '--project-name', 'tapforwords', '--branch', BRANCH, '--commit-dirty=true');
const { build, version } = JSON.parse(readFileSync(`${DIST}/build.json`, 'utf8'));
console.log(`Preview ${version} (${build}): ${ADDRESS}`);
