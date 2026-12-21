import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { section, hasEntries, isPrerelease, lastPublication, nextVersion, releaseNotes, cutRelease } from '../../../scripts/lib/changelog.mjs';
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
