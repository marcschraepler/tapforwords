# Tap for Words

[tapforwords.app](https://tapforwords.app)

A simple, free communication aid without ads for adults with aphasia. Tapping a picture shows a sentence in large type and speaks it aloud. You can also write a message, draw with a finger and make your own tiles with phrases, photos and voice recordings, and choose and arrange topics. No sign-up; your personal content is stored on your device. Available in 13 languages (German, English, French, Spanish, Italian, Dutch, Polish, Portuguese, Swedish, Turkish, Ukrainian, Russian, Simplified Chinese).

<p align="center">
  <img src="docs/screenshots/start.png" alt="Home: aphasia card and Topics at the top, picture tiles, below them the answers Yes, No and Don't know, Write, Settings and Draw" width="200">
  <img src="docs/screenshots/write.png" alt="Write: a large field for a message to show and have read aloud, with Find a word below" width="200">
  <img src="docs/screenshots/draw.png" alt="Draw: a cup drawn with a finger, with Choose photo, Start over and Undo" width="200">
  <img src="docs/screenshots/find-a-word.png" alt="Find a word: describe a missing word and look it up" width="200">
</p>

## Media and outreach

[Media and outreach kit](media-kit/README.md): product information, campaign copy, brand asset references and production briefs.

## Releases

For families, professionals and associations: [information to pass on](docs/partners/en.md) (also [in German](docs/partners/de.md) and [in French](docs/partners/fr.md)). For researchers: [research and design decisions](docs/research-evidence.md), [technical overview](docs/architecture.md), [comparison with other aids](docs/aac-benchmark-2026-12-25.md), [language review](docs/language-review.md). To cite the software, use [CITATION.cff](CITATION.cff). Tap for Words has not been evaluated in clinical studies.

Versions are published as [GitHub Releases](../../releases) and follow [Semantic Versioning](https://semver.org/). What changed for users is in [CHANGELOG.md](CHANGELOG.md). How releases are cut: [docs/release-management.md](docs/release-management.md).

## Development

Requires Node.js 24 (see `.nvmrc`).

```sh
npm ci
npm run dev        # local development server
npm run check      # type and Astro checks
npm run lint
npm run build      # website, then the boards as PDF (needs Chromium, see below)
npm run test
```

`npm run build` prints the ready-made boards as PDF files with Chromium; install it once with `npx playwright install chromium`. `npm run build:web` builds the website without them. How the boards work and how to add one: [docs/boards.md](docs/boards.md). Topics that people set up for themselves: [docs/topics.md](docs/topics.md).

Browser tests for the essential journeys (offline, updates, photos, backup, landscape, keyboard, boards) run against the built site. Build, then run:

```sh
npm run test:e2e
```

`npm run verify` runs all gates in a row, including the browser tests for the web app and for the web part of the native apps, and stops at the first failure. `npm run release` runs everything except the browser tests; pushes to `main` and pull requests run the same gates, with the browser tests spread over eight machines (`.github/workflows/ci.yml`). Design decisions follow the Apple Human Interface Guidelines with the needs of people with aphasia first; see [AGENTS.md](AGENTS.md) and [docs/ios-hig-audit-and-design-system.md](docs/ios-hig-audit-and-design-system.md).

## Deployment

A push to `main` does not publish the site. Production on Cloudflare Pages is updated by uploading the build by hand. Fetch the voice models first; `npm run deploy` builds itself:

```sh
npm run voices:fetch
npm run deploy
```

`npm run deploy` first runs `deploy:check` and uploads only if that passes: it stops if the voice models or one of the 91 printed PDF files (78 boards, 13 aphasia cards) are missing, if a printed board does not belong to this build, something is not committed, the current commit is not the tagged release or its GitHub Release does not exist yet. Do not call `wrangler pages deploy` directly for production. To look without uploading: `npm run deploy:check`.

### Preview on the phone

`npm run preview:upload` builds the current state, committed or not, and uploads it to <https://vorschau.tapforwords.pages.dev>. It needs no version, release or CI run, and it cannot overwrite production: the branch name is fixed in the script. The preview has its own storage, so tiles and photos from the live app do not appear there; the contact form does not send, and the statistics do not count it. It is built into `dist-preview` and has a database of its own with two invented partners (`?partner=demo-bruecke`, `?partner=demo-paroles`; [docs/partners/profiles.md](docs/partners/profiles.md)). Anyone who knows the address can open it.

“Read” (photograph a text and have it read aloud) is part of the web build and not of the apps for the stores; the build fetches its recognition models once. See [docs/reading.md](docs/reading.md).

Recordings are made only for new or changed sentences, with `npm run voices:audio`; models, versions and licences are in [docs/speech-audio.md](docs/speech-audio.md).

Every build renews the offline caches, so there is no version to raise by hand. Installed apps pick up the new version through the service worker after they are closed and opened once or twice, or at once with “Update now” under “About the app”. Every upload with uncommitted changes has its own build id, so the preview offers an update although its version number stays the same. How updates work: section 36 of [docs/ios-hig-audit-and-design-system.md](docs/ios-hig-audit-and-design-system.md).

## Security

Please report vulnerabilities privately. See [SECURITY.md](SECURITY.md).

## Native apps

iOS and Android builds of the same code base (not yet in the stores): see [docs/native-apps.md](docs/native-apps.md).

## License

No license has been chosen yet; until a license file is added, all rights are reserved. Third-party components and image sources are credited in the app under *Licenses*.

## Contact

[tapforwords.app/contact](https://tapforwords.app/contact/)
