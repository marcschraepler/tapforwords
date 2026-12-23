# Release management

Tap for Words is published like a store app: a version is a deliberately assembled package that users can understand. Single commits are not releases.

## Product principles (Marc, 23.12.2026)

- Simplicity is a product feature in its own right.
- Reliability comes before range of functions.
- Existing ways to communicate come before new ones.
- That something is technically possible does not justify building it in.
- A new feature needs a plausible additional benefit in everyday life.
- A stable version may stay unchanged for a long time.
- The pace of development and the pace of releases are independent.
- Commits document technical work, releases bundle tested states of the product, and the public changelog describes what matters to users.
- Experiments and research prototypes stay out of productive releases until their integration is approved.

## Levels

| Level | Who | Visible |
|---|---|---|
| Commit | Agent or Marc | internal |
| Entry under `[Unreleased]` in `CHANGELOG.md` | Agent, per user-visible change | internal until the release |
| Release (`v1.2.0`) | Marc only | public (GitHub Release) |

Rule of thumb: if there is no sentence that a user or a relative understands and cares about, it is not a release. Purely technical work (refactoring, tests, dependencies) goes along without its own entry.

## Versioning scheme (SemVer)

- **MAJOR (`2.0.0`):** a rebuild that could affect locally stored user data (phrases, photos, aphasia card, backups), or a new direction.
- **MINOR (`1.1.0`):** new feature or new language.
- **PATCH (`1.0.1`):** bug fix, text correction, translation.
- **Pre-release (`1.1.0-rc.1`):** release candidate; appears as a GitHub pre-release.

There is no fixed cadence; see the product principles above.

## Writing the changelog

`CHANGELOG.md` follows *Keep a Changelog* and is written in English. Entries are short bullet points in plain user language, with a bold prefix:

- **New**, **Improved**, **Fixed**, **Data** (migration or backup affected)

No file names, no test counts, no developer terms. Development details belong in the commit.

## Cutting a release (Marc only)

1. `main` is current, clean and green; `[Unreleased]` is filled and proofread.
2. Once per machine: `npx playwright install chromium`. Dry run: `npm run release -- minor --dry-run`
3. Release: `npm run release -- minor` (or `patch`, `major`, `1.1.0-rc.1`)
   - raises the version in `package.json` and `package-lock.json`,
   - moves `[Unreleased]` into the new version section with date and comparison links,
   - runs `npm run verify` on that state: check, lint, build, the web part of the native apps, unit tests and all browser tests including offline and updates (`--skip-checks` skips this); if a gate fails, version and changelog are reset,
   - commits “Release vX.Y.Z” and sets the tag `vX.Y.Z`.
4. Publish: `git push origin main vX.Y.Z`
5. The workflow `.github/workflows/release.yml` checks the tag against `package.json`, runs the quality gates and creates the GitHub Release with the notes from the changelog.

Pre-releases do not change the changelog; their notes come from `[Unreleased]`.

## First release

`package.json` is already at `1.0.0`, `[Unreleased]` holds the notes of the initial release. Once: `npm run release -- 1.0.0`. Clarify first: license (see below).

## Checks before the release

`.github/workflows/ci.yml` runs `npm run verify` (the same gates as the release script) for every pull request and every push to `main`. A release should only be cut from a `main` with green CI. Recommended: bind the merge into `main` to this check (“gates”) in the repository settings.

## Open

- **License:** Without a license file, “all rights reserved” applies. The choice is open (GPL-3.0 was considered; dependencies such as espeak-ng have to be checked). Decide before the first public release.
- **Production only from tags:** Cloudflare Pages currently deploys independently of releases. Coupling the two (production only at a release tag, `main` as preview only) is planned as a second step.
