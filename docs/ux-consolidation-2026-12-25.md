# Settings consolidation: what became of the UX audit (25.12.2026)

The audit examined the settings, help and information pages. This report says what was changed, what was left as it is and why. The rules that apply from now on are in `ios-hig-audit-and-design-system.md`, section 30. Not released; the entries are in `CHANGELOG.md` under *Unreleased*.

## Implemented

| Audit | Result |
|---|---|
| P0.1 Way back from tile management | “Back” on the left and the title “My tiles”, as on every subpage. “Done” and “Back” lead to where the person came from: the settings, or the board after “Change position”. Focus and page of tiles are kept. |
| P0.2 Drafts | An unsaved order or size asks “Discard changes?”, also with browser back, the back gesture, Android back, Escape and links of the website header. Tiles saved in the sheet are never part of the draft. |
| P0.3 Restore, import, reset | “Load backup” asks first and names what is replaced and what stays. The safe choice is the main button everywhere, the losing one is red. |
| P1.1 Printing | “Print boards”: one sentence, then “My board” and “Ready-made boards (PDF)”, built alike. |
| P1.2 My data | Three titled sections: back up and restore, share own tiles, delete data. “There are no own tiles yet” is neutral. The reset page is called “Delete own data”, like its button. |
| P1.3 Help | Three titled groups; numbered steps; button names come from the app's own labels. “Find a word” names the limits before the steps. “Write” and “Draw” have headings for changing and for photos. |
| P1.4 Voices | Choosing first, the download with its size below. |
| P1.5 Dialogs | One line says that a text or a picture is enough. |
| P2.1 Information pages | Introduction for professionals, no doubled heading in the sources, short title “Licences”, separate sections for offline use, data on the device and external services. Sources, privacy notes and the limits towards therapy are unchanged. |
| 13 languages | All new texts exist in every language; a test compares help and labels. |

## Found on the way and fixed

- A new tile size did not show on the board after a visit to the settings. Older than this work.
- After opening the settings directly, “Done” and then “Back” left the app.
- On wide screens the header of tile management shrank and covered “New tile”.
- A second quick click on “Done” could go back one page too many.
- “Back” of the phone in the list of hidden tiles left tile management as well.
- Loading a backup could replace the picture of an own tile on the device.
- With text at 200 % the header of tile management filled a small screen.

## Deliberately different from the audit

- **Symbol choice** stays a set of buttons that act at once. They report which symbol is in use (`aria-pressed`); they are not checkboxes, and a radio group would promise a separate confirmation.
- **“Reading aloud and showing” in the help on writing** has no heading of its own: it is one step of three.
- **Add voices, more voices, story, origin, principles, contact and the info page** keep their content. They already do what the audit asks for, or it marks them as good.
- **Legal texts** were left alone at first. After the release Marc had the privacy pages (de, en, fr) name the new label “Delete own data” instead of “Reset”.
- **Decision of 20.12.2026** to drop an unsaved order without asking is replaced, as the new brief demands.

## Checks

- Build, lint and type check without errors; 2049 unit tests passed, 1 skipped.
- Browser tests: 455 of 456 passed in the full run. The failure was a privacy link in the Chinese contact form that was 31 px wide; it is now 44 px. After that change the whole layout suite (29 tests, every page in 13 languages) passed; the other browser tests were not repeated.
- Native build: 37 of 37 passed, also after that change.
- Looked at by eye: German in light and dark; German, French and Russian at 320 px, 200 % text, landscape, tablet and desktop widths.

## Limits

- Tests ran in Chromium only. Open: real iPhone and Android devices, Safari, VoiceOver and TalkBack, system permission dialogs, printers. The steps are in `device-test-checklist.md`.
- Two quick back gestures in a row may skip the question on real devices: browsers can ignore history entries without a tap in between.
- Reloading or closing the page still drops an unsaved order.
- The new texts have not been read by native speakers, and nobody with aphasia has tested the pages.
- A few long symbol names still break over two lines at 375 to 390 px (it, es, pt, sv, tr, uk, ru).
- French “En arrière” and Italian “Passo indietro” (undo) are close to “Retour” and “Indietro” (back).

## Before and after

Left before, right after, German. The question before loading a backup and the last sheet show only the new state.

![Settings and printing](ux-consolidation-2026-12-25/01-settings-printing.jpg)
![My tiles](ux-consolidation-2026-12-25/02-my-tiles.jpg)
![My data](ux-consolidation-2026-12-25/03-my-data.jpg)
![Help](ux-consolidation-2026-12-25/04-help.jpg)
![Tile sheet and voices](ux-consolidation-2026-12-25/05-tile-sheet-voices.jpg)
![Information pages](ux-consolidation-2026-12-25/06-information.jpg)
![Dark appearance](ux-consolidation-2026-12-25/07-dark.jpg)
![After: small, landscape, tablet, large text, desktop](ux-consolidation-2026-12-25/08-sizes.jpg)
