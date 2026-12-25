# Invisible PWA improvements: audit, 2026-12-25

Scope: reliability and accessibility of the installed web app without new controls on the board. Baseline: commit `10537fc`, compared by running the same tests and measurements on both builds.

| Area | Before | Now | Checked by |
|---|---|---|---|
| Screen stays on | Only while the large view was open | Also on boards after use, in Write, Draw and on the aphasia card; released after five minutes without use, in the background and when leaving (`wakelock.ts`) | Unit tests with a simulated lock, browser test with a simulated lock |
| App icon menu | One entry | Aphasia card, Write, Draw, Boards in 13 languages (`worker.ts`) | Unit tests; destinations opened offline in German, French and Chinese |
| Second finger on the board | Turned the page (reproduced) | Ignored | Browser test, fails on the baseline |
| Keyboard or switch after a swipe | The next activation was swallowed (code review) | Counts | Browser test |
| Hand beside the pen | Drew marks and blocked the pen (reproduced) | The pen takes over from a hand that is still down, and ignores one that arrives later | Browser test, fails on the baseline |
| Interrupted strokes, undo during a stroke | Could join the next stroke (reproduced) | Each stroke stands alone | Browser test, fails on the baseline |
| Empty list of intermediate points | Movement was lost (reproduced) | Falls back to the event itself | Browser test, fails on the baseline |
| Pasting pictures | Not possible | Draw and own tiles, on devices with a paste command | Browser tests, one of them with the real clipboard |
| Board addresses, PDF, QR code | Worked | Unchanged; all boards in all languages opened on a fresh profile | Browser test, existing PDF and QR tests |
| Help | – | Shortcuts, pasting, text from photos, aids of the device | Unit tests for all languages |

Deliberately unchanged: the guards against double taps (`stray-tap.ts`, `lock.ts`). They already let assistive clicks and a quick Yes followed by No through. A general delay would lose intended taps.

## Not enabled: receiving shared text and pictures

A `share_target` would list Tap for Words in the share menu of Android. It is not in the manifest, because confidentiality cannot be guaranteed: the entry stays registered with the installed app even when the service worker or its storage is gone, for example after website data was cleared or evicted. The browser then sends the shared text or photo to the server as an ordinary POST request, and the page cannot prevent that. With GET the content would be part of the address. A unit test keeps the entry out.

## Accessibility check of all pages

All generated pages were opened at 390 × 844: no focusable control inside a hidden area, none without a name, no positive `tabindex`, no horizontal scrolling. One visible label was missing from its accessible name (Chinese voice list) and was corrected. Source links in the running text of “Science” are smaller than 44 px, which WCAG 2.5.8 allows for links within text.

## Size, speed and appearance

| Measured | Baseline | Now |
|---|---|---|
| All scripts | 351,210 B | 353,266 B |
| Scripts of the board, compressed | 61,696 B | 62,370 B |
| Service worker | 17,310 B | 17,310 B |
| Offline storage | 277 files, 5.45 MB | 277 files, 5.46 MB |
| First tile usable (processor slowed four times, median) | 176 ms | 180 ms |
| Event listeners, at the start and after six round trips | 339, 339 | 346, 346 |

No new dependency and no permanent timer. 1,440 views (ten pages, up to seven languages, eight sizes from 320 × 568 to 1024 × 768, light and dark, normal and double text size) showed no horizontal scrolling, nothing outside the window and no control under 44 px. Screenshots of the main pages in six sizes were compared with the baseline pixel by pixel: unchanged, except for the boards link moving slightly on the narrowest phones.

## Limits

- Tested in Chromium on macOS only. Safari, Firefox, Android and real devices were not tested; pen and touch were simulated.
- VoiceOver, TalkBack, Switch Control, Voice Control and their Android counterparts were not used.
- Whether the screen really stays on is decided by the device. If it takes the lock back while a card is merely being shown, the app asks again at the next touch or on return.
- Chrome on Android shows only three icon entries, so “Boards” appears only where more fit, for example on Windows. iPhones show none for web apps.
- A hand that touches the drawing surface and lifts again before the pen lands leaves a mark; “Undo” removes it. A rule based on time could discard intended strokes.
- Outside text fields a pasted picture is taken even if text comes with it, because files copied from a folder carry their name as text. Copied text of some office programs can therefore arrive as a picture; “Undo” removes it in Draw, removing the picture or leaving without saving does so in an own tile.
- What remains to be tried on devices: `device-test-checklist.md`, section 7b.
