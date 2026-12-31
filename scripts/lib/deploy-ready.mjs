import { existsSync, readFileSync, statSync } from 'node:fs';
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
 * Preview experiments found in a build. They are switched on by an environment variable at build time, so a shell that
 * still carries the variable would put them into a release unnoticed.
 * @param {string} dist folder of the build
 * @returns {string[]}
 */
export function experimentsInBuild(dist) {
  const problems = [];
  const file = join(dist, 'build.json');
  const named = existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')).experiments ?? []) : [];
  for (const name of named) problems.push(`the build contains the preview experiment "${name}"`);
  if (!named.includes('reading') && existsSync(join(dist, 'read', 'index.html'))) problems.push('the build contains the pages of the preview experiment "reading"');
  return problems;
}
