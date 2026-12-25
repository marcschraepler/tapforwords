# Technical overview

For professionals, researchers and developers who want to judge the app. Details are in the linked files.

## Structure

Tap for Words is a static website (Astro, TypeScript). There is no server of its own for the app, no account and no database. Every language has its own pages; all pages come from the same components and one text file per language. The apps for iOS and Android (not published) contain the same pages in a Capacitor shell: [native-apps.md](native-apps.md).

## Where data is and where it goes

| Data | Stored | Leaves the device |
|---|---|---|
| Own sentences, order, settings, aphasia card, draft and drawing | `localStorage` of the browser | Only by sharing, backup or printing |
| Photos, own recordings | IndexedDB of the browser | Same |
| Description in “Find a word” | – | To ChatGPT, after a tap |
| Page views | – | Own Umami instance, without cookies and without content of tiles, sentences or card |
| Contact form | – | When the person sends it |

Deleting the browser data deletes everything. The backup is the only protection against that; the apps keep an extra recovery copy on the device.

## Without internet

A service worker per language stores the pages and pictures after the first visit. The recordings of a chosen voice are fetched completely, so that single requests do not reveal which sentence was tapped. “Find a word” needs the internet. Turkish and Chinese have no recordings and depend on the voices of the device.

## Speech

In this order: own recording, chosen device voice or bundled recording, then the other of the two. If nothing can speak, the sentence stays on screen and the app says so. Device voices that need the network are not used. Which languages have recordings: [speech-audio.md](speech-audio.md).

## Files

| | Backup | Passing on tiles |
|---|---|---|
| Purpose | Restore a device | Give single own tiles to someone |
| Contains | Everything: sentences, photos, recordings, order, settings, aphasia card | Only the tiles that were ticked: word, sentence, picture, photo, recording |
| Identifier | `art: "sprechhilfe-sicherung"`, version 1 | `kind: "tap-for-words-tiles"`, `version: 1` |
| When opened | Restores settings, order and card | Shows the tiles, adds the ticked ones at the end, changes nothing else |
| Code | `src/lib/backup.ts` | `src/lib/tile-share.ts`, `src/lib/client/tile-share.ts` |

Rules for passed-on tiles:

- JSON, read on the device. Unknown kinds and newer versions are refused with a message.
- At most 32 tiles, 12 photos, 20 sentences on a device; “Add tiles” refuses larger files before reading; “Restore data” reads the chosen file whole, as it always did. A tile for which there is no room can be ticked only after another one is unticked.
- Photos and recordings are accepted only as images and WAV data within the size limits. Text is shortened to the usual limits and only ever inserted as text, never as HTML. Unknown fields are ignored.
- The same photo or the same sentence is recognised and not added twice. An existing tile is never overwritten, not even by one with the same sentence and another picture.
- The file is **not encrypted**. Whoever receives it can read it. The app does not send it; on iPhone and iPad the share menu opens, elsewhere the file is saved and the person sends it.

## Security limits

A strict Content Security Policy allows no foreign scripts except the statistics and the spam protection of the contact form. The app cannot protect against someone who has the unlocked device in their hand. It is not made for emergencies, consent or medical decisions.

## Accessibility

Basis: WCAG 2.2 AA and the Apple Human Interface Guidelines, see [ios-hig-audit-and-design-system.md](ios-hig-audit-and-design-system.md). Large targets, a word beside every picture, no swipe-only actions, no time limits, positions that never change by themselves, dark mode, enlarged system text, screen reader and keyboard.

## Platforms

Current Safari, Chrome, Edge and Firefox. The browser tests run in **Chromium only**; Safari, Firefox and installed web apps are checked by hand with [device-test-checklist.md](device-test-checklist.md).

## Repeating the tests

```bash
npm ci && npx playwright install chromium
npm run verify
```

Runs types, lint, build, unit tests and all browser tests, including the simulated shell of the apps. Tests prove functions, not benefit: whether people with aphasia communicate better with the app has not been studied.

## Known limits

- One board per browser; no sync between devices.
- Own content is not translated when the language changes.
- Not usable inside phone calls. iOS 18.2 and later let native apps [add speech to a call](https://developer.apple.com/documentation/avfaudio/adding-synthesized-speech-to-calls); this needs a native build, a permission and tests on real devices. Pixel phones offer [typed answers in Live Caption](https://support.google.com/accessibility/android/answer/9350862). Future option, not planned.
- Most languages have not been checked by native speakers: [language-review.md](language-review.md).
