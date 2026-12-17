# Native apps (iOS and Android)

Status: 17.12.2026, version 1.1.1. Debug builds only; nothing is signed, uploaded or registered.

## Architecture

Capacitor 8 wraps the static Astro build. The PWA stays the single code base and deploys as before.

| Part | Where |
| --- | --- |
| Web build for the apps | `scripts/native.mjs` → `dist-native/` |
| Bridge, loaded first on every page, inactive in browsers | `native/web/bruecke.ts` |
| Android speech (the WebView has no `speechSynthesis`) | `native/web/sprache.ts` |
| iOS project (SPM, iOS 15+, iPhone and iPad) | `ios/App/` |
| Android project (minSdk 24, targetSdk 36) | `android/` |

Differences from the PWA:

- Assets are bundled. No remote loading, service worker, manifest, install hints or analytics.
- Downloadable Piper voices are left out: they would add about 435 MB and ship eSpeak NG (GPL-3.0). Bundled recordings and device voices remain. The licences page still lists the downloadable voices and eSpeak NG.
- Website pages (about, background, contact, privacy, legal notice, feedback) open in the browser.
- Printing uses the system print dialog. Files go to the share sheet on iOS and to the system save dialog on Android.
- The one change in the PWA source (`sprechhilfe-sicherung.ts`) lets the app use the share path for backup and lock screen image.

Capacitor 8 rather than 9: `.npmrc` sets `min-release-age=7`, and the speech plugin for 9 was younger than that on 17.12.2026.

## Application identifier

`app.tapforwords`, the reverse of the domain `tapforwords.app`, confirmed by Marc on 17.12.2026 and not yet registered with either store. It cannot be changed after the first store upload. Set in `capacitor.config.json`, the Xcode project, `android/app/build.gradle` and the Java package.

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

`package.json` stays the only source of the version; `npm run release` is unchanged. Android reads it at build time, `native:sync` writes it into the Xcode project (commit that change with the release). The build number is derived from the version (1.1.1 → 10101); for a second upload of the same version set `TFW_BUILD_NUMBER` to a higher number on every build from then on, staying above all earlier uploads.

Store builds are not set up yet: no Apple team, no provisioning, no Android upload key. Keys and profiles must not be committed (`.gitignore` covers the usual extensions).

## Verification (17.12.2026)

### Verified

| Check | iOS Simulator (iPhone 17) | Android emulator (Android 17) |
| --- | --- | --- |
| Starts in the communication tool | yes | yes |
| Navigation, safe areas | yes | yes, including system Back |
| Speech call without error | yes | yes (TTS plugin) |
| Text entry | yes | yes |
| Data and language survive a restart | yes | tile yes |
| Backup export and restore | yes | yes |
| Print preview | yes | yes |
| Lock screen image export | not run | share sheet seen, save dialog not re-run |
| External link opens in the browser | not run | yes |

Both debug builds compile; Java path tests pass.

### Not yet verified

- Restoring a backup created by the PWA (same format and code, not tried across devices)
- Restoring a backup with photos, camera and photo picker
- All nine languages inside the apps
- iPad and tablet layouts, large system text, VoiceOver and TalkBack
- Offline behaviour in flight mode (all assets are in the package)
- Update over an installed version keeping data
- "Find a word" hand-over to ChatGPT

### Requires a physical device

- Audible speech, silent switch, device voices per language, missing-voice case
- Real printer, camera, Guided Access and screen pinning
- Low-storage behaviour: the system may clear WebView storage. There is no native copy of the data; the backup file is the safeguard.

### Blocked by account activation

- Signing, TestFlight, Play internal testing
- Universal Links / App Links. Until then the return link from ChatGPT opens the web app, whose data is separate from the native app. This needs `apple-app-site-association` and `assetlinks.json` on the website (Team ID, signing fingerprint) and handling in the app.

## Store readiness

Based on the official pages as fetched on 17.12.2026. This is not a legal or regulatory assessment; no claim is made about whether Tap for Words is or is not a medical device.

### Apple

| Requirement | State |
| --- | --- |
| [Guideline 4.2](https://developer.apple.com/app-store/review/guidelines/) minimum functionality (more than a repackaged website) | Arguments: bundled and offline, communication tool instead of website, speech, photos, card, print. Outcome is the reviewer's judgement. |
| 5.1.1(ix): healthcare apps from a legal entity, not an individual | Open with Apple Support. Enrolment type and seller name matter. |
| 5.1.1(i): privacy policy in App Store Connect and inside the app | Link exists. The policy describes the website and needs a section for the apps. |
| 1.4.1: remind users to check with a doctor (medical apps) | Whether it applies is undecided; no such notice was added. |
| [Upload minimum](https://developer.apple.com/news/upcoming-requirements/): iOS 26 SDK | Met with current Xcode. |
| [Privacy manifest](https://developer.apple.com/support/third-party-SDK-requirements/) | Present for the app (no tracking, no collected data, file timestamp reason) and for Capacitor. Re-check with the Xcode privacy report on the archive. |
| [App privacy](https://developer.apple.com/app-store/app-privacy-details/) | On-device data is not "collected". The app sends nothing; "Data Not Collected" appears accurate. |
| EU Digital Services Act trader status | Required for EU distribution; declare in App Store Connect. |
| Permissions | Camera and photo library add, English text only. Localised `InfoPlist.strings` are missing. |

### Google Play

| Requirement | State |
| --- | --- |
| [Health apps declaration](https://support.google.com/googleplay/android-developer/answer/14738291) | Mandatory for every app. Category needs a decision. |
| [Health content policy](https://support.google.com/googleplay/android-developer/answer/12261419) | If declared as health app: privacy policy, and for non-devices a disclaimer that it is not a medical device. Needs a decision. |
| [Data safety](https://support.google.com/googleplay/android-developer/answer/10787469) | Mandatory; on-device processing is not disclosed. Privacy policy link required. |
| [Target API](https://support.google.com/googleplay/android-developer/answer/11926878) 36 | Met. |
| [16 KB page size](https://developer.android.com/guide/practices/page-sizes) | No native libraries in the debug APK. |
| Permissions | Internet (Capacitor default), vibrate. |
| Android auto backup | `allowBackup` is on, so app data including photos and the aphasia card may go to the user's Google backup. Decide, and describe it in the privacy policy. |

### Licences

- Capacitor and its plugins: MIT. Inter: OFL-1.1. Phosphor icons: MIT. A complete third-party notice inside the apps is still missing.
- Bundled recordings come from voice data under CC0, CC BY, CC BY-SA 4.0 (French male voice) and Apache 2.0; attribution is on the in-app licences page. Whether share-alike applies to generated recordings is not clarified.
- The project itself has no licence yet (see `release-management.md`).
- `npm audit` reports one high finding in `tar`, used by the Capacitor CLI at development time only.

### Accessibility

The apps use the same interface as the PWA. Nothing was audited natively; do not fill in store accessibility labels before testing with VoiceOver, TalkBack and large text.
