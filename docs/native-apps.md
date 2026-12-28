# Native apps (iOS and Android)

Status: 17.12.2026, version 1.1.1. Debug builds only; nothing is signed, uploaded or registered.

## Architecture

Capacitor 8 wraps the static Astro build. The PWA stays the single code base and deploys as before.

| Part | Where |
| --- | --- |
| Web build for the apps | `scripts/native.mjs` → `dist-native/` |
| Bridge, loaded first on every page, inactive in browsers | `native/web/bridge.ts` |
| Android speech (the WebView has no `speechSynthesis`) | `native/web/speech.ts` with the own plugin `SpeechPlugin.java` |
| Light and dark for keyboard, dialogs and status bar | `followAppearance` in `native/web/bridge.ts` with the own plugin `Darstellung` on iOS and Android |
| Recovery copy of personal data | `native/web/copy.ts` |
| Return link from ChatGPT | `native/web/return-link.ts` |
| System text size (iOS) | `native/web/font-size.ts` |
| Build check, fails the build on missing or forbidden content | `scripts/lib/native-validation.mjs` |
| iOS project (SPM, iOS 16.4+, iPhone and iPad) | `ios/App/` |
| Android project (minSdk 24, targetSdk 36, WebView 111+) | `android/` |

Differences from the PWA:

- Assets are bundled. No remote loading, service worker, manifest, install hints or analytics.
- Downloadable Piper voices are left out: they would add about 435 MB and ship eSpeak NG (GPL-3.0). Bundled recordings and device voices remain.
- Built with `PUBLIC_TFW_NATIVE=1` (`src/lib/native.ts`): no app update, no internal word search, app wording for storage errors, software licences on the licences page (rerun `node scripts/native-licences.mjs` after changing dependencies), and a Content Security Policy that blocks outside requests.
- Zoom is enabled. Both follow the system text size up to 200 % by scaling the root font size (`font-size.ts`; on Android the WebView's own text zoom is off). From 150 % the tab labels stay at 17 px, the page buttons of the board stop being sticky and narrow screens show one tile per row.
- Website pages (about, background, contact, privacy, legal notice, feedback) open in the browser.
- Printing uses the system print dialog. Files go to the share sheet on iOS and to the system save dialog on Android; only “Share card” opens the Android share sheet (`title` in `navigator.share` tells the bridge).
- In the app, backup and lock screen image use the share path; a failure is shown and never reported as success.

Capacitor 8 rather than 9: 9 needs iOS 16 and Android 8 and solves nothing here.

## Personal data

The WebView storage is the source of truth. A recovery copy lives in `Library/tfw-daten` (Android `files/tfw-daten`): two state files written in turn plus one file per photo and per own recording. It is read only when the web storage is missing; nothing is merged. Deleting data removes it from both state files. iOS includes the folder in the device backup. Android includes only this folder, in the cloud only with client-side encryption, and in device-to-device transfer; Android 7 to 8.1 back up nothing.

A photo chosen in “Draw” is a draft and not part of the recovery copy. If the web storage is lost, the strokes come back from the copy without the photo; the app then says that the photo cannot be opened and returns to what was drawn before it.

## Speech

iOS uses the WebView's `speechSynthesis`. Android uses the plugin `SpeechOutput`, which reports "started" only when the speech service does. Errors and silence (8 s without a start) lead to the bundled recording, otherwise to the message.

## Return links

Native builds put `https://tapforwords.app/app/…/write/#wort=…` into the prompt; `public/_redirects` sends it to the website if the app is absent. **Do not hand out a build before this redirect is deployed.** To activate app links later:

1. Redirect deployed 17.12.2026; check `curl -sI https://tapforwords.app/app/de/write/` returns 302.
2. Fill in `native/templates/` (Team ID, three SHA-256 values from Play signing), copy to `public/.well-known/`, serve as `application/json`, deploy.
3. Set `CODE_SIGN_ENTITLEMENTS = App/App.entitlements`, enable Associated Domains, build signed.

## Application identifier

| Platform | Identifier | Set in |
| --- | --- | --- |
| iOS bundle ID | `app.tapforwords` | `capacitor.config.json`, the Xcode project |
| Android application ID | `app.tapforwords.android` | `android/app/build.gradle`, `strings.xml`, `native/templates/assetlinks.json` |

Changed for Android on 28.12.2026: Google Play had `app.tapforwords` already taken. Neither identifier can be changed after the first upload to its store.

The Android `namespace` and the Java package stay `app.tapforwords`; they are independent of the application ID. `cap sync` leaves all of this alone. `cap add android` would take `appId` from `capacitor.config.json`, so after recreating the Android project set the application ID again (a unit test checks it).

Never change the WebView origin (scheme or hostname) after release: all user data is bound to it.

## Requirements

- Node 24 or newer (the shell default may be older: `fnm use 24`)
- Xcode 26 or newer
- Android SDK (`~/Library/Android/sdk` or `ANDROID_HOME`) and JDK 21 (`brew install openjdk@21`). Gradle fails on JDK 25, including the one bundled with Android Studio; in Android Studio set *Gradle JDK* to 21.

## Commands

| Command | Does |
| --- | --- |
| `npm run native:web` | Web build into `dist-native/` |
| `npm run native:sync` | Web build, version into Xcode, copy into both projects |
| `npm run native:ios` | Open the project in Xcode (run `native:sync` first) |
| `npm run native:android` | Open the project in Android Studio (run `native:sync` first) |
| `npm run native:build:ios` | Sync and build for the iOS Simulator |
| `npm run native:build:android` | Sync, run Java unit tests, build `android/app/build/outputs/apk/debug/app-debug.apk` |
| `npm run native:icons` | Regenerate app icons and splash screens from `assets/store/` |

## Releases

`package.json` stays the only source of the version; `npm run release` is unchanged. Android reads it at build time, `native:sync` writes it into the Xcode project (commit that change with the release). Build number: `major * 1000000 + minor * 10000 + patch * 100 + TFW_BUILD` (1.1.1 → 1010100). For another upload of the same version set `TFW_BUILD` (1 to 99).

| Command | Needs |
| --- | --- |
| `npm run native:release:android` | `TFW_KEYSTORE`, `TFW_KEYSTORE_PASSWORD`, `TFW_KEY_ALIAS`, `TFW_KEY_PASSWORD` |
| `npm run native:release:ios` | `TFW_APPLE_TEAM`, Xcode signed in |

Both require a clean working tree and the live redirect, and neither uploads. No team, profile or upload key exists yet. Keys must not be committed.

## Tests

`npm run test:e2e:native` runs the built app in a browser with a fake native side; it needs `npm run build` and `npm run native:web` first. CI runs `native:web`, which includes the build check.

## Verification (17.12.2026)

| Check | Result |
| --- | --- |
| iOS Simulator (iPhone, iOS 27): start in German, tile, written text, text size "accessibility extra large" | passed |
| iPad simulator: start board, portrait | passed |
| Android emulator (Android 17): start, write and save as tile, recovery after deleting web storage | passed |
| Android emulator: return link, no repeat when reopened from the app list | passed |
| Android emulator: backup with local transport, uninstall, reinstall | passed (files and tiles back) |
| Android emulator at 2560 × 1600: start board | passed |

Not checked: anything on a physical device (audible speech, silent switch, camera, printer, real iCloud or Google backup), settings and card screens and landscape on simulators, VoiceOver and TalkBack, iOS below 27, Android below 17, pinch zoom by hand, signed builds. See `device-test-checklist.md`.

## Status of the changes after 1.5.0 (22.12.2026)

The web part of the native build contains all changes and passes the build check and the native browser tests. No simulator, emulator or device run was made with them: Xcode and the Android SDK are not installed on the machine used. The Xcode project still carries 1.4.0; `native:sync` writes the current version with the next release.

## Store readiness

See `store-readiness.md`.
