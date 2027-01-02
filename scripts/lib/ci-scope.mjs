/**
 * Which pushes may leave out the browser tests: those that change nothing a browser test could see, on top of a commit whose
 * CI is green. Used by scripts/ci-scope.mjs; tested in src/lib/__tests__/release.test.ts.
 */

const withoutVersion = {
  'package.json': (text) => {
    const rest = JSON.parse(text);
    delete rest.version;
    return JSON.stringify(rest);
  },
  'package-lock.json': (text) => {
    const rest = JSON.parse(text);
    delete rest.version;
    if (rest.packages?.['']) delete rest.packages[''].version;
    return JSON.stringify(rest);
  },
  'CITATION.cff': (text) => text.replace(/^(version|date-released): .*$/gm, '$1:'),
};

/**
 * @param {string} file
 * @param {() => [string, string]} contents the file before and after
 */
export function withoutEffect(file, contents) {
  if (file.startsWith('docs/') || file === 'CHANGELOG.md') return true;
  const rest = Object.hasOwn(withoutVersion, file) ? withoutVersion[file] : undefined;
  if (!rest) return false;
  const [before, after] = contents();
  return rest(before) === rest(after);
}

/**
 * The newest earlier commit that is green and differs from this one only in files without effect, or null: then the tests run.
 * A red, cancelled or unfinished commit is stepped over only while everything since stays without effect, so a change to the
 * app never goes untested because a change to the documentation came after it.
 * @param {string[]} ancestors newest first, without the commit itself
 * @param {(ancestor: string) => boolean} harmlessSince
 * @param {(ancestor: string) => string} verdict see ci-verdict.mjs
 */
export function testedBefore(ancestors, harmlessSince, verdict) {
  for (const ancestor of ancestors) {
    if (!harmlessSince(ancestor)) return null;
    if (verdict(ancestor) === 'green') return ancestor;
  }
  return null;
}
