# Tap for Words

[tapforwords.app](https://tapforwords.app)

**English:** A free, ad-free speech aid for people with aphasia. Tapping shows a sentence in large type and speaks it aloud. No sign-up; your own phrases, photos and settings stay on your device. Available in nine languages (German, English, French, Spanish, Italian, Dutch, Polish, Portuguese, Swedish).

**Deutsch:** Eine kostenlose, werbefreie Sprechhilfe für Menschen mit Aphasie. Tippen zeigt einen Satz groß und spricht ihn vor. Ohne Anmeldung; eigene Sätze, Fotos und Einstellungen bleiben auf dem Gerät. In neun Sprachen.

<p align="center">
  <img src="docs/screenshots/start.png" alt="Home: picture tiles and the answers Yes, No and Don't know" width="240">
  <img src="docs/screenshots/worte.png" alt="Words: the tools Write and Find a word above the list of words and phrases" width="240">
  <img src="docs/screenshots/wort-finden.png" alt="Find a word: describe a missing word and look it up" width="240">
</p>

## Releases

Versions are published as [GitHub Releases](../../releases) and follow [Semantic Versioning](https://semver.org/). What changed for users is in [CHANGELOG.md](CHANGELOG.md), in German and English. How releases are cut: [docs/release-management.md](docs/release-management.md).

## Development

Requires Node.js 24 (see `.nvmrc`).

```sh
npm ci
npm run dev        # local development server
npm run check      # type and Astro checks
npm run lint
npm run build
npm run test
```

Pull requests run these four checks automatically (`.github/workflows/ci.yml`). Design decisions follow the Apple Human Interface Guidelines with the needs of people with aphasia first; see [AGENTS.md](AGENTS.md) and [docs/ios-hig-audit-and-design-system.md](docs/ios-hig-audit-and-design-system.md).

## Deployment

A push to `main` does not publish the site. Production on Cloudflare Pages is updated by uploading the build by hand, after `npm run build` has succeeded:

```sh
npx wrangler pages deploy dist --project-name tapforwords --branch main
```

Installed apps pick up the new version through the service worker after they are closed and opened once or twice.

## Security

Please report vulnerabilities privately. See [SECURITY.md](SECURITY.md).

## License

No license has been chosen yet; until a license file is added, all rights are reserved. Third-party components and image sources are credited in the app under *Licenses*.

## Contact

[tapforwords.app/contact](https://tapforwords.app/contact/)
