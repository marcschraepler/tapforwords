# Accessibility and offline reliability audit, 24 December 2026

Start commit: `4bde67b` (version 1.9.3) plus the then unpublished photo annotation in “Draw”. Audited and fixed in one session; everything marked “fixed” is in the release that contains this file.

## Scope and method

Areas: motor accessibility, names/focus/keyboard, offline operation and updates, offline speech, local data, photo annotation.

1. Read the code, the earlier audit (`audit-2026-12-22.md`) and the existing tests. Its findings TW-01 to TW-05, 07 and 14 were treated as regression scenarios, not as new findings.
2. Reproduced every suspicion in Chromium against the unchanged build, with a local server that simulates outages. Only what failed there counts as a finding.
3. Fixed the cause, then ran the same test again. New browser tests: `e2e/reliability.e2e.ts`; new unit tests: `src/lib/__tests__/worker.test.ts`.

Severity: P0 blocks communication or destroys data for many, P1 does so in a realistic situation, P2 is a limited fault, P3 is a note.

## Findings

| ID | Finding | Severity | Evidence | Resolution | Verification | Status |
|---|---|---|---|---|---|---|
| AO-01 | On a connection that hangs, changing pages inside the app never finished: tapping “Write” had no effect. The router requests pages without an HTML `accept` header, so the worker's 3-second fallback did not apply. | P1 | Test failed after 6 s | The worker answers every request for one of its pages (`src/lib/worker.ts`) | Browser and unit test | Fixed |
| AO-02 | A foreign page answering with “200 OK” during an update was stored as the new version and replaced the working one. | P1 | Offline board was the foreign page | A page without files of the app, or HTML in place of a file, fails the installation; the old version stays | Browser and unit test | Fixed |
| AO-03 | The same foreign answer to a script or picture was cached while browsing and then always used, also online. | P1 | Both sample files were in the cache | HTML in place of a file is never stored, and a stored one is not carried into the next version | Browser test | Fixed |
| AO-04 | The same for voice recordings: 123 unusable recordings were stored and never fetched again. | P2 | Counted in the cache | Foreign answers are removed and fetched again (`audio.ts`, `download.ts`) | Browser test | Fixed |
| AO-05 | First visit: one help page that never arrived kept the whole app from working offline for more than 25 s. | P2 | Test timed out | Without an earlier version, optional pages are waited for at most 15 s and added later | Browser test | Fixed |
| AO-06 | A double tap on “Read again” stopped the sentence the first tap had started. Same pattern for “Listen”, the voice sample and the found word. | P1 | Failed at 150 ms | A tap or click stops only 800 ms after the start; keyboard, switch and screen reader clicks stop at any time | Browser test at 150, 300 and 500 ms on “Read again”; the other buttons share the same function | Fixed |
| AO-07 | With a mouse, pressing inside the tile sheet and letting go beside it closed the sheet. | P2 | Failed at 1280 × 900 | Closes only if the press also began beside it (`sheet.ts`) | Browser test, including the intended way | Fixed |
| AO-08 | First visit by keyboard: “Next” had the focus while the note covered it completely (WCAG 2.4.11). | P2 | Focus check at three sizes | The note closes when the focus reaches a button under it | Browser test | Fixed |
| AO-09 | A stored return entry containing `null` stopped the script of every page. No way is known in which the app itself writes this. | P3 | 12 kinds of damaged values on 7 pages | Read as empty (`return.ts`) | Browser test | Fixed |
| AO-10 | In landscape the additional row for the photo button made the drawing surface lower (844 × 390: 251 to 190 px). | P3 | Measured | Phones held sideways show the three buttons equally wide in one row (`DrawPage.astro`), after 1.10.0 was tagged | Browser test in all 13 languages; surface 251 px again | Fixed |
| AO-11 | A tap left over from the photo picker of the system can reach the drawing surface. The page cannot recognise it. | P3 | Code review | Taps are ignored while the photo is prepared; after that “Undo” removes the dot | Existing photo tests | Accepted |
| AO-12 | A double tap on “Undo” removes two strokes and there is no redo. | P3 | Code review | Fast repeating is wanted here; a lock would block it, and redo would be a new control | None | Rejected |
| AO-13 | If a page starts to arrive and then stalls, the 3-second fallback does not apply. | P3 | Code review | Would need buffering of every page and slow down the normal case | None | Open |
| AO-14 | In the minute after an upload the new version may store single pages of the previous one. Each is stored with its own files and works. | P3 | Code review | None needed | Existing update tests | Accepted |

AO-02 to AO-04 need something that answers for the site over HTTPS, for example a filtering company or clinic network. An ordinary sign-in network cannot do that; there the request fails and the stored page is shown, as before.

## What works offline

| Category | Functions |
|---|---|
| Always, after the first complete load | Board, large view, Write, Draw, photo annotation, aphasia card, own tiles, photos and recordings, settings, help |
| With a stored voice | Built-in sentences with the bundled recordings, once these are loaded |
| With a voice on the device | Own text; without such a voice it stays visible in large letters |
| Only after an extra download | The additional voice for own text |
| Only online | Another language that was never opened, the hand-over in “Find a word”, feedback, updates |
| Not intended | Synchronisation, accounts |

## Protections confirmed

- An update that fails at scripts, pages, a slow page or with 503 leaves the old version usable; a failing help page is added later.
- An update keeps tiles, photos, settings and the drawing on a photo (new test).
- Double taps between board, large view, Write, Draw and tile management at 150 to 900 ms; immediate paging, double letters and neighbouring keys stay possible.
- Pressing a control, sliding off and letting go does nothing (new test, six kinds of controls).
- Moving tiles is possible by tapping two of them and with the keyboard, without dragging.
- Turning the device during a stroke keeps the stroke and the next one works (new test).
- Private tab, full storage, missing or damaged photos and recordings are reported and never as success.
- Automated layout check of all 13 languages: controls at least 44 × 44 px, nothing covered or cut, no jump while loading. At 200 % text size, words of “Start over” and “Undo” broke on narrow phones (known before); after 1.10.0 was tagged the buttons stand one below the other there and stay whole.
- Accessible names on eleven pages and the large view in all 13 languages: none missing, visible text contained in the name, no duplicate identifiers, no focusable hidden control.
- Photo annotation: no request carries the photo, and it works without a network.

## Limits of this audit

- Tested in Chromium on macOS. The photo annotation was also tried in the iOS Simulator before the fixes above. Safari, Firefox, Android and real devices were not tested.
- VoiceOver, TalkBack, Switch Control, Switch Access and Voice Control were not used. Only names, roles, focus and keyboard operation were checked, which does not prove that they work well.
- Tremor and one-handed use were simulated by timing and position of taps. Whether the 800 ms fit, and whether the photo button is understood, only people with aphasia and motor impairments can show. See `device-test-checklist.md`.
