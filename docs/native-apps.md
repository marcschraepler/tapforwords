# Native apps (iOS and Android)

Status: 29.12.2026, version 1.23.3. Android: signed bundle uploaded to Google Play as a draft for the internal test, not activated. That bundle was built from `bffe024` with uncommitted files, before the check below existed, and lacks everything since: do not activate it, replace it with a build of the next release. iOS: simulator builds only, no Apple account yet.

## Architecture

Capacitor 8 wraps the static Astro build. The PWA stays the single code base and deploys as before.

| Part | Where |
| --- | --- |
| Web build for the apps | `scripts/native.mjs` → `dist-native/` |
| Bridge, loaded first on every page, inactive in browsers | `native/web/bridge.ts` |
| Dictation on the device | `native/web/bridge.ts` with the own plugins `DictationPlugin.swift` and `DictationPlugin.java` |
| Android speech (the WebView has no `speechSynthesis`) | `native/web/speech.ts` with the own plugin `SpeechPlugin.java` |
| Light and dark for keyboard, dialogs and status bar | `followAppearance` in `native/web/bridge.ts` with the own plugin `Darstellung` on iOS and Android |
| Recovery copy of personal data | `native/web/copy.ts` |
| Return link from ChatGPT | `native/web/return-link.ts` |
| System text size, and “Larger text” from the settings on top of it | `native/web/font-size.ts` |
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

`app.tapforwords`, the reverse of the domain `tapforwords.app`, is both the iOS bundle ID and the Android application ID, confirmed by Marc on 29.12.2026. It cannot be changed after the first store upload. Set in `capacitor.config.json`, the Xcode project, `android/app/build.gradle`, `strings.xml`, `native/templates/` and the Java package; a unit test keeps them equal.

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

Both require a clean working tree and the live redirect, and neither uploads. No Apple team or profile exists yet. The Android upload key and how to build with it: `android-signing.md`. Keys must not be committed.

The Android command then checks the finished bundle (`scripts/lib/android-bundle.mjs`) and stops if anything differs from what is expected: application ID, version, version code, commit of the web part, upload certificate, list of permissions, not debuggable, no native libraries, at most 10 MB of program code. A new permission has to be added to the list there on purpose, because the store page and the privacy policy depend on it.

A bundle that passes is copied to `~/.tapforwords/releases/android-<version>-<code>/` together with `release.json` (commit, time, SHA-256, certificate). **Upload the file from this folder.** The folder is never overwritten: Google Play accepts each version code once. If it exists, raise `TFW_BUILD`; if that bundle was never uploaded, the folder can be deleted instead. `TFW_ARCHIVE` sets another place.

R8 is off (`minifyEnabled false`), so stack traces are readable and Google's note about a missing deobfuscation file can be ignored.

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

## Verification (29.12.2026, version 1.23.3)

Release variant, signed with the debug key, on an Android 17 emulator in flight mode: fresh start, tile with sound, 200 % text on the board, dark mode, typing in “Write”. No crash. A second build from the same commit had the same content as the uploaded bundle apart from build ID and signature.

Not checked: 1.23.3 on a physical device, the version delivered by Google Play (changed by its automatic protection), an update with saved data, real Google or iCloud backup, printing, TalkBack and VoiceOver, tablets and foldables, Android below 17, iOS below 27. Earlier runs on a real phone: `device-test-checklist.md`, “Findings”.

## Verification (31.12.2026, version 1.24.1)

Android bundle 1.24.1 (1240100) builds without signing, with Java unit tests. Debug build on a fresh Android 17 emulator: “Write” with the keyboard open shows “Find a word”, and a tap opens it; the lowest field of the card editor stays visible above the keyboard; the finished card shows the contact number with spaces. “Speak more slowly” measured on a recording: 2.2 s instead of 1.5 s (male), 2.8 s instead of 2.0 s (female).

With 1.24.0 on 30.12.2026: the iOS archive builds without signing; on the iPhone simulator the card editor and the card were used. On the Android emulator the app was installed over an older version, and name, contact person and phone number were still there.

Not checked: 1.24.1 on iOS, both on physical devices. The signed bundles are still to be made.

## Verification (01.01.2027, store preparation P0)

Code after 1.26.0, not yet released. The Android bundle builds without signing, with Java unit tests; the iOS app builds for the simulator. Inspected inside the bundle, the APK and the iOS app: no page, script, model or symbol of “Read”, no Partner Profiles, no `.so`; Android permissions are INTERNET, VIBRATE, RECORD_AUDIO and MODIFY_AUDIO_SETTINGS. On the Android emulator and the iPhone simulator “Recommend the app” opens the system's share sheet with text and address. On the Android emulator “Get in touch” leaves the app for the browser.

Found and fixed: “Get in touch” opened the bundled form, which the app's security policy cannot send. `native/web/pages.ts` now treats it as a website page, and `scripts/lib/native-validation.mjs` rejects any form that posts to `/api/`.

## Verification (01.01.2027, signed candidate)

1.26.0 (1260002) from commit `e18b090`, signed with the upload key and not uploaded. The release script checked version, code, commit, certificate, 16 KB, DEX, “Read” and partners. Inspected by hand in the build before it (1260001, `8d2614c`), same app content: signature, permissions INTERNET, VIBRATE, RECORD_AUDIO and MODIFY_AUDIO_SETTINGS, no `.so` or `.wasm`, no trace of “Read” or partners. The release APK of that build starts offline on an Android emulator. Not checked: installation through Google Play, physical devices. Steps: `store-readiness.md`, D9.

## Product variants

Marc's decisions of 01.01.2027. One codebase. The store apps stay stable and permanently free of AI running costs of our own; the web app is the extended variant for institutions, co-branding and experiments. A proven feature can move to the store apps later; “Web only” below is the current status, not a permanent classification. Marc decides when a release takes it in.

| Package | Content | Where | Status |
|---|---|---|---|
| P0 | Developer line, invitation to institutions, contact, recommending | Web and stores | Accepted by Marc on 01.01.2027, not yet released |
| P1 | Partner Profiles, co-branding, distribution materials ([partners/profiles.md](partners/profiles.md)) | Web only | Accepted by Marc on 01.01.2027, not yet released; two invented partners in the preview only. Design accepted and fixed. Internal administration on `main`, web only, production not set up ([partners/management.md](partners/management.md)); nothing of it in the apps |
| P2 | “Read” with AI simplification (Cloudflare Workers AI) | Web only | Analysed, not built: [decision paper](ai-simplification-decision.md); needs approval |

## Store readiness

See `store-readiness.md`.
