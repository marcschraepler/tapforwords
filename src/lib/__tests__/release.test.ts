import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { abschnitt, hatEintraege, istVorabversion, letzteVeroeffentlichung, naechsteVersion, releaseNotizen, schneideRelease } from '../../../scripts/lib/changelog.mjs';
import { APP_VERSION, versionsText } from '../version';

const REPO = 'https://github.com/marcschraepler/tapforwords';
const BEISPIEL = `# Changelog

## [Unreleased]

- **New:** Something.

## [1.0.0] - 2026-12-10

- Erste Version.

[Unreleased]: ${REPO}/compare/v1.0.0...HEAD
[1.0.0]: ${REPO}/releases/tag/v1.0.0
`;

describe('Release-Management: Versionen', () => {
  it('erhöht patch, minor und major', () => {
    expect(naechsteVersion('1.2.3', 'patch')).toBe('1.2.4');
    expect(naechsteVersion('1.2.3', 'minor')).toBe('1.3.0');
    expect(naechsteVersion('1.2.3', 'major')).toBe('2.0.0');
  });

  it('übernimmt explizite Versionen und lehnt Unsinn ab', () => {
    expect(naechsteVersion('1.0.0', '1.1.0-rc.1')).toBe('1.1.0-rc.1');
    expect(() => naechsteVersion('1.0.0', 'groß')).toThrow();
    expect(() => naechsteVersion('kaputt', 'patch')).toThrow();
  });

  it('erkennt Vorabversionen', () => {
    expect(istVorabversion('1.1.0-rc.1')).toBe(true);
    expect(istVorabversion('1.1.0')).toBe(false);
  });
});

describe('Release-Management: CHANGELOG.md', () => {
  it('liest Abschnitte und erkennt Einträge', () => {
    expect(hatEintraege(abschnitt(BEISPIEL, 'Unreleased'))).toBe(true);
    expect(abschnitt(BEISPIEL, '1.0.0')).toBe('- Erste Version.');
    expect(abschnitt(BEISPIEL, '9.9.9')).toBeNull();
    expect(hatEintraege('\n\n')).toBe(false);
  });

  it('nutzt für Vorabversionen ohne eigenen Abschnitt [Unreleased]', () => {
    expect(releaseNotizen(BEISPIEL, '1.1.0-rc.1')).toContain('Something.');
    expect(releaseNotizen(BEISPIEL, '1.1.0')).toBeNull();
  });

  it('schneidet ein Release und pflegt die Links', () => {
    const neu = schneideRelease(BEISPIEL, { version: '1.1.0', datum: '2027-01-05', vorherige: '1.0.0', repoUrl: REPO });
    expect(neu).toContain('## [Unreleased]\n\n## [1.1.0] - 2027-01-05\n\n- **New:** Something.');
    expect(abschnitt(neu, 'Unreleased')).toBe('');
    expect(abschnitt(neu, '1.1.0')).toContain('Something.');
    expect(neu).toContain(`[Unreleased]: ${REPO}/compare/v1.1.0...HEAD\n[1.1.0]: ${REPO}/compare/v1.0.0...v1.1.0`);
    expect(neu).toContain(`[1.0.0]: ${REPO}/releases/tag/v1.0.0`);
    expect(letzteVeroeffentlichung(neu)).toBe('1.1.0');
  });

  it('verweigert doppelte Versionen', () => {
    expect(() => schneideRelease(BEISPIEL, { version: '1.0.0', datum: '2027-01-05', vorherige: null, repoUrl: REPO })).toThrow(/bereits/);
  });

  it('das echte CHANGELOG.md ist schneidbar und englisch', () => {
    const md = readFileSync(resolve(__dirname, '../../../CHANGELOG.md'), 'utf8');
    // Vor einem Release stehen die Notizen unter [Unreleased], danach im Abschnitt der aktuellen Version.
    const unreleased = abschnitt(md, 'Unreleased');
    const neueste = hatEintraege(unreleased) ? unreleased : abschnitt(md, APP_VERSION);
    expect(hatEintraege(neueste)).toBe(true);
    expect(neueste).not.toContain('### Deutsch');
    expect(neueste).toMatch(/^- \*\*(New|Improved|Fixed|Data):\*\* /m);
    expect(() => schneideRelease(md, { version: '99.0.0', datum: '2099-01-01', vorherige: null, repoUrl: REPO })).not.toThrow();
  });
});

describe('Release-Management: Versionsanzeige', () => {
  it('zeigt die Version aus package.json in jeder Sprache', () => {
    expect(APP_VERSION).toMatch(/^\d+\.\d+\.\d+/);
    expect(versionsText('de')).toBe(`Version ${APP_VERSION}`);
    expect(versionsText('es')).toBe(`Versión ${APP_VERSION}`);
  });
});
