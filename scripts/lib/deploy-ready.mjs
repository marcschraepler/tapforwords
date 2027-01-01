import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

/**
 * What the build is missing for an upload. The voice models are not in the repository, so a build without
 * `npm run voices:fetch` looks complete and would take the spoken voices away from everyone.
 * @param {string} dist folder of the build
 * @param {{ piperRevision: string, stimmen: { sprache: string, art: string, engine: string, ladbar?: boolean }[] }} voices
 * @returns {string[]}
 */
export function missingInBuild(dist, voices) {
  if (!existsSync(join(dist, 'index.html'))) return [`${dist} has no build`];
  const problems = [];
  for (const file of ['sw.js', '_headers', '_redirects', 'sitemap-index.xml', 'robots.txt']) if (!existsSync(join(dist, file))) problems.push(`${file} is missing`);
  for (const v of voices.stimmen.filter((x) => x.ladbar && x.engine === 'piper')) {
    const folder = join(dist, 'sprechhilfe-stimmen', `${v.sprache}-${v.art}`);
    const index = join(folder, 'index.json');
    if (!existsSync(index)) {
      problems.push(`voice model ${v.sprache}-${v.art} is missing`);
      continue;
    }
    const { revision, teile: parts } = JSON.parse(readFileSync(index, 'utf8'));
    if (revision !== voices.piperRevision) problems.push(`voice model ${v.sprache}-${v.art} has another revision`);
    for (const p of parts) if (statSync(join(folder, p.datei), { throwIfNoEntry: false })?.size !== p.bytes) problems.push(`voice model ${v.sprache}-${v.art}: ${p.datei} is incomplete`);
  }
  return problems;
}

/**
 * “Read” in a build for the stores, where it must not be: its text recognition needs WASM files, which the package check
 * forbids (docs/reading.md).
 * @param {string} dist folder of the build
 * @returns {string[]}
 */
export function readingInBuild(dist) {
  return ['read/index.html', 'read-models'].filter((name) => existsSync(join(dist, name))).map((name) => `the build contains “Read” (${name})`);
}

/**
 * Partner profiles in a build: every one of them in a build for the stores, which has none, and only the invented ones
 * (`demo-`) in a build for tapforwords.app (docs/partners/profiles.md).
 * @param {string} dist folder of the build
 * @param {{ any?: boolean }} [which] `any`: real partners count too
 * @returns {string[]}
 */
export function partnersInBuild(dist, { any = false } = {}) {
  const trace = any ? /data-app-partner|tfw-partner|demo-bruecke|demo-paroles|sprechhilfe-bilder\/partner/ : /demo-bruecke|demo-paroles/;
  return readdirSync(dist, { recursive: true })
    .map((name) => String(name).replaceAll('\\', '/'))
    .filter((name) => trace.test(name) || (/\.(html|js|css|json|xml|webmanifest)$/.test(name) && trace.test(readFileSync(join(dist, name), 'utf8'))))
    .map((name) => `the build contains a partner profile (${name})`);
}
