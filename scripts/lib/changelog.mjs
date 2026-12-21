/**
 * Pure helper functions for versions and CHANGELOG.md (format: Keep a Changelog).
 * Used by scripts/release.mjs and scripts/release-notes.mjs; tested in src/lib/__tests__/release.test.ts.
 */

const SEMVER = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/;

/** @param {string} v */
export const isVersion = (v) => SEMVER.test(v);

/** @param {string} v */
export const isPrerelease = (v) => SEMVER.exec(v)?.[4] !== undefined;

/**
 * @param {string} current current version, e.g. "1.2.3"
 * @param {string} kind "patch" | "minor" | "major" or an explicit version
 */
export function nextVersion(current, kind) {
  const m = SEMVER.exec(current);
  if (!m) throw new Error(`Invalid current version: ${current}`);
  const [major, minor, patch] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (kind === 'major') return `${major + 1}.0.0`;
  if (kind === 'minor') return `${major}.${minor + 1}.0`;
  if (kind === 'patch') return `${major}.${minor}.${patch + 1}`;
  if (isVersion(kind)) return kind;
  throw new Error(`Unknown release type: ${kind} (allowed: patch, minor, major or x.y.z[-rc.1])`);
}

const heading = (title) => new RegExp(`^## \\[${title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\](?: - .*)?$`, 'm');

/**
 * Text of a section without its heading, or null if it does not exist.
 * @param {string} md
 * @param {string} title "Unreleased" or a version
 */
export function section(md, title) {
  const start = heading(title).exec(md);
  if (!start) return null;
  const rest = md.slice(start.index + start[0].length);
  const end = /^(?:## \[|\[[^\]]+\]: )/m.exec(rest);
  return (end ? rest.slice(0, end.index) : rest).trim();
}

/** Whether a section contains at least one list item. @param {string | null} text */
export const hasEntries = (text) => !!text && /^\s*[-*] \S/m.test(text);

/**
 * Release notes for a version. Pre-releases without their own section use [Unreleased].
 * @param {string} md
 * @param {string} version
 */
export function releaseNotes(md, version) {
  const own = section(md, version);
  if (own !== null) return own;
  return isPrerelease(version) ? section(md, 'Unreleased') : null;
}

/**
 * Moves [Unreleased] into a new version section and maintains the compare links.
 * @param {string} md
 * @param {{ version: string; date: string; previous: string | null; repoUrl: string }} o
 */
export function cutRelease(md, { version, date, previous, repoUrl }) {
  if (!heading('Unreleased').test(md)) throw new Error('CHANGELOG.md has no section "## [Unreleased]".');
  if (heading(version).test(md)) throw new Error(`CHANGELOG.md already contains version ${version}.`);
  let updated = md.replace(heading('Unreleased'), `## [Unreleased]\n\n## [${version}] - ${date}`);
  const comparison = previous ? `${repoUrl}/compare/v${previous}...v${version}` : `${repoUrl}/releases/tag/v${version}`;
  const unreleasedLink = `[Unreleased]: ${repoUrl}/compare/v${version}...HEAD`;
  if (/^\[Unreleased\]: .*$/m.test(updated)) {
    updated = updated.replace(/^\[Unreleased\]: .*$/m, `${unreleasedLink}\n[${version}]: ${comparison}`);
  } else {
    updated = `${updated.trimEnd()}\n\n${unreleasedLink}\n[${version}]: ${comparison}\n`;
  }
  return updated;
}

/** Last non-pre-release version from the links at the end, or null. @param {string} md */
export function lastPublication(md) {
  for (const m of md.matchAll(/^## \[(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)\]/gm)) if (!isPrerelease(m[1])) return m[1];
  return null;
}
