# Release management

Tap for Words is published like a store app: a version is a deliberately assembled package that users can understand. Single commits are not releases.

## Product principles for releases

They decide what goes into a release. They do not limit what may be researched, prototyped or tried in the preview (`AGENTS.md`, “Mandate”).

- Simplicity is a product feature in its own right.
- Reliability comes before range of functions.
- Existing ways to communicate must keep working well when new ones are added.
- A new feature needs a plausible additional benefit in everyday life; that it is technically possible is not enough for a release.
- New evidence, technology or user needs are good reasons to reconsider an earlier decision.
- A stable version may stay unchanged for a long time.
- The pace of development and the pace of releases are independent. A release freeze is temporary and stops no development.
- Commits document technical work, releases bundle tested states of the product, and the public changelog describes what matters to users.
- Experiments stay behind a flag and out of productive releases until Marc approves their integration. Web-only is a status, not a permanent classification; what proves itself can move to the store apps.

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

**In one go:** `npm run release:publish -- minor` (or `patch`, `major`, `1.2.3`; with `--dry-run` it only shows the notes). It waits until CI is green for the approved state, cuts the version, builds while CI checks the release commit, publishes tag and GitHub Release, uploads to production and checks that the live site shows the new version in every language. It stops at the first problem; until the upload nothing is live. If it stopped after cutting, `npm run release:publish` without a version goes on from there. Pre-releases are cut by hand.

**Step by step:**

1. `main` is current, clean and green; `[Unreleased]` is filled and proofread.
2. Once per machine: `npx playwright install chromium`. Dry run: `npm run release -- minor --dry-run`
3. Release: `npm run release -- minor` (or `patch`, `major`, `1.1.0-rc.1`)
   - raises the version in `package.json` and `package-lock.json`,
   - writes version and date into `CITATION.cff`,
   - moves `[Unreleased]` into the new version section with date and comparison links,
   - runs every gate except the browser tests on that state: check, lint, build, the web part of the native apps and unit tests (`--full` adds the browser tests, `--skip-checks` skips everything); if a gate fails, version and changelog are reset,
   - commits “Release vX.Y.Z” and sets the tag `vX.Y.Z`.
4. `git push origin main` and wait for green CI. If it is red, the tag is still only local: fix, commit, move it with `git tag -f -a vX.Y.Z` and push `main` again, no version is lost.
5. `git push origin vX.Y.Z`. The workflow `.github/workflows/release.yml` checks the tag against `package.json`, makes sure that CI passed for exactly this commit (it waits if CI is still running) and creates the GitHub Release with the notes from the changelog.
6. `npm run deploy` builds, checks and uploads. It refuses without a GitHub Release for this version.

Pre-releases do not change the changelog; their notes come from `[Unreleased]`.

## First release

`package.json` is already at `1.0.0`, `[Unreleased]` holds the notes of the initial release. Once: `npm run release -- 1.0.0`. Clarify first: license (see below).

## Checks before the release

`.github/workflows/ci.yml` runs the gates of `npm run verify` for every pull request and every push to `main`; the browser tests are spread over eight machines (`--shard`), dealt out in turn so that the slow tests, which stand next to each other, do not end up on one machine (`scripts/lib/test-groups.mjs`; new tests join by themselves), everything else runs in the job “gates”. The browser tests are left out when a push changes nothing they could see since a commit that is green: only `docs/`, `CHANGELOG.md`, or the version number and date in `package.json`, `package-lock.json` and `CITATION.cff` (`scripts/lib/ci-scope.mjs`; Marc, 02.01.2027). If that commit is red, cancelled or still running, they run. Every change to the app is fully checked once, there: neither the release script nor `release.yml` repeats the browser tests (Marc, 25.12.2026; before, the same commit ran through them three times). While working, run the browser tests of the area you changed, for example `npm run test:e2e -- boards`. Recommended: bind the merge into `main` to these checks (“gates” and the eight “browser” jobs) in the repository settings.

### Tests that fail only sometimes

A test that fails under load blocks a release as much as a real fault. Look for them with more workers than usual, for example `E2E_WORKERS=10 npm run test:e2e -- --repeat-each=3`, and with a slowed processor, which finds more: `CI=1 E2E_SLOW=4 E2E_WORKERS=8 npm run test:e2e` (`CI=1` allows the longer time per test). Repair the cause; do not add retries, they hide real faults. Usual causes: a value read once instead of with `expect.poll`, a listener set up after the action, storage seeded while the page is still loading.

### Recording tests that hang on one computer

The recording tests use the simulated microphone of Chromium. `node scripts/microphone-probe.mjs` asks for it on a blank page, without any code of the app. If “audio” gets no answer there, these tests cannot pass on that computer: this is neither a fault of the app nor of the tests, and only CI can judge them. Do not skip or loosen them.

Seen and solved on 23.12.2026 on the Mac Studio (macOS 27.3, Playwright 1.65.2, Chromium 159). The camera worked, the microphone never answered: headless, with a window, with installed Chrome and from two different terminals. 24 tests failed there (23 web, 1 native) while the same commit passed in CI on Linux. Chromium had granted the request and waited for the audio system of macOS, which listed the microphone permission of the starting program as undecided. After Marc had seen to the microphone access on that computer (which setting was not recorded), the probe and all 24 tests passed without any change to the app or the tests. The permission is therefore the likely cause; look first at System Settings > Privacy & Security > Microphone, for the program that starts the tests.

## Open

- **License:** Without a license file, “all rights reserved” applies. The choice is open (GPL-3.0 was considered; dependencies such as espeak-ng have to be checked). Decide before the first public release.
- **Uploads between releases:** on 23.12.2026 the site ran for some hours on `1d4250e`, three commits after `v1.7.1`, while showing “Version 1.7.1”. Since `v1.7.2` the live site and the tag match again, and `npm run deploy` refuses any commit that is not a release. The commit behind the live site is in the page source of “Über Tap for Words” (`data-build`). Right after an upload some pages may still come in the old version for about a minute.
