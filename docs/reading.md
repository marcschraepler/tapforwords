# “Read” (“Lesen”)

Status 31.12.2026: part of the web app since version 1.26.0, on Marc's word, without tests on real phones. Not in the
apps for the stores. What is still open stands in section 10.

“Read” lets a person photograph a text, choose a photo or paste a text. The app shows the text large, in paragraphs, and
reads single paragraphs or all of it aloud with the voice of the app. The original photo can be looked at, the text can be
corrected, and “Einfacher erklären” copies the text and opens the service chosen in `src/lib/ai.ts` (today ChatGPT), only on
an explicit tap. Text is never changed, translated or summarised by the app.

## 1. Where it exists

| Build | Command | “Read” |
|---|---|---|
| Web (production, preview, browser tests) | `npm run build` | present |
| Apps for the stores | `npm run native:web` | absent |

- `src/lib/reading-flag.ts` holds the switch (`READING`, true outside the apps), the two addresses and the symbol. The
  pages are not part of `PAGE_KEYS` or `pfade` in `src/lib/app.ts`: everything listed there is built in every build, and
  the apps must not have them.
- The route is `src/routes-web/read.astro`, outside `src/pages`: only the web build adds it (`injectRoute` in
  `scripts/lib/reading-models.mjs`). Its pages are app screens like “Schreiben”: `noindex` and not in the sitemap
  (`seo.config.mjs`).
- The bar with four entries, the help row, the sentence in the desktop column, the privacy section and the two offline
  pages are each behind `READING`. The styles of the bar are in `src/styles/reading-dock.css`, which only the web build
  puts into the page.
- `src/lib/client/app.ts` writes the condition out instead of importing it, so the bundler drops the page script from
  the apps.
- The recognition models are not in the repository and not in `public/`. `scripts/lib/reading-models.mjs` puts them into
  the output of the web build (`astro.config.mjs`).
- `scripts/lib/native-validation.mjs` refuses an app package with a `read/` page, `read-models/` or a `.wasm` file.
- `src/lib/__tests__/reading-builds.test.ts` checks the built folders: `dist` has the pages, the bar and the models in
  all 13 languages; `dist-native` has no page, script, style or model of it and keeps its three entries.

The statistics count a visit of the two pages like any other page (`src/lib/umami-track.ts`); nothing of photo or text.

## 2. Parts

| File | Purpose |
|---|---|
| `src/lib/reading.ts` | Pure functions: paragraphs from typed text and from recognised lines, pieces for the voice |
| `src/lib/reading-texts.ts` | All texts in 13 languages, the help page and the request for “Einfacher erklären” |
| `src/lib/ai.ts` | Which service explains, by which way, under which privacy rule (`docs/ai-providers.md`) |
| `src/components/app/ReadPage.astro`, `ReadHelpPage.astro` | The page and its help page |
| `src/lib/client/read.ts` | The page's behaviour: views, photo, speech, correction, hand-over, back steps |
| `src/lib/client/read-ocr.ts` | Fetches and keeps the recognition files, runs one worker per picture |
| `src/lib/client/read-ocr-worker.ts` | The recognition itself |
| `src/data/reading-models.json` | The models, pinned by checksum |
| `scripts/lib/reading-models.mjs`, `scripts/reading-build.mjs` | Models into the build; the test build |
| `e2e/read/` | Browser tests, with synthetic pictures in `fixtures/` |

Picture and text live in memory only. Leaving the page, the back step to the start and a new photo drop them. Nothing of
them is written to storage, history, the address, logs, statistics or backups; only the chosen language of the text is
remembered for the open tab. The clipboard is read only on “Einfügen”. Text is put on the screen with `textContent`.

One copy leaves the page: “Einfacher erklären” writes the request with the text to the system clipboard, and it stays
there after “Lesen” is left, until something else is copied. A web page cannot empty the clipboard later without a tap,
and emptying it at once would take away the text before it is pasted. The help page says so (“Internet und Ihre Daten”).

## 3. Text recognition

### Decision

PaddleOCR models (PP-OCR) on the ONNX runtime, in a web worker, on the device. The work order named Tesseract.js as a
hypothesis; both were measured in headless Chromium on 46 synthetic pictures (letters, invitations, menus, two-column
pages, chat screenshots, packaging, each as a clean scan and as a photo with perspective, blur, low light or rotation, in
all 13 languages). No real document was used.

| | Tesseract.js (best_int, best setting found) | PP-OCR (chosen set) |
|---|---|---|
| Mean character error rate, 45 pictures | 9.1 % to 10.6 % | 2.9 % with the engine's own order, 1.4 % with the app's ordering |
| Dates, times, prices, names, negations found exactly | 295 to 307 of 356 | 317 of 356 |
| Blurred and dim photos | no usable text | mostly readable |
| Page turned by 90°, picture stored on its side | not handled | handled |
| Own confidence tells a wrong result | no (a menu with 42 % errors reported 94) | no |
| First download, Latin script | about 3.5 MB | about 13 MB to 14 MB (24.7 MB unpacked) |
| Time per picture, this Mac | about 0.5 s | about 0.8 s to 2.8 s in the app, with start of the worker |

Tesseract is smaller and faster, but fails on exactly the pictures a phone camera produces. A wrong time or a missing
“nicht” in a letter is the worst outcome for this feature, so accuracy decided. The ONNX runtime is already part of the
app (the downloadable voices use it), so no new runtime enters the site.

### Models and licences

All from PaddleOCR's own ONNX exports, Apache-2.0, fetched at build time from the address in
`src/data/reading-models.json` and checked against the pinned SHA-256.

| Use | Model | Size |
|---|---|---|
| Finds the lines, all scripts | `PP-OCRv6_tiny_det` | 1.8 MB |
| de, en, fr, it, es, pt, nl, sv, pl, tr | `latin_PP-OCRv5_mobile_rec` | 8.0 MB |
| uk, ru | `eslav_PP-OCRv5_mobile_rec` | 7.9 MB |
| zh | `PP-OCRv6_tiny_rec` | 4.5 MB |

Runtime: `onnxruntime-web` 1.31.1 (MIT), already a dependency; its WASM file is 14.8 MB, 3.8 MB with gzip. Driver:
`esearch-ocr` 8.5.2 (Apache-2.0), new dependency, used for the pre- and post-processing of the models and for the angle of
the text. The app does its own ordering of the lines (section 4).

The smaller recognition model of version 6 reads Latin scripts too, but Turkish clearly worse (4.6 % against 0.5 %), and
its character list lacks Ukrainian and Russian letters. Hence one model per script.

### Loading

- Nothing of the recognition loads with the app or with the page. The first photo fetches the files of its script and
  shows “Die Texterkennung wird einmal geladen.” with a progress bar. Typing and pasting need none of it.
- The files go into an own Cache API store, `tfw-read-models`. The service worker empties only its own stores, so an app
  update keeps the models. Each model is checked against its checksum before it is kept; a damaged download is discarded.
- All files come from the app's own origin. The content security policy needed no change.
- Without internet and without stored files the app says so and offers “Noch einmal versuchen”; pasting stays possible.
  There is no fallback to any server.
- One worker reads one picture and is closed afterwards. That is the only way to give the memory of the WASM runtime
  back; cancelling closes the worker at once.
- The picture is reduced to 2200 px for viewing and to 1600 px on its longer side for the engine. After a failure the
  engine gets one more try at 1150 px.

### Limits found

- Small print can turn a digit into a letter (“2,9o €” on the synthetic two-column page). The engine's confidence does
  not show it. Therefore every text from a photo carries “Vielleicht stimmt nicht jedes Wort. Vergleichen Sie mit dem
  Original.”, and the original is one tap away.
- Ukrainian is the weakest language: 3.6 % to 4.5 % character errors, two or three of seven critical details exact.
- Heavily blurred photos lose details (two of seven on the blurred test letter).
- The Latin model has no en dash and no “¡”.
- Handwriting was not tested and is not expected to work.
- Needs `OffscreenCanvas` in workers (Safari from 16.4). Older browsers get the failure message and can paste text.

## 4. From lines to paragraphs

`textOfLines` in `src/lib/reading.ts` orders what the engine found. It never drops, replaces or reorders a character
within a line; names, numbers, prices, dates, times and negations stay as recognised.

- Lines are first turned level by the angle of the text (`levelLine`). Without this, one slanted line reaches into the
  next and paragraphs fall apart; with it the mean character error rate of the whole chain fell from 13.6 % to 1.4 %.
- Pieces on one height form a row: a dish stays with its price.
- Two columns of running text are detected by a steady gap with long lines on both sides; the left column is read to its
  end first.
- Lines form a paragraph by the distance of their middles, not by the gap between their boxes, because the boxes hug the
  letters. On the corpus 287 of 320 true paragraphs are reproduced exactly. A heading in large letters over two lines can
  still end up as two paragraphs.
- Lines of a wrapped paragraph are joined; short lines (address, list, menu) keep their line breaks. Hyphens at line ends
  are kept as written.

## 5. Reading aloud and explaining

- Speech uses `speak()` of the app with the language of the text, sentence by sentence (pieces of at most 220 characters).
  Nothing is read without a tap.
- A paragraph is its own button, like a tile: a tap anywhere on it reads it, a second tap stops. The symbol at its start
  says so; the words “Vorlesen” and “Stopp” are there for screen readers. A button of its own under every paragraph took
  about a fifth of the screen (first version, 31.12.2026).
- “Alles vorlesen” is a bar across the screen that stays at the lower edge while the text scrolls and stands in its place
  after the last paragraph. The text ends above it; the first version floated over the text and covered half a line.
  While everything is read, the paragraph being read shows “stop” too: a tap on it ends the reading.
  On a screen lower than 30 rem (a phone held sideways, very large text) the bar is not fixed: it would leave a few
  lines for the text.
- A language without a voice on the device: the text stays, the symbols and the bar go, a note says why.
- “Einfacher erklären” is one tap (Marc, 31.12.2026: as few actions as possible). The control is a real link to the
  service's own page; the same tap copies the request and the text, a line below the control says so and names the
  service, and a status line confirms the copy. The first version asked on a sheet first: two taps, and three sentences
  to read. Privacy is the same, because the tap itself sends nothing: the text reaches the service only when the person
  pastes it there. Nothing is put into the address, and the answer does not come back into the app.
- The request is written in the language of the text and asks to keep names, numbers, dates, times and negations.
- Service, operator and privacy notice in every text come from `src/lib/ai.ts`. Without a service for this use
  (`active: false`) the control and its section of the help are absent and the rest works.
- Not possible from a web page without the text in an address, a clipboard or a backend of our own: handing the text
  straight into the service. Ways to fewer actions that were looked at and not built: `docs/ai-providers.md`, section 6.

## 6. The bar with four entries

Order in the web app: Schreiben, Zeichnen, Lesen, Einstellungen. The order before it (Schreiben,
Einstellungen, Zeichnen) moves two learned places; Marc approved it for the web app on 31.12.2026. The apps for the
stores have no “Lesen” and keep the three entries in the old order, so the two differ until that is decided.

Four words do not fit one row on every phone at 17 px. The entries are two pairs; where the row is too narrow, the second
pair as a whole moves below the first. Letters and tap targets keep their size, no entry stands alone. Measured in
headless Chromium: two rows only for German and Russian below 360 px and for Ukrainian below 400 px; one row
everywhere else. These three limits are set in `src/styles/reading-dock.css`: near them the web font and its stand-in
would differ by a row, and the board would jump while the font loads. `e2e/read/dock.e2e.ts` checks order, one line per word, 17 px and 44 px targets in all 13 languages at
320, 360, 390 and 430 px.

## 7. Editorial surfaces

With “Lesen”: the help page with its row in the help overview, half a sentence in the desktop column of the start page, a
section in the privacy pages (de, en, fr, after the word search; the names come from `src/lib/ai.ts`) and the glossary
entry in `AGENTS.md`. Unchanged on purpose: About, For professionals, the page descriptions for search and sharing, and
the help for “Schreiben”.

## 8. Tests

- `npm run test:e2e -- read/`: 51 browser tests (bar, typed text, speech, a missing voice and a failed reading, correction, hand-over,
  privacy, and the real recognition on seven synthetic pictures including offline, cancelling, a damaged download and a
  failed first download).
- `npm run test`: `reading.test.ts` (structure, speech pieces, texts of all 13 languages), `reading-builds.test.ts`,
  `reading-without-ai.test.ts` (the help without a service), `ai.test.ts` (services, ways, privacy rules) and
  `ai-eval.test.ts` (the tasks for comparing services).
- “Einfacher erklären” can appear where “Fertig” was a moment ago. The app ignores a tap on another control at the same
  spot for a second (`src/lib/client/stray-tap.ts`), so the tests wait that long before they tap it.
- The tests run with the web tests against `dist`. CI keeps the models in a cache.
- Playwright loads the test files without Vite, so nothing they import may read `import.meta.env`: `worker.ts` gets the
  flag from its caller, and `e2e-imports.test.ts` checks every import of the browser tests.
- The test browser does not ask the service worker for a worker's script, unlike the browsers people use. The offline
  test hands the stored script over itself; everything else in it is real.

## 9. Measured, assumed, open

Measured (headless Chromium on a Mac, synthetic pictures): accuracy, order, paragraph quality, file sizes, times, the
content security policy, memory of single model sets (0.9 GB to 1.6 GB peak for the whole renderer at 1600 px).

Assumed: transfer sizes on Cloudflare (whether `.onnx` files are compressed was not measured); memory of the exact chosen
combination.

Needs a device test before any decision: memory and time on older iPhones and Android phones (a tab that runs out of
memory cannot be caught by the app), camera capture and orientation on iOS and Android, speech with the system voices,
recognition without internet in Safari and Chrome on a phone, real letters with consent of the people who try it.
The steps to run on each phone stand in `docs/reading-device-checklist.md`; none of them has been run yet.

## 10. Open after the release

1. Device tests from section 9 and `docs/reading-device-checklist.md`, and feedback from people with aphasia and
   therapists. If phones run out of memory, the picture size for the recognition has to go down.
2. Apps for the stores: the app check forbids WASM files. Either lift that for this feature after measuring package
   size and memory, or use the platform's own text recognition through a plugin. Until then the bar differs between
   web and apps.
3. Translations of the texts checked by native speakers where Marc does not cover the language.
4. Public copy that lists what the app does and leaves “Lesen” out: the page descriptions for search and sharing,
   About, For professionals, and the column beside every screen but the start page. A change needs Marc's approval.

## 11. Deliberately not built

- No translation, no summary, no own AI explanation, no API or backend. What an explanation inside the app would need:
  `docs/ai-providers.md`.
- No correction of recognised words by a dictionary: it could turn a wrong number into a plausible one.
- No history of read texts and no saving.
- No automatic reading, no automatic language detection.
- No PDF or multi-page documents.
