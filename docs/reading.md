# “Read” (“Lesen”): preview experiment

Status 31.12.2026: built for the preview only, behind a build flag. Not released, not in production, not in the native
apps. Marc decides after trying it on devices whether and how it goes on.

“Read” lets a person photograph a text, choose a photo or paste a text. The app shows the text large, in paragraphs, and
reads single paragraphs or all of it aloud with the voice of the app. The original photo can be looked at, the text can be
corrected, and “Einfacher erklären” hands the text to ChatGPT, only on an explicit tap. Text is never changed, translated
or summarised by the app.

## 1. Isolation

The experiment exists only in a build made with `PUBLIC_TFW_READING_EXPERIMENT=1`.

| Build | Command | Experiment |
|---|---|---|
| Production | `npm run build`, upload from `README.md` | absent |
| Native apps | `npm run native:web` | absent, also if the flag is set by mistake |
| Test build | `npm run build:read` → `dist-read` | present |
| Preview | `PUBLIC_TFW_READING_EXPERIMENT=1 npm run preview:upload` | present |

- `src/lib/reading-experiment.ts` holds the flag (`READING`), the two addresses and the symbol. The pages are not part of
  `PAGE_KEYS` or `pfade` in `src/lib/app.ts`: everything listed there is built, kept offline and counted in every build.
- The route is `src/experiments/read.astro`, outside `src/pages`: only a flagged build adds it (`injectRoute` in
  `scripts/lib/reading-models.mjs`). A route file under `src/pages` is part of every build; it changed how the styles of
  all pages are divided and made every production page 3 kB larger, without a page of its own. Its pages are `noindex`
  and stay out of the sitemap (`seo.config.mjs`).
- The bar with four entries, the help row, the sentence in the desktop column and the two offline pages are each behind
  `READING`. The styles of the bar are in `src/styles/reading-dock.css`, which only a flagged build puts into the page.
- `src/lib/client/app.ts` writes the condition out instead of importing it, so the bundler drops the page script from
  other builds.
- The recognition models are not in the repository and not in `public/`. `scripts/lib/reading-models.mjs` puts them into
  the output of a flagged build only (`astro.config.mjs`).
- A flagged build names the experiment in `build.json` (`experiments: ['reading']`). `scripts/deploy-check.mjs` refuses to
  upload such a build to production, and `scripts/lib/native-validation.mjs` refuses it in an app package, together with
  any `read-models/`, `read/` page or `.wasm` file.
- `src/lib/__tests__/reading-isolation.test.ts` checks the built folders: `dist` and `dist-native` have no page, script,
  style, model or mark of the experiment and keep the approved bar; `dist-read` has all of it.

The experiment pages are not counted by the statistics: their paths are not in the allow-list of
`src/lib/umami-track.ts`.

## 2. Parts

| File | Purpose |
|---|---|
| `src/lib/reading.ts` | Pure functions: paragraphs from typed text and from recognised lines, pieces for the voice |
| `src/lib/reading-texts.ts` | All texts in 13 languages, the help page and the request for ChatGPT |
| `src/components/app/ReadPage.astro`, `ReadHelpPage.astro` | The page and its help page |
| `src/lib/client/read.ts` | The page's behaviour: views, photo, speech, correction, hand-over, back steps |
| `src/lib/client/read-ocr.ts` | Fetches and keeps the recognition files, runs one worker per picture |
| `src/lib/client/read-ocr-worker.ts` | The recognition itself |
| `src/data/reading-models.json` | The models, pinned by checksum |
| `scripts/lib/reading-models.mjs`, `scripts/reading-build.mjs` | Models into the build; the test build |
| `e2e/read/` | Browser tests against `dist-read`, with synthetic pictures in `fixtures/` |

Picture and text live in memory only. Leaving the page, the back step to the start and a new photo drop them. Nothing of
them is written to storage, history, the address, logs, statistics or backups; only the chosen language of the text is
remembered for the open tab. The clipboard is read only on “Einfügen”. Text is put on the screen with `textContent`.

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
  Nothing is read without a tap. The paragraph being read is marked; a second tap stops.
- A language without a voice on the device: the text stays, the listen buttons go, a note says why.
- “Einfacher erklären” opens a sheet that says what will happen. Its button is a real link to `https://chatgpt.com/`;
  the same tap copies the request and the text. Nothing is put into the address, and the answer does not come back into
  the app. The request is written in the language of the text and asks to keep names, numbers, dates, times and negations.

## 6. The bar with four entries

Order in the experiment: Schreiben, Zeichnen, Lesen, Einstellungen. The approved order of production (Schreiben,
Einstellungen, Zeichnen) moves two learned places; this is approved for the preview only and needs Marc's decision before
production.

Four words do not fit one row on every phone at 17 px. The entries are two pairs; where the row is too narrow, the second
pair as a whole moves below the first. Letters and tap targets keep their size, no entry stands alone. Measured in
headless Chromium: two rows only for German, Ukrainian and Russian at 320 px and for Ukrainian up to 390 px; one row
everywhere else. `e2e/read/dock.e2e.ts` checks order, one line per word, 17 px and 44 px targets in all 13 languages at
320, 360, 390 and 430 px.

## 7. Editorial surfaces

Behind the flag: the help page “Lesen” with its row in the help overview, and one sentence in the desktop column.
Unchanged on purpose: About, For professionals, the privacy pages, the landing pages and the help for “Schreiben”.

## 8. Tests

- `npm run build:read`, then `npm run test:e2e:read`: 46 browser tests (bar, typed text, speech, correction, hand-over,
  privacy, and the real recognition on seven synthetic pictures including offline, cancelling, a damaged download and a
  failed first download).
- `npm run test`: `reading.test.ts` (structure, speech pieces, texts of all 13 languages) and
  `reading-isolation.test.ts`.
- `npm run verify` and CI build the test variant and run its browser tests. CI keeps the models in a cache.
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

## 10. Before production

1. Device tests from section 9, and feedback from people with aphasia and therapists.
2. Marc's decision on the bar: order, four entries, and whether “Lesen” replaces or joins an entry.
3. Privacy pages (de, fr and the others): local recognition, the model download from the app's own server, the hand-over
   to ChatGPT.
4. Glossary entry and symbol for “Lesen” in `AGENTS.md` and `src/lib/terms.ts`.
5. Move the pages into `PAGE_KEYS`/`pfade`, remove the flag, add the pages to the statistics allow-list, the sitemap
   rules and the offline list for good.
6. Native apps: the app check forbids WASM files today. Either lift that for this feature after measuring package size
   and memory, or use the platform's own text recognition through a plugin.
7. Translations of the texts checked by native speakers where Marc does not cover the language.
8. `CHANGELOG.md` entry under “New”.

## 11. Deliberately not built

- No translation, no summary, no own AI explanation, no API or backend.
- No correction of recognised words by a dictionary: it could turn a wrong number into a plausible one.
- No history of read texts and no saving.
- No automatic reading, no automatic language detection.
- No PDF or multi-page documents.
