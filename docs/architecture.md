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

## Dictation

`DictationControl.astro` stands beside eight text fields: writing, “Find a word”, sentence and word of a tile, name and search of a topic, own title and own request of the aphasia card. Not beside names, telephone numbers and the library of statements. `client/dictation.ts` runs one session at a time and puts the words into the field with an ordinary `input` event, so drafts, limits and buttons behave as when typing. Unfinished words never reach the field, storage or a screen reader.

- Recognition happens on the device or not at all: `DictationPlugin.swift` (`requiresOnDeviceRecognition`), `DictationPlugin.java` (`createOnDeviceSpeechRecognizer`, Android 12 and later), `dictation-web.ts` (`processLocally`). There is no fallback to a server. Without it the control stays hidden.
- In the browser the first tap fetches the language pack (`install()`, approved by Marc 31.12.2026): about 200 MB, by the browser from its provider. Chrome allows it only right in a tap and reports even an existing pack as “downloadable” until the site has asked once. It is not offered on a mobile connection or with data saving on. Listening then waits for a second tap, so the microphone never opens unexpectedly.
- Measured in Chrome 159 on a Mac, 31.12.2026: German loaded in 18.5 s and recognised three recorded sentences of the app without a server, almost without mistakes. Dutch, Swedish and Ukrainian are not available there; the button stays hidden.
- In the browser `microphone-level.ts` measures alongside whether the microphone delivers any sound. If not (switched off, or the virtual device of a video app chosen in Chrome), the message is about the microphone and not about speaking. Only the highest level is kept. The native apps do not measure this.
- Open: after many sessions in a row Chrome 159 ended every recognition after one second without `start` or an error, also in a new tab and after `install()`. Its speech service was no longer running. The app then says that dictation is not working right now. Cause and whether restarting Chrome helps are not known yet.
- Recording and dictation share the microphone through `audio-session.ts`; whoever starts ends the other.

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

## Being found

Goal: people who look for the name, for a free communication aid, for an aphasia card or for printable boards find the page that does it. The app comes first: no text is added for search engines, no page exists only for them.

| Task | Where |
|---|---|
| Which pages search engines may show | `seo.config.mjs`: one pattern for the robots tag and the sitemap; the legal pages have their own rule in `LegalLayout.astro` and `astro.config.mjs`. Shown: start page, about, professionals, contact, boards, aphasia card, privacy policy in en, de and fr. Not shown: writing, drawing, help and settings, editing and printing the card, legal notice |
| Title, description, canonical, share preview | `src/layouts/BaseLayout.astro`; texts in the language files, `about.ts`, `board-texts.ts`, `site-shell.ts` |
| Language versions (`hreflang`) | `languageAlternates` in `src/lib/bases.ts`. English is `x-default` |
| Structured data | `src/lib/structured-data.ts`: `#website`, `#application`, `#creator`, plus breadcrumbs on boards and card |
| Aphasia card | Own preview picture per language (`scripts/generate-og.mjs`). The ready-made PDFs point to the card page with a canonical `Link` header (`public/_headers`), so the page is found and not the file |
| Checks | `src/lib/__tests__/seo.test.ts` on the built site |

Rules:

- **Name:** always “Tap for Words”, “TapForWords” only as alternate name in the data. The misspelling “Tab for Words” is never written anywhere. The Schlaganfall-Navigator is another project and never appears as parent, publisher or `sameAs`.
- **“Sprechhilfe” is not used in German titles:** in health care it commonly means devices that produce a voice, such as an electrolarynx.
- **Facts only:** what the page itself shows; no ratings, user numbers, recommendations or effects. Google shows the rich result for apps only with real ratings or reviews; that is accepted.
- **Title:** the start page begins with the name, every other page with its task, in the words people use locally.
- **Aphasia card:** the page is the same for everyone. Personal entries exist only in the browser and never in the HTML or the address, so the page can be public. Whether the page starts with the explanation or with the own card is decided in the browser before the first paint; both versions are in the HTML. The PDF of the own card is made in the browser (`src/lib/client/card-pdf.ts`).
- **Not used on purpose:** `lastmod` (no reliable date per page), FAQ data, medical page types, `llms.txt` (no known search engine reads it), separate landing pages per keyword.

Words per language. They come from local professional usage and search results, not from measured search volume; check them against Search Console.

| | Communication aid | Aphasia card | Boards |
|---|---|---|---|
| en | AAC app, communication aid | aphasia ID card | communication boards |
| de | Aphasie-App, Kommunikationshilfe, Unterstützte Kommunikation | Aphasie-Ausweis | Kommunikationstafeln |
| fr | application CAA, aide à la communication | carte d’aphasie | tableaux de communication |
| it | app CAA | scheda afasia | tavole di comunicazione |
| es | app de CAA | tarjeta de afasia | tableros de comunicación |
| pt | app de CAA | cartão de afasia | pranchas de comunicação |
| nl | OC-app, communicatiehulp | afasiekaart | communicatieborden |
| sv | AKK-app, kommunikationsstöd | afasikort | kommunikationstavlor |
| pl | aplikacja AAC | karta afazji | tablice komunikacyjne |
| tr | ADİ uygulaması | afazi kartı | iletişim panoları |
| uk | застосунок АДК | картка афазії | комунікативні дошки, дошки для спілкування |
| ru | приложение АДК | карточка афазии | коммуникативные доски, доски для общения |
| zh | AAC 沟通应用 | 失语症卡片 | 沟通板 |

After a release that changes this: submit `sitemap-index.xml` in Google Search Console, inspect the start page, `/de/`, `/my-card/` and `/boards/` and request indexing. After 4, 8 and 12 weeks compare indexed pages, impressions, clicks and queries per language and page type; change a title only if a page has impressions but hardly any clicks.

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
