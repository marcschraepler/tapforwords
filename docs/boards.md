# Ready-made boards

Six situations (hospital, doctor, pharmacy and shops, offices and insurers, home, on the go) in all languages of the app: a digital board and a one-page A4 PDF each. As of 24.12.2026: 13 languages, 78 boards, 78 PDF files. The same script also prints 13 aphasia cards without personal entries (`cardSheets()`), 91 files in all; see [aphasia-card-product-strategy.md](aphasia-card-product-strategy.md).

## Where things are

| What | Where |
|---|---|
| Which phrases, in which order, paths, addresses, file names | `src/lib/board-templates.ts` (the ids alone: `src/lib/board-ids.ts`) |
| Names and texts of the pages, 13 languages | `src/lib/board-texts.ts` |
| Sentences, words, pictures | the library in `src/lib/texts/`; a board only refers to its ids |
| Selection, board, “Print” page with the PDF list, printed sheet | `BoardsPage`, `BoardTemplatePage`, `BoardsPrintPage`, `BoardSheet` in `src/components/app/` |
| Producing and checking the PDF files | `scripts/generate-board-pdfs.mjs`, `scripts/lib/board-pdfs.mjs` |

A board reads exactly one thing from the device: the chosen tile size. Order, hidden and own tiles, photos, recordings and the aphasia card belong to the personal board and never appear on a ready-made one, on paper or in an address. Usage statistics count all of these pages as `boards`, without the situation.

Topics that a person has changed or created are not ready-made boards. They share the look, but live on one page of their own without PDF and QR code: [topics.md](topics.md).

## PDF files

`npm run build` builds the website and then prints every board from the finished pages with Chromium (`npm run boards:pdf` repeats only that). The files are in `dist/pdf/` and are never committed. No server and no network are involved.

Before anything is written, each file is read again with a parser that has nothing to do with the browser: one page, A4, language, title, all three answers and nine phrases in order, printed address, and the QR code decoded from the rendered page. One fault stops the build. `dist/pdf/checksums.json` ties the files to the build; `npm run deploy:check` refuses missing, changed or older files.

Opening a board in the browser and printing it gives the same sheet.

Fonts in the files: Inter and Noto Sans SC, both SIL Open Font License 1.1, from `@fontsource`. System fonts such as San Francisco may not be passed on and are rejected by the check. The files are tagged, but not certified for PDF/UA.

The apps do not contain the PDF files; there the list opens them on the website.

## Adding or changing a board

1. Add the id to `BOARD_IDS` and an entry with nine different library ids to `BOARD_TEMPLATES`. Something missing in one language stops the build.
2. Add the names in `BOARD_TEXTS` for every language.
3. Raise `SHEET_COUNT` in `scripts/lib/board-pdfs.mjs` and extend the list in `src/lib/__tests__/boards.test.ts`. Both are second counts on purpose.
4. `npm run verify`, then look at the printed sheets, above all the longest languages.

Published addresses are on paper. Never rename or remove one without a redirect.

## Tests

`src/lib/__tests__/boards.test.ts` (content, links, languages, sitemap, PDF check), `src/lib/__tests__/worker.test.ts`, `e2e/boards.e2e.ts` (use, way back, personal data, print, offline, layout in 13 languages).

## Weight (24.12.2026)

| | |
|---|---|
| Producing and checking 91 PDF files | 3 s on a Mac Studio |
| PDF files | 54.4 MB together, about 0.7 MB each |
| Offline download per language | eight more pages, about 135 to 145 KB compressed; no additional pictures or recordings |
| Web part of the apps | stays below its limit of 60 MB, because the column for computers is no longer packed into it |

## Open, for people to check

- The selection and order of the phrases are an editorial decision. Nobody with aphasia has tried them.
- Turkish, Ukrainian, Russian and Chinese texts have not been read by a native speaker, see the `language-review` files.
- Nothing has been printed on paper and scanned with a phone; the codes were decoded from the rendered files.
- VoiceOver, TalkBack, Safari and Android with the new pages.

### Voluntary test guide

For one person with aphasia, one relative or one speech therapist, about 20 minutes, with consent and without recording names. Do not help before the person asks.

1. “You are in hospital. Find pictures for it.” Is “More words” found? Is it mistaken for the own tiles?
2. “Ask what they are about to do.” (Please explain to me what you are doing.)
3. The partner misunderstands on purpose. Can the person correct it, with “No”, writing or drawing?
4. “Go back to your own board.”
5. The same task with the printed sheet, then scan the code.

Note: help needed, wrong taps, abandoned ways, pictures that were not understood. If “More words” is repeatedly mistaken for the own tiles, test another label first, before adding a button.

## Ideas looked into, not built

- **Fields on one side (visual field, reach).** The size “2 very large” already puts two wide fields on top of each other, so nothing depends on one side of the screen; on a phone held sideways they are side by side. A test would have to answer whether people overlook fields on one side, and keep three causes apart: a visual field loss, neglect, and the reach of the hand. The app must not guess the side.
- **Pointing without sound.** Turning the device volume down already works: the large text appears either way. The smallest addition would be a visible choice in Settings > Sound. A hidden mute would leave people without a voice when they need it.
- **Open Board Format.** A board maps onto one `.obf` file: `grid` 3 × 3, `buttons` with `label` (word) and `vocalization` (sentence), `images`, `locale`. Unclear: under which licence the pictures could be passed on, as the format asks for one per picture, and how “Yes”, “No” and “Don’t know” should be shown. An import would need its own check for foreign content.
- **QR card for a table or bedside.** Could be made from the same list: name of the situation, one sentence (“Point to pictures or tap here”), the code at 40 mm, the address. Test: does somebody who does not know the app open the right board within 30 seconds? No second series of files until that has been asked for.
