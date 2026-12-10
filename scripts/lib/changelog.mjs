/**
 * Reine Hilfsfunktionen für Versionen und CHANGELOG.md (Format: Keep a Changelog, zweisprachig).
 * Genutzt von scripts/release.mjs und scripts/release-notes.mjs; getestet in src/lib/__tests__/release.test.ts.
 */

const SEMVER = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/;

/** @param {string} v */
export const istVersion = (v) => SEMVER.test(v);

/** @param {string} v */
export const istVorabversion = (v) => SEMVER.exec(v)?.[4] !== undefined;

/**
 * @param {string} aktuell aktuelle Version, z. B. "1.2.3"
 * @param {string} art "patch" | "minor" | "major" oder eine explizite Version
 */
export function naechsteVersion(aktuell, art) {
  const m = SEMVER.exec(aktuell);
  if (!m) throw new Error(`Ungültige aktuelle Version: ${aktuell}`);
  const [major, minor, patch] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (art === 'major') return `${major + 1}.0.0`;
  if (art === 'minor') return `${major}.${minor + 1}.0`;
  if (art === 'patch') return `${major}.${minor}.${patch + 1}`;
  if (istVersion(art)) return art;
  throw new Error(`Unbekannte Release-Art: ${art} (erlaubt: patch, minor, major oder x.y.z[-rc.1])`);
}

const ueberschrift = (titel) => new RegExp(`^## \\[${titel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\](?: - .*)?$`, 'm');

/**
 * Text eines Abschnitts ohne Überschrift, oder null, wenn es ihn nicht gibt.
 * @param {string} md
 * @param {string} titel "Unreleased" oder eine Version
 */
export function abschnitt(md, titel) {
  const start = ueberschrift(titel).exec(md);
  if (!start) return null;
  const rest = md.slice(start.index + start[0].length);
  const ende = /^(?:## \[|\[[^\]]+\]: )/m.exec(rest);
  return (ende ? rest.slice(0, ende.index) : rest).trim();
}

/** Ob ein Abschnitt mindestens einen Listeneintrag enthält. @param {string | null} text */
export const hatEintraege = (text) => !!text && /^\s*[-*] \S/m.test(text);

/**
 * Release-Notizen für eine Version. Vorabversionen ohne eigenen Abschnitt nutzen [Unreleased].
 * @param {string} md
 * @param {string} version
 */
export function releaseNotizen(md, version) {
  const eigener = abschnitt(md, version);
  if (eigener !== null) return eigener;
  return istVorabversion(version) ? abschnitt(md, 'Unreleased') : null;
}

/**
 * Verschiebt [Unreleased] in einen neuen Versionsabschnitt und pflegt die Vergleichslinks.
 * @param {string} md
 * @param {{ version: string; datum: string; vorherige: string | null; repoUrl: string }} o
 */
export function schneideRelease(md, { version, datum, vorherige, repoUrl }) {
  if (!ueberschrift('Unreleased').test(md)) throw new Error('CHANGELOG.md hat keinen Abschnitt "## [Unreleased]".');
  if (ueberschrift(version).test(md)) throw new Error(`CHANGELOG.md enthält Version ${version} bereits.`);
  let neu = md.replace(ueberschrift('Unreleased'), `## [Unreleased]\n\n## [${version}] - ${datum}`);
  const vergleich = vorherige ? `${repoUrl}/compare/v${vorherige}...v${version}` : `${repoUrl}/releases/tag/v${version}`;
  const unreleasedLink = `[Unreleased]: ${repoUrl}/compare/v${version}...HEAD`;
  if (/^\[Unreleased\]: .*$/m.test(neu)) {
    neu = neu.replace(/^\[Unreleased\]: .*$/m, `${unreleasedLink}\n[${version}]: ${vergleich}`);
  } else {
    neu = `${neu.trimEnd()}\n\n${unreleasedLink}\n[${version}]: ${vergleich}\n`;
  }
  return neu;
}

/** Letzte nicht-vorläufige Version aus den Links am Ende, oder null. @param {string} md */
export function letzteVeroeffentlichung(md) {
  for (const m of md.matchAll(/^## \[(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)\]/gm)) if (!istVorabversion(m[1])) return m[1];
  return null;
}
