import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { section, hasEntries, isPrerelease, lastPublication, nextVersion, releaseNotes, cutRelease } from '../../../scripts/lib/changelog.mjs';
import { testedBefore, withoutEffect } from '../../../scripts/lib/ci-scope.mjs';
import { ciVerdict } from '../../../scripts/lib/ci-verdict.mjs';
import { missingInBuild } from '../../../scripts/lib/deploy-ready.mjs';
import { groupOf, listedTests } from '../../../scripts/lib/test-groups.mjs';
import { APP_VERSION, versionsText } from '../version';

const REPO = 'https://github.com/marcschraepler/tapforwords';
const EXAMPLE = `# Changelog

## [Unreleased]

- **New:** Something.

## [1.0.0] - 2026-12-10

- Erste Version.

[Unreleased]: ${REPO}/compare/v1.0.0...HEAD
[1.0.0]: ${REPO}/releases/tag/v1.0.0
`;

describe('Release-Management: Versionen', () => {
  it('increments patch, minor and major', () => {
    expect(nextVersion('1.2.3', 'patch')).toBe('1.2.4');
    expect(nextVersion('1.2.3', 'minor')).toBe('1.3.0');
    expect(nextVersion('1.2.3', 'major')).toBe('2.0.0');
  });

  it('accepts explicit versions and rejects nonsense', () => {
    expect(nextVersion('1.0.0', '1.1.0-rc.1')).toBe('1.1.0-rc.1');
    expect(() => nextVersion('1.0.0', 'groß')).toThrow();
    expect(() => nextVersion('kaputt', 'patch')).toThrow();
  });

  it('recognises pre-releases', () => {
    expect(isPrerelease('1.1.0-rc.1')).toBe(true);
    expect(isPrerelease('1.1.0')).toBe(false);
  });
});

describe('Release-Management: CHANGELOG.md', () => {
  it('reads sections and recognises entries', () => {
    expect(hasEntries(section(EXAMPLE, 'Unreleased'))).toBe(true);
    expect(section(EXAMPLE, '1.0.0')).toBe('- Erste Version.');
    expect(section(EXAMPLE, '9.9.9')).toBeNull();
    expect(hasEntries('\n\n')).toBe(false);
  });

  it('uses [Unreleased] for pre-releases without their own section', () => {
    expect(releaseNotes(EXAMPLE, '1.1.0-rc.1')).toContain('Something.');
    expect(releaseNotes(EXAMPLE, '1.1.0')).toBeNull();
  });

  it('cuts a release and maintains the links', () => {
    const updated = cutRelease(EXAMPLE, { version: '1.1.0', date: '2027-01-05', previous: '1.0.0', repoUrl: REPO });
    expect(updated).toContain('## [Unreleased]\n\n## [1.1.0] - 2027-01-05\n\n- **New:** Something.');
    expect(section(updated, 'Unreleased')).toBe('');
    expect(section(updated, '1.1.0')).toContain('Something.');
    expect(updated).toContain(`[Unreleased]: ${REPO}/compare/v1.1.0...HEAD\n[1.1.0]: ${REPO}/compare/v1.0.0...v1.1.0`);
    expect(updated).toContain(`[1.0.0]: ${REPO}/releases/tag/v1.0.0`);
    expect(lastPublication(updated)).toBe('1.1.0');
  });

  it('refuses duplicate versions', () => {
    expect(() => cutRelease(EXAMPLE, { version: '1.0.0', date: '2027-01-05', previous: null, repoUrl: REPO })).toThrow(/already/);
  });

  it('the real CHANGELOG.md can be cut and is English', () => {
    const md = readFileSync(resolve(__dirname, '../../../CHANGELOG.md'), 'utf8');
    // Before a release the notes are under [Unreleased], afterwards in the section of the current version.
    const unreleased = section(md, 'Unreleased');
    const latest = hasEntries(unreleased) ? unreleased : section(md, APP_VERSION);
    expect(hasEntries(latest)).toBe(true);
    expect(latest).not.toContain('### Deutsch');
    expect(latest).toMatch(/^- \*\*(New|Improved|Fixed|Data):\*\* /m);
    expect(() => cutRelease(md, { version: '99.0.0', date: '2099-01-01', previous: null, repoUrl: REPO })).not.toThrow();
  });
});

describe('Release-Management: Versionsanzeige', () => {
  it('shows the version from package.json in every language', () => {
    expect(APP_VERSION).toMatch(/^\d+\.\d+\.\d+/);
    expect(versionsText('de')).toBe(`Version ${APP_VERSION}`);
    expect(versionsText('es')).toBe(`Versión ${APP_VERSION}`);
  });
});

describe('Release-Management: one version everywhere, nothing missing in the upload', () => {
  const json = (path: string) => JSON.parse(readFileSync(path, 'utf8'));

  it('package.json, package-lock.json and changelog agree', () => {
    const { version } = json('package.json');
    const lock = json('package-lock.json');
    expect([lock.version, lock.packages[''].version, APP_VERSION]).toEqual([version, version, version]);
    if (!isPrerelease(version)) expect(section(readFileSync('CHANGELOG.md', 'utf8'), version)).not.toBeNull();
  });

  it('judges a commit by its newest CI run', () => {
    const run = (run_number: number, status: string, conclusion: string | null) => ({ run_number, status, conclusion });
    expect(ciVerdict([])).toBe('missing');
    expect(ciVerdict([run(1, 'in_progress', null)])).toBe('running');
    expect(ciVerdict([run(1, 'completed', 'success')])).toBe('green');
    for (const bad of ['failure', 'cancelled', 'timed_out', 'skipped']) expect(ciVerdict([run(1, 'completed', bad)]), bad).toBe('red');
    expect(ciVerdict([run(1, 'completed', 'success'), run(2, 'completed', 'failure')])).toBe('red');
  });

  it('a red gate stops the release and CI, browser tests included', () => {
    const verify = readFileSync('scripts/verify.mjs', 'utf8');
    for (const gate of ['check', 'lint', 'build', 'test', 'test:e2e', 'test:e2e:native']) expect(verify).toContain(`'${gate}'`);
    for (const file of ['scripts/release.mjs', '.github/workflows/ci.yml']) expect(readFileSync(file, 'utf8'), file).toContain('verify');
    // CI runs the browser tests on every push to main; the release waits for that run, the upload for the release.
    expect(readFileSync('.github/workflows/ci.yml', 'utf8')).toContain('--shard=');
    const release = readFileSync('.github/workflows/release.yml', 'utf8');
    expect(release.indexOf('scripts/ci-green.mjs')).toBeGreaterThan(0);
    expect(release.indexOf('scripts/ci-green.mjs')).toBeLessThan(release.indexOf('gh release create'));
    expect(readFileSync('scripts/deploy-check.mjs', 'utf8')).toContain("['release', 'view'");
  });

  it('leaves out the browser tests only for what they cannot see', () => {
    const files = (before: string, after: string) => () => [before, after] as [string, string];
    const never = () => { throw new Error('not needed'); };
    for (const file of ['docs/a.md', 'docs/partners/de.md', 'CHANGELOG.md']) expect(withoutEffect(file, never), file).toBe(true);
    for (const file of ['src/lib/library.ts', 'AGENTS.md', '.github/workflows/ci.yml', 'scripts/verify.mjs', 'e2e/boards.e2e.ts', 'docsx/a.md', 'toString']) expect(withoutEffect(file, never), file).toBe(false);
    const pkg = (version: string, astro = '1') => JSON.stringify({ name: 'x', version, dependencies: { astro } });
    expect(withoutEffect('package.json', files(pkg('1.0.0'), pkg('1.1.0')))).toBe(true);
    expect(withoutEffect('package.json', files(pkg('1.0.0'), pkg('1.1.0', '2')))).toBe(false);
    const lock = (version: string, astro = '1') => JSON.stringify({ version, packages: { '': { version }, 'node_modules/astro': { version: astro } } });
    expect(withoutEffect('package-lock.json', files(lock('1.0.0'), lock('1.1.0')))).toBe(true);
    expect(withoutEffect('package-lock.json', files(lock('1.0.0'), lock('1.1.0', '2')))).toBe(false);
    expect(withoutEffect('CITATION.cff', files('title: a\nversion: 1\ndate-released: 1', 'title: a\nversion: 2\ndate-released: 2'))).toBe(true);
    expect(withoutEffect('CITATION.cff', files('title: a\nversion: 1', 'title: b\nversion: 2'))).toBe(false);
  });

  it('never lets a change to the documentation hide an untested change to the app', () => {
    const verdicts: Record<string, string> = { docs: 'red', app: 'running', old: 'green' };
    const verdict = (c: string) => verdicts[c]!;
    // docs and app are newer than old; only what came after “app” is without effect.
    expect(testedBefore(['docs', 'app', 'old'], (c) => c !== 'old', verdict)).toBeNull();
    expect(testedBefore(['docs', 'app', 'old'], (c) => c !== 'old', (c) => (c === 'app' ? 'green' : verdict(c)))).toBe('app');
    expect(testedBefore(['app', 'old'], () => false, () => 'green')).toBeNull();
    expect(testedBefore([], () => true, () => 'green')).toBeNull();
    const ci = readFileSync('.github/workflows/ci.yml', 'utf8');
    expect(ci).toContain("if: needs.scope.outputs.browser != 'false'");
    expect(readFileSync('scripts/publish.mjs', 'utf8').indexOf("'push', 'origin', `refs/tags/")).toBeGreaterThan(readFileSync('scripts/publish.mjs', 'utf8').indexOf('await Promise.all([waitForCi(repo, head)'));
  });

  it('runs every browser test on exactly one CI machine', () => {
    const tests = Array.from({ length: 21 }, (_, i) => `[web] › a.e2e.ts:${i + 1}:1 › test ${i}`);
    expect(listedTests(`Listing tests:\n  ${tests.join('\n  ')}\nTotal: 21 tests in 1 file\n`)).toEqual(tests);
    expect(() => listedTests(`  ${tests[0]}\nTotal: 2 tests in 1 file\n`)).toThrow();
    const groups = Array.from({ length: 8 }, (_, i) => groupOf(tests, i + 1, 8));
    expect(groups.flat().sort()).toEqual([...tests].sort());
    expect(Math.max(...groups.map((g) => g.length)) - Math.min(...groups.map((g) => g.length))).toBeLessThanOrEqual(1);
    const ci = readFileSync('.github/workflows/ci.yml', 'utf8');
    const parts = JSON.parse(ci.match(/part: (\[.*\])/)![1]) as number[];
    expect(parts).toEqual(Array.from({ length: parts.length }, (_, i) => i + 1));
    expect(ci).toContain(`--shard=\${{ matrix.part }}/${parts.length}`);
  });

  it('notices missing and cut-off voice models in the build', () => {
    const dist = mkdtempSync(join(tmpdir(), 'dist-'));
    const voices = { piperRevision: 'r1', stimmen: [{ sprache: 'de', art: 'w', engine: 'piper', ladbar: true }, { sprache: 'sv', art: 'w', engine: 'piper', ladbar: false }] };
    expect(missingInBuild(dist, voices)).toHaveLength(1);
    for (const f of ['index.html', 'sw.js', '_headers', '_redirects', 'sitemap-index.xml', 'robots.txt']) writeFileSync(join(dist, f), '');
    expect(missingInBuild(dist, voices)).toEqual(['voice model de-w is missing']);
    const folder = join(dist, 'sprechhilfe-stimmen/de-w');
    mkdirSync(folder, { recursive: true });
    writeFileSync(join(folder, 'index.json'), JSON.stringify({ revision: 'r1', teile: [{ datei: 'teil-0.bin', bytes: 3 }] }));
    writeFileSync(join(folder, 'teil-0.bin'), 'ab');
    expect(missingInBuild(dist, voices)).toEqual(['voice model de-w: teil-0.bin is incomplete']);
    writeFileSync(join(folder, 'teil-0.bin'), 'abc');
    expect(missingInBuild(dist, voices)).toEqual([]);
  });
});
