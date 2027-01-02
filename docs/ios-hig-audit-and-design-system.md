# Tap for Words: UX/UI Audit and Design System after the Apple Human Interface Guidelines

**Date:** 10.12.2026  
**Goal:** A consistent, familiar standard iOS application (modeled on Apple Settings, Notes, Messages, Contacts and Reminders) that fully preserves comprehensibility and accessibility for people with aphasia.

---

**App icon (family principle):** The products of the family share the blue `#07549A` and a white, flat symbol without lettering; each has its own motif. Tap for Words: speech bubble with two text lines. Only `src/assets/brand/tapforwords-icon-master.svg` is maintained; `npm run icons` derives all formats from it. On the web (favicon, logo mark in the header) with rounded corners.

## 1. Adopted Apple Human Interface Guidelines (HIG)

| Apple reference | Adopted principles & patterns | Concrete implementation in Tap for Words |
| --- | --- | --- |
| **Designing for iOS & Layout** | Clear hierarchy through System Grouped Background, white content surfaces, safe-area respect and generous whitespace | `--tfw-canvas: #F2F2F7`, `--tfw-surface: #FFFFFF`, consistent `14px`/`16px` corner radii, safe-area padding in header, tab bar, sheets and full screen |
| **Navigation Bars** | Large titles on top-level views; borderless, blue-tinted chevron back button with the title on its own line below it on subpages; opaque surface | `.app-bar` (large title on Start/Write/Settings) and `.app-bar-below` (`ph:caret-left-bold` + label, title below) with opaque surface `--tfw-canvas`, no glass effects (project rule) |
| **Toolbars** | Opaque bottom bar with the three actions of the board: Text schreiben (Write text), Neue Kachel (New tile), Einstellungen (Settings) | `.app-actions` on `--tfw-surface` (replaces the former tab bar `.app-tab`); the header of the board shows only the name; in landscape below 500 px height the bar becomes a left rail |
| **Lists and Tables** | Inset grouped lists with fine inset dividers and subtle right-hand chevrons as disclosure indicator | `.app-list-group` (`.app-with-symbol` with inset `3.5rem` divider) in `HelpPage`, `GuidePage`, `InfoPage`, `LanguagePage`, `SoundPage`, `WritePage` (sentence starters) and `CustomTileManager`; `ph:caret-right-bold` in `Route.astro` |
| **Toggles** | Uniform iOS switch with immediate effect, exclusively inside rows | One shared switch geometry (`51×31px` track, `27×27px` white thumb with soft shadow, dimensions from `--tfw-switch-breite/-hoehe/-daumen`, accessible `--tfw-switch-on: #1E7E34`, state additionally as a dash (on) or circle (off)) in `SoundPage` and in the sentence editor (`CustomTileManager`) |
| **Segmented Controls & Selection** | Segmented control without layout shift; unambiguous checkmark or inner-border selection | `SoundPage` („Männlich“ (Male) / „Weiblich“ (Female) as `.app-gender` segmented control); `LanguagePage` (iOS checkmark list); `SeiteAnzeige`, `MyCardPage`, `FeedbackPage` (`inset box-shadow` + checkmark) |
| **Text Fields, Text Views & Write** | Calm input fields without resize handle; familiar iOS Notes/Messages input; iOS keycap keyboard | Calm textarea/inputs (`1.5px solid var(--app-line)`), uniform button hierarchy for „Zeichen löschen“ (Delete character) and „Alle löschen“ (Delete all) across all Write modes, iOS keycaps in ABC/numbers, bounded centered modal sheet for „Zeichnen“ (Draw) on tablet/desktop |
| **Sheets & Modals** | Grabber, centered title, round close button, clearly separated actions | `.app-sheet` in `CustomTileManager` and `.app-draw` in `WritePage` |
| **Typography** | System font first for a familiar iOS/macOS look | `-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Inter', system-ui, sans-serif` with offline-bundled `Inter` as fallback for Android/Windows/Linux |
| **Accessibility, Inclusion, Cognitive & Assistive Access** | Few simultaneous decisions, combination of symbol + text, high contrast (WCAG 2.2 AA), unambiguous states, Reduced Motion & Reduced Transparency | All core tokens verified at ≥ 4.5:1; no actions based on color or gestures alone; two-color `:focus-visible` ring |

---

## 2. Consolidated Design Tokens (`src/styles/global.css` & `AppLayout.astro`)

- **Surfaces:** `--tfw-canvas: #F2F2F7`, `--tfw-surface: #FFFFFF`, `--tfw-surface-secondary: #E9E9EF`
- **Typography & contrast:** `--tfw-ink: #14283D`, `--tfw-muted: #52606D` (≥ 5.7:1 on white), `--tfw-primary: #07549A`, `--tfw-primary-active: #063C70`, `--tfw-soft-blue: #E8F2FC`
- **Lines & semantics:** `--tfw-divider: rgba(60, 60, 67, 0.18)`, `--tfw-control-border: #C5CCD4`, `--tfw-switch-on: #1E7E34`, `--tfw-switch-breite/-hoehe/-daumen: 3.1875rem / 1.9375rem / 1.6875rem`, `--tfw-chevron: #8E8E93`, `--tfw-success-ink: #17663C`, `--tfw-danger-ink: #A32932`

---

## 3. Deliberate Deviations from the Apple HIG (for People with Aphasia)

1. **Significantly larger tap targets:** Central communication tiles, Yes/No/Don't-know keys, full-screen actions and list rows deliberately stay at `48px`–`100+ px` instead of just `44×44 pt`. Header buttons, Back and the call link have at least `--tap-min` (48 px); only on displays up to 700 px height and in flat landscape do paging buttons and rows tighten to 44 px.
2. **Action bar with symbol and word:** The bottom bar of the board shows every action as symbol plus word (Write text, New tile, Settings); each label names its object, so that writing a message and adding a tile are not confused; there is no active tab state.
3. **Combination of symbol and text in navigation and action buttons:** „Ordnen“ (Arrange), „Bearbeiten“ (Edit), „Fertig“ (Done), „Zurück“ (Back) and all Write actions still show understandable words together with symbols (recognition rather than recall), not standalone icons only.
4. **Mixed case instead of all caps:** Section headings use normal upper/lower case (`15px`–`17px`, `font-weight: 600`) instead of small caps (`13px uppercase`) to secure legibility for aphasia and enlarged text.
5. **No gesture-only interaction paths:** Sorting and closing functions always offer visible button alternatives to drag-and-drop or swipe gestures.
6. **Strong two-color keyboard focus ring:** A clearly visible two-color focus ring on all interactive elements, for external keyboards and switch control.

---

## 4. Checks Performed

- **Static analysis & build:** `ASTRO_TELEMETRY_DISABLED=1 npm run check` (0 errors, 0 warnings), `npm run lint` (0 errors), `ASTRO_TELEMETRY_DISABLED=1 npm run build` (all 9 language versions built).
- **Automated tests:** `npm run test` — all 12 test files / 395 tests passed (0 failed, 0 skipped).
- **Browser check (local preview server):** Checked in mobile (`390×844`), tablet (`768×1024`) and desktop (`1440×900`) across Home, Write, ABC & numbers, sentence starters, Draw, Settings, Voice and Customize tiles: 0 console errors, 0 px horizontal overflow, interactive state changes (paging, ABC input, switch, segmented control, draw modal) verified.

---

## 5. Open Checks on Real Devices and with Users

The following checks could not be conclusively replaced by the local browser emulator and are still pending on real hardware:
1. **Real iPhone / iPad (iOS Safari & installed PWA mode):** Checking hardware safe areas (Dynamic Island / Home Indicator), interplay of the native on-screen keyboard with the message field and bottom sheet, Taptic/vibration, and `backdrop-filter` rendering.
2. **Accessibility features on Apple devices:** Real test with **VoiceOver**, **Dynamic Type / Larger Text** on iOS, and **Increase Contrast / Reduce Transparency**.
3. **User testing with people with aphasia:** Checking the comprehensibility of the borderless iOS chevron back button (`‹ Zurück`), the tab bar pill and the iOS segmented control in everyday use.

---

## 6. Optimizing the Communication Surface (10.12.2026)

### Layout hierarchy & neutral answer group
- **Aphasia card first (`BoardPage.astro`, `AppLayout.astro`):** The horizontal entry „Meine Aphasiekarte“ (My aphasia card) sits directly below the page heading and above *Ja / Nein / Weiß nicht* (Yes / No / Don't know). It stays visible on all grid pages of the start view and opens without automatic speech output.
- **Neutral design of the answer group:** All three answer tiles (*Ja*, *Nein*, *Weiß nicht*) uniformly use `--app-surface` (`#FFFFFF`), `1.5px solid var(--app-line)` and `--app-ink` (`#14283D`) instead of red/green success/danger backgrounds. Distinction is through pictograms (`check`, `x`, `question`) and labels; tap feedback through `--app-blue-light`, `--app-blue` and haptics.
- **Availability on further boards:** `yesNo` is now also active on `SeiteSituation.astro` (all 6 everyday situations), `SeiteGespraechOrdner.astro` (*Thema* (Topic), *Wie sehr?* (How much?), *Nachfragen* (Follow-up questions)) and `SeiteGespraech.astro` (hidden in sort mode), while management, settings, information and input pages stay free of it.

### Privacy-preserving usage analysis (Umami concept, without extending tracking)
The existing event `sprechhilfe-gross` (`{ seite, quelle, app }`) already allows relative shares to be evaluated by function group (`quelle` from `data-app-area`), without ever transmitting spoken sentences, names, photos or health data:
- **Answer group:** `quelle = 'antwort'`
- **Basic needs:** `quelle = 'dringend'`
- **Conversation control & tools:** `quelle = 'gespraechshilfe' | 'es-geht-um' | 'skala'`
- **Situation-related communication:** `quelle = 'zuhause' | 'station' | 'arzt' | 'amt' | 'einkauf' | 'unterwegs'`
- **Own messages:** `quelle = 'eigene' | 'foto' | 'geschrieben' | 'satzanfang'`
- **Aphasia card:** `quelle = 'gegenueber'` as well as `sprechhilfe-karte-anruf` (emergency contact tips) and `sprechhilfe-karte-angepasst`.

### Qualitative user test (concept for the evaluation with affected people)
- **Tasks:** (1) Show the aphasia card to the other person, (2) respond to a follow-up question with *Ja / Nein / Weiß nicht* (both on Start and inside *Arzt* (Doctor)), (3) trigger a direct statement on page 1 or 2, (4) switch to a topic area and return via *Zurück* (Back).
### Criteria & architecture status (updated 10.12.2026)
- **Criteria:** Time to the correct choice, operating errors, independence, one-handed reachability, perceived cognitive effort and personal preference (neutral vs. colored answer tiles, position of the aphasia card). Low usage frequency of individual functions alone does not justify removal.

---

## 7. Simplifying the Information Architecture & Data Model (10.12.2026)

- **Start (personal communication board):** Shows only the aphasia card, *Ja / Nein / Weiß nicht* and direct communication statements (by default 2×6 tiles from `DEFAULT_START_IDS`). No folder, topic or tool tiles and no navigation arrows on Start.
- **Central statement library (`src/lib/library.ts`):** All 65 regular statements have stable, language-independent IDs and are assigned to 10 filter categories. *Kacheln anpassen → Weitere Aussagen auswählen* (Customize tiles → Choose more statements), *Mehr sagen → Weitere Aussagen* (Say more → More statements) and the 6 everyday situations all draw on the same inventory.
- **Mehr sagen (Say more) (`WritePage.astro`):** Bundles *Weitere Aussagen* (library + sentence starters), *Selbst schreiben* (Write yourself), *Kommunikationshilfen* (Communication aids: *Thema*, *Wie sehr?*, *Nachfragen*), *Zuletzt verwendet* (Recently used) and the optional, flat access to the 6 everyday situations.
- **One place for the way out (as of 16.12.2026):** Pages show „Zurück“ and sheets show „Schließen“ at the top left, both as `.app-back` with symbol and word. The title stands on its own line below, left-aligned, 22 px (24 px on tablets), on every page and sheet, however short it is (Marc, 26.12.2026): beside the button, long titles did not fit and jumped to a second line, so the place changed from page to page. Only phones in landscape show every title centred beside the button, because height is scarce there. „Zurück“ leads to the previous page, „Schließen“ ends a sheet above the same page. Deliberate exception: the large view keeps „Zurück“ as a wide button at the bottom, within thumb reach.
- **Editing in the large view (as of 16.12.2026):** The board is the only place for tiles, and there is no edit mode. Tapping a tile speaks it and shows it large; „Bearbeiten“ in the top corner of that view (`[data-app-large-edit]`, far from „Zurück“, last in the focus order) opens the sheet „Satz bearbeiten“: built-in tiles can be hidden (undo bar), your own can be deleted after a confirmation inside the sheet (undo bar). The large view of the aphasia card shows the same „Bearbeiten“ as a link to the card form (`[data-app-large-card-edit]`); „Zurück“ there returns to where the person came from. *Ja / Nein / Weiß nicht* do not offer it. Hidden built-in tiles come back through „Ausgeblendete Kacheln“ in *Einstellungen*, a row that appears only when there are any; it links to `#ausgeblendete-kacheln` on the board. The former address `#bearbeiten` opens the normal board. „Neue Kachel“ opens the add sheet (`#aussagen-hinzufuegen`); on success the sheet closes, the new tile is highlighted (`.app-new-there`) and focused, and the status „Hinzugefügt.“ stays until the next tap or page turn. Order is stored once under the key `tafel` of the order object; `start` and `phrases` stay untouched in the storage and are read only when `tafel` is missing (`buildBoard()` in `src/lib/board.ts`). Pages (revised 21.12.2026): one order for built-in and own tiles, filled page by page; a new tile is appended at the end. *Write* saves its text through `saveNewSentence()` and the board opens on the page of the new tile. This supersedes the descriptions of *Worte* and *Meine Sätze* below.
- **Configuration and communication separated (superseded, see above, and arranging again in 1.2.0, see section 20):** Active communication pages (*Start*, *Situationen*, *Gesprächshilfen*) no longer contain *Ordnen* (Arrange) buttons; your own phrases are created and managed only under *Worte* (via *Meine Sätze* next to *Sätze*); *Back* returns to *Worte*. *Einstellungen* has six entries: Voice, Language, Edit my card, My data, About Tap for Words, and (browser only) Add app.

---

## 8. Consistent Simplification: Home | Phrases | Settings (10.12.2026)

- **Three clear areas (`Home | Phrases | Settings`):** Replaces *Say more* in all 9 language versions with the unambiguous list symbol (`ph:list-bullets-bold` / `ph:list-bullets-fill`). The first two tabs are immediate communication surfaces, the third serves configuration only.
- **Direct statement list instead of intermediate menus (`WritePage.astro`, `write.ts`):** *Say more* and *Communication tools* are dropped. *Phrases* opens the complete statement library directly (107 statements incl. *Topic*, visual *How much?* circles and 33 deduplicated sentence templates) with synchronized Home order at the start of the list, pictogram on the left, the spoken sentence alone and a speaker symbol on the right, and a pinned *Write a message* entry above the tab bar.
- **Streamlined *Customize Home* (`CustomTileManager.astro`) & list migration:** *Tiles or list* is dropped from the regular settings; the actions follow the hierarchy *+ Choose phrases* (primary), *Add your own phrase*, *Change order* and *My Home phrases*. Existing list users (`VIEW = 'liste'`) start compatibly in *Phrases*, including the aphasia card banner above *Ja / Nein / Weiß nicht*.


## 9. Managing the Personal Home Page (10.12.2026)

- **One list.** The management view shows the visible tiles in their Home order and groups them by six tiles per grid page. Arrows move an entry by one position at a time. Focus stays on the moved entry. Screen readers receive the new visible position. Removing and restoring change the Home assignment. The last tile may be removed.
- **Selection.** „Aussagen hinzufügen“ (Add statements) is a full-screen view in the existing board document. A dedicated URL fragment state preserves direct access and offline reachability without adding a physical page per language to the cache. The editor for removed own sentences and photos opens from the selection. Home membership is preserved when editing.
- **Storage.** The central library and the existing local storage formats remain authoritative. A removed statement keeps its content and identifier. Undo uses the previous order. Adding again via plus appends the entry at the end. Service worker versions were raised for all nine languages.
- **Verification.** Check, lint, build of all nine languages and 433 tests. Mobile browser check at 390 × 844 with seven acceptance screenshots. Additionally 320 px and 150 percent font size, sorting across page boundaries with focus check, library search, editing and resuming personal sentences, existing photo from IndexedDB, and offline navigation. The automated tests cover older backup formats.
- **User tests.** On real iOS with VoiceOver, large text and one-handed use, check whether Remove and Undo are quickly findable and whether Plus and Edit are reliably distinguished for personal statements. The local browser check uses Chromium.

The interaction follows the [Apple Human Interface Guidelines](https://developer.apple.com/design/human-interface-guidelines/) and [WCAG 2.2, Success Criterion 2.5.7](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html).

## Personal Statements

The short statement list uses a separate sequence of statement IDs in the existing order. An empty entry denotes a deliberately empty list. On first load with a previous list preference, the application adopts the Home order. Later changes to Home do not change the order of the short list.


## 10. Visual Polish of the Statement Management

In the initial state, the dynamic entries lacked the class `app-row`. As a result, the layout and divider rules intended for this class had no effect. In the mobile browser, the first row button took up around 194 px of 351 px. Further causes were the intrinsic text width, `object-fit: cover` for pictograms and a separately rendered Remove action with a misleading Home label.

Management and selection use the same row structure. Explicitly global descendants under the Astro component root capture the elements generated by the client. The flexible text container wraps; image and pencil have fixed columns. Measured at 390 px: full row width of 366 px, identical pencil position and a 1 px divider between statements. `contain` preserves the complete pictograms.

The sentence editor preserves dialog semantics and uses the full visible height on smartphones. The image row opens the existing selection. The switch controls the visibility of the tile fields. Assignment and removal from the collection are separate actions. Sorting uses the existing Sortable helper. A native field for the numbered target position provides a keyboard and tap alternative. Both lists keep their own orders in the existing storage format. The service worker versions of the nine languages were raised. [Apple HIG on lists](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables) · [WCAG 2.2 on dragging movements](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html)

Mobile Chromium run at 390 and 320 px. German was checked fresh and with a test photo. English was checked visually, French and Polish additionally at 150 percent font size. A horizontal overflow of the French editor footer was fixed with a bounded grid column and rechecked. Checked were the editor confirmation prompt, image change, listening as a control, Home switch, removing and undo, sort handle and target position, template search and the write access. Backup and restore with a test photo as well as offline reload with photo and full screen were successful. Audio output, real iOS keyboard and VoiceOver remain open for the device test.

---

## 7. Information Pages in the App (11.12.2026)

“Über die App” (About the app), „Forschung & Gestaltung“ (Research & Design) and the professional contact live in the app frame under `/help/` and draw on the same data as the website. New pattern: the expandable row (`content/Disclosure.astro`, native `<details>`, row height ≥ 56 px, visible focus). It applies only to information pages; the communication surface stays free of accordions.

## 11. Alignment with HIG and Project Rules (11.12.2026)

Navigation bar, tab bar and sheet background are opaque without glass effect; this replaces the frosted-glass statements of earlier sections. The tab bar label is larger; Back, header buttons and the call link have at least 48 px. Both switches share one geometry and also show the state as a shape. Links opening in a new window carry a symbol and a read-aloud hint. The first-start notice is a dark-backed notice (text color as surface, white text) with a white „Verstanden“ (Understood) button; the example tile carries a static border without pulse. Still open are the check on real Apple devices (Safari, installed PWA, VoiceOver, large text, increased contrast), a user test on the switch shapes and the color tokens of the website and desktop components.

## 12. Find a Word (external word search)

**Purpose:** Anyone who is missing a word describes it under „Worte“ (Words) (`#wort-finden`, second tool tile next to „Schreiben“ (Write), both light blue like the aphasia card, above the list) and with one tap opens an external AI service that suggests at most three words. No function of the speech aid depends on it.

**Configuration:** `src/lib/ai.ts` is the single source for activation, provider name, operator, privacy URL and the construction of the target URL, for “Wort finden” and for every other AI use (`docs/ai-providers.md`, since 31.12.2026). `src/lib/word-provider.ts` hands the same values to the pages of “Wort finden” and defines nothing. All texts carry the placeholders `{anbieter}` and `{betreiber}`; the prompt per language is in `texts/*` (`schreibseite.wortFinden.prompt`), the pure logic in `src/lib/find-word.ts`.

**Switching providers:** add the service to `AI_PROVIDERS` and name it in `AI_CHOICE['word-finding']` (`docs/ai-providers.md`, section 2). **Switching off:** `active: false` there; entry point, sub-view, help page, settings entry, all mentions (guide, About, Research) and the privacy section are dropped, `#wort-finden` shows the sentence list. Both take effect only after a new build and release (no remote switch).

**Help page and mentions:** The help page `/help/find-word/` (`FindWordPage.astro`) is a subpage under *About Tap for Words* (title “Help with ‘Find a word’”: hints and the provider’s privacy link), not an expander. All new texts (page, guide, About, Research) are in `src/lib/word-pages.ts` in nine languages with the placeholder `{anbieter}`; the switch `WORD_FIND_ACTIVE` in `word-provider.ts` controls them together. Statistics: five events `sprechhilfe-wort-*`, see `docs/product-analytics.md`.

**Backlinks (`ruecklinks`):** The prompt `promptWithReturnLinks` asks the provider to output each word as a Markdown link to `{Origin}{pfade.schreiben}#wort=<Wort>` (origin from `Astro.site`, never localhost). The fragment stays invisible to our own server when called. `readWordReturnLink()` (pure, in `find-word.ts`) decodes exactly once, normalizes to NFC and allows only letters, spaces, hyphen and apostrophe up to `WORD_MAX_LENGTH`; everything else (HTML, URLs, control characters, double encoding, excess length) yields `null` and the word search with a notice. A valid word is removed from the address immediately via `replaceState` (`#wort-gefunden`), lives only in a variable and is never read aloud or saved automatically. Saving uses `saveNewSentence()` like the quick add; new entries appear at the top of „Worte“. Because the backlink often opens a second tab, every change first re-reads the stored inventory (`observeInventory()`). „Zurück“ (Back) leads from the word card to „Worte“. `adjustWordSize()` shrinks long words down to 1.5 rem, only below that is hyphenation applied. The provider does not necessarily follow the instruction; the word search also works without links.

**`aktiv` and `ruecklinks`:** `aktiv: false` removes everything and cleans up incoming `#wort=` fragments. `aktiv: true, ruecklinks: false` uses the old prompt without a link request and hides the help sentence and settings notes; previously generated links stay readable. Both need a new build.

**Temporary chat (`temporaryChat`):** Currently off. `temporary-chat=true` is ChatGPT-specific and was tested: Without an account (incognito), ChatGPT then no longer answers the request immediately, while it does without the parameter. That is why `urlCreate()` does not set it, and `temporaryChat: false` hides the notice in settings and privacy pages. To switch it back on: add `url.searchParams.set('temporary-chat', 'true');` before `q` and set `temporaryChat: true`. Whether ChatGPT activates the mode would not be guaranteed; there is no second attempt with a regular chat.

**Dependency:** The handover uses the provider's URL parameter `?q=`, which can change at any time or require a login/confirmation. That is not guaranteed.

**Privacy limits:** The description is part of the external URL (browser history, provider); encoding is not encryption. It is stored nowhere (not in the draft, not in storage, analytics, hash or history state) and is discarded when leaving the sub-view. There is no contact with the provider before the tap (no preconnect/prefetch, CSP unchanged, the external address appears only in the tap handler).

**Manually check after a provider change:** the five test descriptions (hair dry, bread hot brown, round time, wine open, rain dry) on iPhone Safari, Android Chrome and installed PWA, with and without login, with a cookie prompt, with the provider app installed and the return to Tap for Words; furthermore whether the provider generates the backlinks (umlauts, fragment is preserved, return path without login, installed PWA), whether the temporary mode takes effect, privacy pages and provider link.

**Structure of „Worte“ (as of 15.12.2026; since 16.12.2026 „Schreiben“ opens directly on the writing view, the list and the tool tiles are gone and „Wort finden“ is a button below the writing field):** Header, then a grid row with the tool tiles „Schreiben“ and „Wort finden“ (Find a word) (`auto-fit`, at least 8 rem per column: with large text or a very narrow device one column, without „Wort finden“ „Schreiben“ fills the width), below it the scrollable list. The heading row of the list has one link, „Meine Sätze“ (My phrases), to add and edit your own phrases; the header has no button of its own. Symbol above the label, no arrow, surface and border like `.app-idcard-banner`. Yes, No and Don't know appear only on Start; all pages that use `WritePage` (Worte, Gespräch (Conversation), Themen (Topics), Situationen (Situations)) carry no answer row.

## 13. Find a Word directly in the App (word search, switched off)

**What is allowed:** research, model comparisons, technical tests and isolated experiments, also in the preview. Switching it on in production is a deliberate release decision by Marc. Since 31.12.2026 `WORD_SEARCH_INTERN.active` follows `AI_CHOICE['word-finding']` in `src/lib/ai.ts`, which stays on the hand-over ([ai-providers.md](ai-providers.md)).

**As of 15.12.2026:** Switch in the repo set to `false`, none of this is live; the ChatGPT handover runs online. Deliberately deferred until device testing and feedback show that the detour via ChatGPT is a problem. Workers plan is Paid (expires on 27.12.2026); overage beyond 10,000 neurons per day would be billed. To switch on: set the switch to `true`, adjust the guard test, changelog entry (suggestion below), build, deploy.

**Flow:** `src/lib/client/word-internal.ts` (POST `{sprache, beschreibung}`, 10 s timeout, late responses discarded, words only via `textContent`). Tapping a word opens the existing word card (read aloud, „Wort speichern“ (Save word)); Back leads to the same list, „Anderes Wort suchen“ (Search another word) and a changed description clear it. Nothing is spoken or saved automatically.

**Server:** The prompt is created only there (`src/lib/word-prompt.ts`, a test keeps the templates identical to `schreibseite.wortFinden.prompt`). Order of checks: switch (404), origin (403), body up to 2 KB, JSON, language, description (400), binding `AI` (503). Response `{woerter}` with `no-store`; model, quota and timeout errors yield 503 without content, the log contains only the error type. Description and words are never logged or passed to statistics.

**Model:** `@cf/google/gemma-4-26b-a4b-it` via Workers AI (binding `AI` in `wrangler.jsonc`), with `chat_template_kwargs.enable_thinking: false`; without this switch the model spends all tokens on thinking steps and returns nothing. Model test of 15.12.2026 (10 invented descriptions per language, hit among the first three): de 9, en 9, fr 9, es 9, it 9, nl 9, pt 9, pl 8, sv 7. Around 1.3 neurons per search, so roughly 7,500 searches per day within the free quota (10,000 neurons, reset 00:00 UTC), 1 to 2 s. Mistral Small 3.1 scored 8 in Swedish but costs three times as much. Keyword cases („Küche, Brot, heiß, braun“ (kitchen, bread, hot, brown)) failed with all models. Qwen3 30B has been shut down since 20.11.2026: Cloudflare removes models from the offering, so check the model regularly. The cases are in `evals/word-finding.json`.

**Limits:** On the Free plan an empty quota ends in an error instead of a bill; on Workers Paid overage is billed (Marc's account: Paid until 27.12.2026, then Free if not renewed; estimate: around 0.0014 cents per search above the daily quota, so about $1.40 per 100,000 searches). The origin check can be forged. The model identifier ends in `-external` in the API; whether processing stays at Cloudflare is not documented. Processing in the EU is claimed nowhere.

**Switch-on checklist (Marc only):**
- [x] Workers plan checked: Paid until 27.12.2026 (see Limits). Rate-limiting rule for `/api/wort` has been active since 15.12.2026 (zone tapforwords.app, 5 requests per 10 s per IP and data center, block for 10 s, rule ID 3eb86031531d40578119efb19c49fc67). The function accepts only the origins tapforwords.app, www.tapforwords.app and localhost
- [ ] Hit rate per language accepted (Swedish 7 of 10 is below the threshold of 8)
- [ ] Legal aspects assessed: own responsibility, possible health relation, data processing agreement with Cloudflare, intended purpose (MDR); then review privacy texts (Help, de/en/fr)
- [ ] Tested on iPhone and Android, also as installed app; check the storage location after the ChatGPT backlink (Safari and installed app presumably have separate storage on iOS)
- [ ] Tried with at least one person with aphasia
- [ ] Texts in `word-pages.ts` name the provider only as a placeholder; check whether they fit the internal search. Statistics: errors of the own service (service unreachable, no word) and the choice of a suggestion are not captured and would need to be added
- [ ] `AI_CHOICE['word-finding']` in `src/lib/ai.ts` to `{ active: true, provider: 'workersAi', handover: 'api', fallback: { provider: 'chatgpt', handover: 'url' } }` (this sets `WORD_SEARCH_INTERN.active`), deliberately adjust the guard tests (`find-word.test.ts`, „ist im Repo ausgeschaltet“ (is switched off in the repo), and `ai.test.ts`), build, `wrangler pages deploy`
- [ ] Workers plan is Free on the day of switching on, so that a used-up day ends in an error and not in a bill (`cost: 'free-allowance'` in `src/lib/ai.ts`)
- [ ] `CHANGELOG.md` under `## [Unreleased]`, suggestion: German „**Neu:** Wort finden zeigt bis zu drei Wörter jetzt direkt in der App, ohne Wechsel zu einem anderen Dienst.“ / English „**New:** Find a word now shows up to three words right inside the app, with no switch to another service.“

## 14. Information Architecture: About vs. For Professionals (15.12.2026)

People with aphasia and professionals use the same app with separate information paths. *For professionals* sits under *About the app* (regular row, no badge, no mode).

- **Positioning** (Marc, 26.12.2026), four levels, said in full on *About* and nowhere repeated as a slogan:

| Level | Sentence |
| --- | --- |
| Purpose | Everyone deserves to be heard. |
| Product | A simple communication aid for adults with aphasia. |
| Approach | Designed for independence. Informed by research. |
| Access | Free. No ads. No sign-up. |

- **Audiences.** The product, the board and *About* speak to people with aphasia. *For professionals* speaks to speech and language therapists, researchers, associations and informed relatives, and may be longer. *Story and purpose* and *Give feedback* are for everyone.
- **Simplicity is a decision, not a lack.** Say what was left out for whom (steps, accounts, demands), never apologise for it.
- **Informed by research is not clinically effective.** Research explains single design decisions. The app itself has not been evaluated in a clinical study, and the pages say so. Never: evidence-based, clinically proven or validated, improves recovery, recommended by experts, developed with researchers or together with people with aphasia, logos of associations.
- **Editorial rules for all languages:** one statement per paragraph, short paragraphs, no nested lists, no dashes as a style device, no pathos. Adults are addressed as adults. No artificial company “we”: “the project” or the app is the subject, except in the title *Our story and purpose*. Translate the meaning, not the words, and use the AAC term of the country.
- **About** (`InfoPage.astro`): purpose as `h2`, product, approach (quiet), access (bold), then two groups without headings and the version with the app update (section 36). First group, the project: Our story and purpose, For professionals, Give feedback, Recommend the app (a button: shares the public address, copies it where sharing is missing). Second group, technical and legal: Technology and privacy, Privacy policy, Legal notice. Below the version one quiet line names the developer and his role (Marc, 01.01.2027). No accordions, no hero, no button except recommending and those of the app update.
- **Titles** (Marc, 26.12.2026): every page is called exactly what its row says (one exception, Marc’s wording: the English story says “Share your feedback”, the page “Give feedback”), and levels below the settings do not repeat the product name. The browser tab keeps “Tap for Words”.
- **Our story and purpose** (`StoryPage.astro`): four sections with two sentences each (everyday life, personal beginning, simple by design, learning and improving), then two rows: the feedback, and the profile of the maker as an external link (`note` in `Route.astro`: the name). The texts are in `story-texts.ts`, which the website page uses too; German, English and French are Marc's wording. The personal story explains why the project exists; it is never evidence of an effect. Marc had a stroke, not aphasia. No biography, no medical details. The page does not link the Schlaganfall-Navigator, in no language: it is another project, and whoever wants to know more finds it through the maker's profile.
- **For professionals**: one page with six sections and two pages below it. The texts are in `professional-texts.ts`; English is Marc's wording.

| Page | Address | Content |
| --- | --- | --- |
| For professionals | `professionals` | Intended use, design principles, research foundations, evaluation and limitations, resources, professional exchange. The rows stand in the section they belong to |
| Design and evidence | `research` | Five design decisions, one sentence each, and exactly one link: to the scientific documentation |
| Get in touch | `contact` | Topics of interest and the contact form. The notice on patient data stands above the form, so that it is read before typing |

- **In the app no studies, figures, seals or effects**; clinical effectiveness is only named to say that it has not been shown. The scientific documentation is the research page of the website (`/<language>/background/`): all sources, what suits the app and what does not, open questions. Its bibliography keeps apart research on aphasia and communication, on single design principles and on digital tools and communication aids (`studiesByKind` in `about.ts`); an evaluation of the app itself would be the fourth group and does not exist. It is stored for offline use; the store apps open it in the browser.
- **Former pages** (`science`, `scope`, `origin`, and since 30.12.2026 `guide-arrange`, which shows “My Home”) keep their addresses and show the page that took over their content: Design and evidence, For professionals, the story. No redirect, because it would work neither offline nor in the store apps. The anchors `#uh-first-use`, `#uh-word-finding` and `#uh-aphasia-card` remain.
- Text pages share `ArticlePage.astro` (section 31). Labels of the rows live in `AboutAppTexts.nav`.
- **The website is not a mirror of the app** (Marc, 27.12.2026; replaces the word-for-word rule of 26.12.2026, which had turned the website into documentation). Both share facts, terminology, positioning and evidence, but the website says them in fewer words. Its short copy is in `public-texts.ts`; English is Marc's wording, the other languages say the same in their own words. The full texts keep their sources and stand in closed sections (`SiteDisclosure.astro`). Rules: `AGENTS.md`, “Help, website and marketing”.

| Page | Visible, in this order | Closed sections | Visible words, English |
| --- | --- | --- | --- |
| `/`, column beside the phone | Headline, what it is and for whom, what to do (points at the app), writing and drawing, adapting tiles and topics, access, QR code with link, three rows (topics, drawing, aphasia card), one link for professionals | None | 120 at most |
| `/about/` | Purpose as the largest heading, whom it helps, examples, three things one can do (speak, express yourself, make it yours), access, personal beginning with a link to the maker, the closed sections | All features; technology and privacy; families and associations; story and purpose | 200 at most |
| `/background/` | What it is, with the AAC term of the country, and what it complements, intended use beside limitations, five design decisions in concrete words with the link to the scientific documentation below them, resources as links, state of the evidence, collaboration | Design decisions and evidence; picture studies; guidelines; use, evaluation and open questions; sources | 300 at most |

- **The hint with the arrow names the next step of the open screen** (27.12.2026): the selection of boards has its own, and “Find a word” takes the label of its field. A found word has none; the space stays.
- **Only the start page introduces the product** (Marc, 27.12.2026): its column has its own texts (`home` in `public-texts.ts`). Writing, drawing, card, boards and settings keep the column that fits them (`tryIt`). Since the introduction (section 49) explains how the app is used, the column says what one can do in two sentences: write, draw or have texts read aloud (`withReading`, without “Lesen” `capabilities[0]`), and adapt tiles and topics (02.01.2027). The address beside “Copy link” is no link there and no longer looks like one. The QR code is 7 rem there and the spacing below the texts is tighter, which makes room for the box of a partner (`docs/partners/profiles.md`).
- **The first screen** says what the product is, for whom, and what to do next. It does not have to hold the whole page. Each page has its own purpose, and says what one can do in concrete verbs. A new feature is no reason for new copy.
- **Responsive:** the column exists only in the desktop frame. At 1280 × 720, in all languages and without scrolling: beside the phone everything down to the QR code, on `/about/` everything down to the access line, on `/background/` both frames with all limitations; on both the button to the app in the header. On phones both pages keep the same order in one column. All three pages share one width with the header, so nothing jumps when changing between them.
- **One way into the app** (Marc, 30.12.2026): the button “Try it” at the right end of the header, after product name, *About*, *For professionals* and language. No second button in the text, nothing sticky besides the header. Beside the board it moves the focus there (section 49). Beside the app itself it is outlined on light blue and carries `aria-current`, so it reads as “you are here”. The product name still leads to the app. On narrow screens the button stands beside the two links in the second row.
- **Layout** follows Marc's three mockups (27.12.2026), which set hierarchy and density, not pixels; the phone in them is a placeholder and never a reason to change the app.
- **Disclosure:** native `<details>` with a chevron, closed at first and never nested, so the text is in the page without script and can be indexed. Addresses with an anchor open the section they point into; printing opens all. No study, source, figure or qualification is removed for brevity. That the app is no therapy tool, has not been evaluated in a clinical study and is not for emergencies, medical decisions or consent is always visible.
- **Tests:** budgets, closed sections, visible limitations and reachable details in `info-pages.test.ts`, evidence in `sources.test.ts`, behaviour in `public-pages.e2e.ts`.

- Back navigation: Design and evidence, Get in touch → *For professionals* → *About* → Settings; Technology and privacy, Our story and purpose, Give feedback → About; Licences → Technology and privacy. Pages that also belong elsewhere lead back to where they were opened (`zurueckAuch`): feedback to the story; printing boards, the aphasia card and the page for families to *For professionals*.
- **Technology and privacy** says what works offline, what is stored where, that deleting the app or the browser data can delete it, how to back it up, what goes to external services and, except in the store apps, that the website keeps usage statistics. It is an overview; the binding text is the privacy policy. Its row stands only one level up, in “About the app”: the same destination is not offered again on the page below (Marc, 26.12.2026).

## 15. Help where it is needed (16.12.2026)

There is no separate help section: it repeated what the screens already show. Sound help is reached from *Voice* (“No sound?”, outside the voice block so it stays visible without an installed voice; back returns to *Voice*), help with “Find a word” sits under *About*, and adding the app to the Home Screen is a row under *About* that is hidden in the installed app. “Find a word” help stays under *About*: the flow itself has no place that leads back into the typed description. The former routes `how-to` and `how-it-works` redirect to Settings and to the start page.

## 16. Settings and My data (15.12.2026)

- **Settings** (`HelpPage.astro`; groups replaced on 27.12.2026, section 37): five entries in two white groups without visible headings (the group names stay as `aria-label` for screen readers). First group: Voice, Language, Appearance (current values right-aligned). Second group: My data, About Tap for Words. Nothing that is already reachable elsewhere is listed (21.12.2026): the aphasia card opens from the board, where “Edit” in the large card leads to the card page (edit, lock screen, print); *Adjust tiles* and hidden tiles are on the board; Add app is under *About*.
- **Voice** (`SoundPage.astro`, as of 16.12.2026): selection list with a check mark like *Language*, one tap switches the voice and speaks the sample (no separate button). Then *Speak more slowly*, then *More voices* and *No sound?*. The check mark follows the gender even when a voice of the device speaks, because on iPhone and Mac “Male” often means a device voice; its name is then shown next to *More voices*. The download for personal phrases is at the top of *More voices* (`ChooseVoicePage.astro`). Since 30.12.2026 *More voices* lists only the voices of the device, a sentence below the choice says when own words need another voice, and the choice is hidden where the device can speak with one gender only (`speech-audio.md`, “One voice for everything”).
- **My data** (`BackupPage.astro`, route `backup`): one sentence about local storage, one group with *Back up data* and *Restore data* (real buttons, no chevron because they act immediately) and a separate row *Reset*. The note about what restoring does (`sicherung.ladenText`) appears when the row is tapped, before the file picker opens; the result message after saving or restoring is unchanged.
- **Deleting my data** also removes changes to built-in tiles; they show their original text again.
- **Restoring Home.** The file only decides about the tiles it knows. Tiles that exist only on this device keep their place, and stay hidden or shown as the person left them.
- **Reset** (`ResetPage.astro`, route `reset`, back to My data): the existing “delete own data” action with its confirmation (*Keep* is the main button, a short lock against double taps) and the existing result message. Nothing destructive happens on opening the page.
- Labels: `data-texts.ts` (nine languages).

## 17. Removed pages (16.12.2026)

Removed: conversation, ask, topic, how-much, the six place pages, print templates, display (tiles/list) and the poster page. None was reachable in the app, or each duplicated “Words”. Their addresses redirect (301) to “Words”, Settings or Home in all nine languages. The place and topic texts stay, because the phrase library and the spoken audio are built from them. A stored list preference no longer jumps from Home to “Words”; “Words” still adopts Home's order once for those users. This section supersedes earlier sections that describe these pages. Arranging, display density and printing of the board returned in 1.2.0 in a smaller form (see section 20); the removed templates and the poster stay removed.

## 18. Aphasia card for everyday use and travel (17.12.2026)

Already there before: language-independent card identifiers, full-screen card with read-aloud, canvas lock screen picture, wallet and large print formats, call link, local storage and backup.

| Decision | Reason | Rejected |
|---|---|---|
| Card language is a native `select` on the card (since 27.12.2026 in the header, section 34); not stored | Contextual, familiar, accessible; no second language setting | Entry in Settings; own menu component |
| Print and lock screen kept the app language; replaced on 27.12.2026: the card language goes along, held in memory only | Whoever shows the card in French also wants to print it in French | Query parameter; stored setting |
| Free texts are never translated; a note appears | Personal wording must not change silently | Machine translation (third party) |
| Long card scrolls as one piece (fixes clipping) | Simpler than expanding; the existing order already puts explanation and requests first | „Show more“ collapse; priority editor; drag and drop |
| Lock screen: minimum 48 px of 1290 px (16 pt), box ends at 2500 px | Readable at arm's length; clear of the bottom controls | Unlimited scaling down to 50 % |
| Lock screen page: preview, *Adjust picture*, *Save picture*, then two rows that open sheets (setup, emergency information) | One clear main action; everything else on demand | One long page; accordions |
| Full view: card language and *Edit* share one header row outside the only scroll area; landscape places them beside the card | More room for the card, one scrollbar | Separate rows; priority or collapse logic |
| Print format is a choice between two radio options; the credit card option is disabled with a reason if the card is too full | The selected format is visible | Toggle button |
| Choice appears only if the card does not fit; preselected: explanation, own request, then the first requests (three in all); visible and changeable | Nothing is dropped unnoticed; no extra step for normal cards | Separate lock screen card |
| Emergency note: heading and at most three request sentences (own request first), labelled as short version | Emergency fields are read at a glance; neither Apple nor Google publishes a length limit; no names or numbers leave the app unasked | All requests; silent truncation |
| Wallet format too full: large format preselected with a note | Never shrink or cut | Smaller type |
| „Kontaktperson“, “Contact person”; fr „Personne à contacter“, sv „Kontaktperson“, ru „Контактное лицо“ (Marc, 30.12.2026) | Says who to call, nothing more | „Vertrauensperson“, “Trusted person”: a legal or workplace role in some languages |

Limits: the app cannot set the wallpaper or write into emergency information; iPhone widgets and Android notifications may cover parts of the picture; many Android phones have no free text field. A card language without a device voice cannot be read aloud (the app says so). Free text is read with the card language's voice. Wallet: see `docs/wallet-evaluation.md`.

**Superseded on 26.12.2026** (decisions and reasons: [aphasia-card-product-strategy.md](aphasia-card-product-strategy.md)):

- Print and PDF can use another card language or two languages. The choice is made on the print page and is not stored.
- The lock screen choice is always offered, not only when the card is too full. If the picture is too full, thanks and difficulties go first; one request stays longest.
- The editor shows the six most common requests; everything else is in three groups that say how much is filled in. Groups that hold other controls are not accordions for reading: a closed group never hides text a person needs.
- The public page has one filled button (“Personalize my card”); using or printing the card is outlined.

## 19. Failure cases (17.12.2026)

| Decision | Reason | Rejected |
|---|---|---|
| The offline cache version comes from the build ID, no longer raised by hand | A forgotten version left installed apps on old files | Manual version table |
| A worker install needs the board, “Write”, “Draw” and the aphasia card with all their `/_astro/` files; other pages and pictures are optional and added on a later visit; a failed install keeps the previous version (22.12.2026) | One failing help page must not prevent offline use; an interrupted update must never break it | Every page mandatory (until 22.12.2026) |
| A page loaded while browsing is never stored (22.12.2026) | After a deployment it refers to files the stored version does not have; a dropout then left an unstyled board that did not react | Network page overwrites the stored one |
| A stored page wins over a server error | The person needs the board, not an error page | Showing every server answer |
| The list of sentences shown last is removed and deleted on devices | It was stored without any view to see or delete it | Building the view now |
| Controls that would hide or disable themselves pass focus on; the save button uses `aria-disabled` | Keyboard and switch users lost their place | Removing the disabled look |
| Messages are announced through one permanent hidden region per page and per open dialog | Screen readers miss regions that appear together with their text | `role="status"` on the appearing element |

## 20. Arranging tiles, tile size and printing (1.2.0)

- **Arranging is swapping.** Two tiles trade places, nothing else moves, so learned places stay. Reworked after 1.2.0, where it took a hidden entry, paging and a confirmation:
  - **Entry on the board.** A visible “Adjust” button (“Arrange” until 20.12.2026) sits at the left of the page row below the tiles, not in the header: communication comes first, personalising is occasional, so the button is muted (`--app-quiet`, no border, at least 44 × 44 px). It has its own column, so it never takes the place of “Back”, and it stays when there is only one page. Where one row is too narrow (below 20.5 rem, or with “Start”), the row splits in two. The page count always reserves the width of the highest page number, so nothing moves while paging. Below 17 rem (strongly enlarged text) the arrows give way to the words and “Start” gets its own row. “Change position” in “Edit phrase” opens the same mode with the tile already selected. Hidden built-in tiles come back here too: a button with their number above the groups opens the same sheet as before; restoring applies at once, and the mode stays reachable when every tile is hidden. There is no entry in Settings, and no long press on the normal board: people who press slowly must get speech, not a mode.
  - **All tiles at once.** The mode lists every visible tile by page, in the columns the board has at the standard size (at most two for 4 and 2 tiles per page, so that tiles here keep their size), instead of one page at a time. Each page is one group on `--app-surface-secondary`, taken from the real page layout; the first is called “Start page”. The instruction stays visible in the header.
  - **Tap first, drag as an extra.** Tapping two tiles is the main way and the only one the instruction names; it suits hemiparesis and tremor (WCAG 2.2, 2.5.7). Dragging works too, with a finger after holding for 200 ms, with a mouse at once; a small grip on each tile hints at it. A slow press without movement counts as a tap.
  - **One editing session for size and order.** Size changes and swaps are one list of steps, shown on top of the stored state; “Undo” takes back the last step of either kind. Only “Done” stores them, all or nothing: if one of the two cannot be stored, the other is taken back too. Every other way out follows section 30 (until 25.12.2026 the draft was dropped without asking). If the browser refuses to store, the mode stays open with the draft and shows the storage error. “Undo” stays visible and goes back step by step. The board then shows the page it showed before.
  - No study was found that compares dragging and tapping after a stroke. Whether people understand the mode needs a test with them and their families.
- **One order.** `fest: true` in the `tafel` entry means `r` is the single sequence of all pages. An entry without it predates this and showed own tiles on separate pages from page 2 on; `vereinheitliche()` turns that shown sequence into `r` once, and stores it only after the photos have loaded. The former `umbruch` field was only ever derived from that gap (no control created it) and is now ignored.
- **Tile size is chosen in the same mode**, in a compact row of three (pictogram, number, name) above the groups, not in Settings (Marc, 20.12.2026). The groups follow at once. After “Done” the board shows the page that now holds the first tile of the page before. The former pages `help/board/` and `help/tile-size/` redirect to Settings and to the board; “Print communication board” is a row in Settings (section 23).
- **Tile size changes density only.** 6, 4 or 2 tiles per page share one order. “Start” appears for 4 and 2, because 18 tiles then need 5 or 9 pages. The choice is stored as plain text under `navigator-sprechhilfe-kachelgroesse` and is part of the backup (version 1, optional field).
- **Phrase suggestions were removed again** (21.12.2026, see section 22).
- **Printing covers the personal board only.** The removed templates and posters stay removed (see section 17). The aphasia card and its data are never printed here. The page builds the sheet in the browser from the person's own data; nothing is uploaded or cached.
- **Writing page.** All buttons keep their place. Unavailable ones use `aria-disabled`, and messages have a reserved area (4.25 rem, measured: 3.5 rem was 10 px too low in one language).
- **Undoing “Clear”.** The cleared text is held in a variable of the open page only, never stored or tracked. “Undo” has no time limit: it stays until the person writes something new, and further taps on “Clear”, the other buttons or an ineffective key do not remove it. There is no confirmation before clearing. The line uses the reserved message area, so nothing moves.
- **Sharing.** Only the cleaned text is passed on, without title or link. Without system sharing the button becomes “Copy text”. No text and no length is tracked.

## 21. Light and dark appearance (1.4.0)

A voluntary display option, not a redesign and not a therapeutic claim. System is the default (Marc, 23.12.2026): the app follows the device like other iOS apps. Until then Light was the default, based on two lab studies that found better legibility with dark text on a light background for younger and older adults (Piepenbrock et al. 2013, PMID 23654206) and more mental effort with light text on dark for older adults in bright surroundings (Sethi & Ziat 2023, PMID 36533999). Neither study included people with aphasia. Light was never stored, so existing users who had it now follow the device too.

**Options and storage.** Settings has one row, “Appearance”, with its own page (`help/appearance/`): Light, Dark, System. A tap applies at once and the page stays open. The value is stored as plain text under `navigator-sprechhilfe-darstellung` (`hell` or `dunkel`; System removes the entry), for all languages. Missing, invalid or unreadable values mean System. If the browser refuses to store, the choice lasts until the page reloads. The backup carries it as the optional field `darstellung` (still version 1). “Delete my data” keeps it, like tile size and voice.

**Architecture.** `APPEARANCE_SCRIPT` (`src/lib/appearance.ts`) runs inline in the head of every page before the first paint (`BaseLayout.astro`). It sets `.dark` on `<html>`, `theme-color` and `color-scheme`, and follows the device setting, other tabs, the back/forward cache and Astro page changes. It is the only place that decides.

**Scope.** Dark values apply to the whole product: app, the page around the phone frame and the editorial pages (About, Research & design, contact, legal pages, 404). The website follows the choice made in the app and has no switch of its own.

**Tokens** (`src/styles/global.css`). The existing `--tfw-*` tokens get a second set of values; components keep using the same names. The aliases (`--color-*`) are declared again on `.dark .sh`, because a custom property is resolved where it is declared.

| Token | Light | Dark |
|---|---|---|
| `--tfw-canvas` | #F2F2F7 | #121820 |
| `--tfw-surface` | #FFFFFF | #24303C |
| `--tfw-surface-secondary` | #E9E9EF | #1B2530 |
| `--tfw-ink` / `--tfw-muted` | #14283D / #52606D | #F1F5F9 / #B8C4D0 |
| `--tfw-primary` / `--tfw-primary-active` | #07549A / #063C70 | #60A5FA / #B3D6FD |
| `--tfw-soft-blue` (selection) | #E8F2FC | #1D3B5C |
| `--tfw-fill` / `--tfw-fill-active` (new, white text) | #07549A / #063C70 | #2F73BA / #245C97 |
| `--tfw-card-header` (new) | #063C70 | #1F5288 |
| `--tfw-control-border` / `-strong` | #C5CCD4 / #8E9BA8 | #718297 / #8E9EB0 |
| `--tfw-switch-on` / `-off` | #1E7E34 / #C5CCD4 | #30994B / #718297 |
| `--tfw-success-ink` / `-bg` | #17663C / #E5F3EA | #8ADDAA / #17382A |
| `--tfw-danger-ink` / `-bg` | #A32932 / #FBE9EB | #FFA3A3 / #47232A |
| `--tfw-focus` / `--tfw-focus-gap` (new) | #063C70 / #FFFFFF | #B3D6FD / #121820 |

Blue text and filled buttons need separate tokens: a blue light enough to read on a dark surface is too light to carry white text. The border from the first draft (#526174) reached only 2.1:1 on tiles and was replaced.

**Pictures and photos.** No inversion, no filter, no dimming. The pictograms have a white background that `multiply` hides in Light. In Dark the whole tile of the board is light with dark text since 24.12.2026 (section 27); before, only a square area behind the pictogram was. The reason is the same: the dark blue outlines would disappear on a dark tile. Size and position of pictures and words are identical in both appearances. Press and hover feedback uses a flat overlay instead of `filter`, which would also tint photos.

**Large view** follows the appearance, with the pictogram on its light area. No reason for a light exception was found.

**Always light:** printed board, printed card, PDF, the lock screen picture and its preview, and QR codes (black on white). All dark rules sit in `@media screen`.

**Installed web app on Android.** The manifest has no `theme_color`. Since August 2026 Chrome paints the navigation bar of installed web apps with it, and the manifest has no value for dark mode, so the bar stayed light under a dark app. Without the value Android colors the bar after the device setting. If the app is set to dark on a light device, the bar stays light; a web page cannot change that. The status bar keeps its dark color without the value (checked on Android 17 with Chrome 145).

**Native apps.** The small `Darstellung` plugin passes the choice on to iOS (window style) and Android (night mode), so keyboard, dialogs and `prefers-color-scheme` follow it; `SystemBars` sets the status bar. The choice is kept natively as well, because the window appears before the page. The launch screen stays light.

**Checks.** Contrast of all token pairs is tested automatically for both appearances (text 4.5:1, focus ring 3:1, dark borders and switches 3:1). A one-time measurement of the rendered text in 35 views per appearance found no value below WCAG 2.2 AA. Views were compared by eye in both appearances; Light was compared pixel by pixel with the previous build in 40 views and differs only by the new settings row. Also checked: forced colors, 200 % text, 320 px width, landscape, tablet, offline, PDF output, the iOS simulator and the Android emulator.

**Open:** real iPhones, iPads and Android phones (including outdoor light and OLED), VoiceOver and TalkBack on the new page, real printers, native speakers for the labels outside German and English, and whether people with aphasia find the setting and cope with the dark appearance.

## 22. Tile editor and photo communication (21.12.2026)

Goal: create a personal tile with fewer decisions and without having to write. Text, photo, or both are equal ways to say something.

**Structure.** One sheet (`CustomTileManager.astro`, logic in `home.ts`) for creating and editing. Binding order: **content creation → audio verification → save.** Main view: question label, text field, word field (editing only), picture row or picture preview, own recording (optional, own tiles only), position/hide/delete when editing, “Listen”, “Save” in the sticky footer. “Listen” is the last item of the scrolling form, not part of the footer, so the permanent area does not grow with large text or an open keyboard. DOM order equals visual order. Sub-views use the existing pattern of the sheet (back button top left, title changes): *Add picture* (Take photo · Choose photo · Choose symbol) and *Choose symbol* (3-column grid, 12 symbols, “More pictures” adds 12). Built-in tiles only have symbols, so “Add picture” opens the symbol view directly.

**Decisions.**
- *Listen*: secondary button directly above “Save”, after all content fields, `aria-disabled` without text (variant B). Rejected: under the text field (interrupted creation before the picture was chosen), appearing only with text (layout jumps) and an icon inside the field (target too small for tremor and one-handed use). Without text it does nothing: no message, no focus change, no scrolling. Playback looks like the large view (level bars, stop symbol, “Stop”, shared CSS and `showPlayback`); “Stop” stays enabled if the field is cleared while speaking.
- *No phrase suggestions* (removed 21.12.2026): an extra decision and two extra levels in a simple task, with no specific evidence for the feature. The library phrases themselves are unchanged.
- *Save*: `aria-disabled` while there is neither text nor a photo; Enter in the word field is ignored then. `aria-disabled` instead of `disabled` keeps the button focusable and announced as dimmed. The blue main button stays (the sketch's orange was not adopted).
- *No autofocus* when opening: the keyboard would cover the picture options, and text is no longer required. After a symbol or a photo, focus goes to a button, never into the text field.
- *Symbols* carry their word visibly (22.12.2026). They are sorted once when the view opens, not while choosing, so positions stay stable: matches for the typed text first, then symbols not on the board yet, then those already used. Choosing returns to the editor at once; no confirmation.
- *Symbol without text*: the data model keys own phrases by their text. Choosing a symbol with an empty field writes its whole standard sentence into the field (“I am tired.”), or only its word where no single standard sentence belongs to it (22.12.2026). The assignment uses the phrase ID, not the text. Text typed by the person is never replaced; a sentence filled in by a symbol is replaced by the next symbol as long as it is unchanged. An unchanged standard sentence uses the bundled recording, so it is audible without a device voice. This is not a return of the phrase suggestions: no list, no extra step.
- *Photo only*: stored as a photo with `text: ''` and no word. No replacement text is invented: the tile shows only the photo, is labelled “Show photo” for screen readers, and the large view stays silent. Known limit: several text-less photo tiles share that label; adding a word on the tile fixes it.
- *Photo becomes phrase*: removing the photo of a photo tile or picking a symbol for it turns it into a phrase tile in the same place (`photoBecomesSentence`). The phrase → photo direction existed already.
- *Errors* sit where they arise: an unreadable photo is reported under the picture, saving errors in the footer.

**Confirmations.** One reusable modal alert (`dialog.app-alarm`, `role="alertdialog"`, opened with `showModal()` above the sheet) replaces the inline questions. Cases: discard a new tile, discard changes to a saved tile, delete a tile. Asked only when the draft differs from the state on opening; a change that is fully undone closes at once, and so does “Hide” only when nothing would be lost. The safe action comes first, is primary and focused; only deletion uses the danger colour. Escape, Android Back, a tap beside the card and any close by the browser mean “stay”. Taps in the first 500 ms are ignored.

**Photos and platforms.** Two file inputs: `capture="environment"` for “Take photo” (shown only with `pointer: coarse`) and a plain `image/*` input for “Choose photo”. iOS (Safari, PWA, WKWebView) opens the camera directly with `capture`. The Android app (`FilePicker.java`) now opens the camera directly when `capture` is set and otherwise keeps the chooser with the camera as an extra option; no camera permission is needed because `ACTION_IMAGE_CAPTURE` hands off to the camera app. Photos are re-encoded through a canvas (`shrink-image.ts`), which drops all metadata including GPS; orientation follows EXIF via `createImageBitmap`. No new plugin, no upload.

**Open on real devices.** Camera directly via `capture` on iPhone (Safari, Home Screen app, native app) and Android (Chrome, native app); denied camera permission; VoiceOver/TalkBack reading of dimmed buttons and of the picture preview; very large system text in the sub-views.

## 23. Help Area and Consolidated Settings (21.12.2026)

Replaces the settings list and the placement of installation and word-finding help in sections 12, 14, 15 and 16.

- **Settings:** four groups without visible headings: My tiles, Print communication board | Voice, Language, Appearance | My data | Help, About Tap for Words. ~~Printing stands next to the tiles because the paper board is a way to communicate, not a backup (Marc, 23.12.2026).~~ Groups replaced on 27.12.2026, section 37. A current value that does not fit beside its title goes below it as a whole.
- **Print page:** two sentences say what the paper board is for (screen only), then one button and the preview. Preview and paper share one set of rules: three columns, the same order and positions at every screen width. The preview is a picture of the sheet, so its text follows the width and not the text size; pinch zoom enlarges it. 18 tiles take two A4 pages on purpose: one page would shrink the pictures from about 26 to 18 mm and break with longer sentences or wider margins.
- **Help** (`help/guide/`; entries since 30.12.2026): Speak with tiles, Write, Draw, Find a word, My aphasia card | My Home, My topics, Install the app | No sound?, For family and friends. One plain page per topic; no accordions, search or illustrations.
- **About the app:** Our story and purpose, For professionals, Give feedback | Technology and privacy, Privacy policy, Legal notice | version and app update.
- **Texts:** all topic texts for the 13 languages are in `src/lib/help-texts.ts`; button names are filled in from the app’s own labels, so they cannot drift.
- **No sound?** is one page reached from Voice and from Help; “Back” returns to where the person came from.
- **Install:** the Help entry is hidden once the web app is installed and does not exist in the native apps.
- **Focus:** after returning by touch or mouse, focus is restored without a visible ring; the ring comes back with the first key press.

## 24. Drawing, communication bar and tile management (21.12.2026)

The communication bar described here is superseded by section 27.

Replaces the bottom bar of section 23 and the "New tile" entry on the board. All earlier proposals for floating action buttons (FAB, extended FAB, FAB menu) are dropped (Marc, 21.12.2026).

- **Communication bar:** fixed at the bottom of every board page, part of the layout, no floating position, no animation. Order: **Write** (keyboard), **Draw** (pencil), gear (icon only, accessible name "Settings"). Write and Draw are equal neutral buttons (white surface, 1.5 px border, dark text, icon left of the label); the gear is a square in the quiet colour. When width or text size is tight, the icon moves above the label instead of truncating the word.
- **Pagination:** replaced by section 25.
- **One configuration entry:** the gear in the bottom bar is the only way to settings on communication pages. Settings has four groups: [My tiles, Print communication board] · [Voice, Language, Appearance] · [My data] · [Help, About] (replaced on 27.12.2026, section 37). "My tiles" carries no extra colour; position and its own group are enough.
- **Tile management** (arrange mode) is the only place to create tiles: "New tile" sits above the tile size. It is reached from "My Home" in Settings (`#kacheln-anordnen`); that link restores the board page that was open before (same return marker as "Back"). Done and Back lead to where it was opened from, see section 30. A tile saved in the editor stays even if the draft is discarded.
- **Write view (21.12.2026):** title "Write", visible field label removed (kept for screen readers), the text field takes all free height. Below it: "Show and read aloud" (primary), then [Find a word | Clear] (eraser icon), then "Large keys" full width. "Share message" and "Save as tile" were removed from this view; the empty hint and the undo row after "Clear" sit inside the field, so nothing below moves. On iOS the field shrinks with `visualViewport` while the system keyboard is open so "Show and read aloud" stays visible; Android resizes the page itself.
- **Draw page** (`draw/`): one canvas that fills the page between header and buttons: "Choose photo" on its own full-width row, below it "Start over" and "Undo". No tools, colours, gallery, export or recognition. Unavailable buttons stay visible and greyed out (`aria-disabled`).
  - Undo removes the last whole stroke. Clear asks nothing; Undo brings a cleared drawing back.
  - One pointer at a time; a second finger neither draws nor zooms. `touch-action: none` only on the canvas.
  - The drawing is kept as coordinates on a fixed sheet. After rotation or resizing it is fitted whole and undistorted, never enlarged.
  - Draft in `localStorage` until Clear (survives closing the app); not part of backups, never sent anywhere, no analytics on content; removed by "Reset".
  - Dark mode: dark surface, light ink, redrawn when the appearance changes.
  - **Drawing on a photo:** the system picker (`accept="image/*"`, no `capture`) replaces the sheet with the photo at once, without a confirmation. The photo is shown whole and is itself the coordinate system: strokes beside it never move it, and marks keep their place on it after rotation. With a photo the button reads "Change photo"; the new photo starts without strokes.
  - Strokes on a photo are red with a white edge, in both appearances, so that they show on light, dark and busy pictures. Freehand strokes are unchanged.
  - "Start over" gives an empty sheet; Undo brings back the photo with its marks, as it does after changing the photo or replacing a freehand drawing. At most three photos are kept, the visible one and two earlier; only the oldest history is dropped, never what is on the sheet.
  - The strokes stay in `localStorage`, the reduced photos in their own IndexedDB `tap-for-words-drawing`, which only holds photos the strokes refer to. If the browser refuses to store them, drawing works in memory and a message inside the surface says that the photo cannot be saved here. Removed by "Reset", also in other open tabs.
- **Drawing technology:** native Pointer Events and Canvas 2D (no dependency). Compared with identical synthetic strokes (dots, short dashes, slow wobbly line, "7", "i"):
  - Native: line 9 px, i-dot 39 px², 0.10 ms per frame; shape stays as drawn, 0 kB.
  - Perfect Freehand 1.2.3: legible, but smooths the wobble and makes dots larger (111 px²); 2.0 kB gzip.
  - Signature Pad 5.1.9: speed-based width thins fast strokes, thickens slow ones (20 px) and distorted the "7"; 4.9 kB gzip.
  - Decision: native. Dots and short strokes stay faithful, nothing to update, and the stroke model is independent of the renderer if that changes later.
- **Later "save drawing as tile":** the model can render a PNG (`canvas.toBlob`) into the existing photo tile pipeline; not built.

## 25. Page navigation below Yes / No (21.12.2026)

Superseded by section 27 (order, position, look of the buttons). Still valid: no jump to the first page, words with arrows, one page hides the row.

Replaces the pagination of section 24 and the earlier variants with a house symbol and a first-page symbol: both were abstract or looked arbitrary, three controls meant more decisions, and without borders the buttons were hard to recognise.

- **Order:** `n of N` centred on its own line, below it `[ < Previous ] [ Next > ]` (since 21.12.2026, before in one row with the number between the buttons). Arrow and word together; the visible word is the accessible name. The page number comes first in the reading order too.
- **No jump to the first page** in the bar, by product decision: fewer decisions count for more than fewer taps on long boards. Swiping remains; the pointer shortcut on the app title went with the visible title (24.12.2026).
- **Layout:** the buttons sit on the tile grid: two equal columns with the tile gap (`--app-gap`), so their outer edges and the middle gap line up with the tiles and with “Write” / “Draw” at the bottom. Where the board has three tile columns (phone landscape, tablet landscape) the row stays one line on those three columns, with the page number in the middle column, so it costs no height. Plain status text in the quiet colour, not interactive.
- **Buttons:** thin neutral border on the surface colour, no shadow; at least 48 px high (56 px on tablets, 44 px on screens up to 600 px high).
- **Spacing:** 8 px above the row; 2 px between page number and buttons; 8 px below from 701 px screen height, otherwise 4 px. On screens up to 600 px high the number line is tighter (no gap, line height 1.05). The extra line costs the tiles about 8 px each on portrait phones.
- **Disabled:** "Previous" on page 1, "Next" on the last page: stronger dashed border, no surface, lighter text. Both stay in place; `disabled` hands the focus to the other button.
- **Narrow phones:** below 20rem board width the inner padding of the buttons shrinks so that "Précédent" fits; the gap stays that of the tiles and the text size stays.
- **Tablet:** the aphasia card area, Yes / No, the tiles and the Write / Draw bar share the same width (`--app-tablet-max`) and side padding, so their outer edges line up in portrait and landscape. Phone landscape keeps Write / Draw as a side rail.
- **Very large text:** below 13rem the buttons stack. Labels are never cut off or replaced by icons.
- **One page:** the row is hidden.
- **Open:** not yet tried with people with aphasia.

## 26. Large view, repeated taps and pictures (22.12.2026)

- **Repeated taps** (`stray-tap.ts`). After a change of view, a second tap at the same place within one second is discarded if it would hit a different control. Position and target decide, not a global lock: the same control (paging, writing, Back) keeps accepting quick taps. Known cost: a deliberate quick tap on another control at the same place needs a second try. Whether one second suits people with tremor is an assumption; observe it in the user test.
- **Enlarged text in the large view.** Order of giving way: the picture shrinks, then the sentence scrolls; the buttons never cover the sentence. Checked at 5 screen sizes and 4 text sizes in German and Polish.
- **Familiar symbols** for Yes, No and Don't know also appear in the large view, in neutral colours.
- **Larger tiles** also enlarge the picture inside.

Convention and measurement, not evidence of benefit for people with aphasia.

## 27. Board in three zones (24.12.2026, for 1.8.1)

Goal: fewer things between the person and the tiles. No new function, no change to vocabulary, tile IDs, order, storage or recordings.

**Structure.** Reading order, focus order and visible order are the same.

| Zone | Content |
|---|---|
| 1 Header | Aphasia card · Topics: two equal buttons on the two tile columns (since 25.12.2026, see section 28); the app name is only read out |
| 2 Communication | Tiles, directly below them `Previous · 1 of 3 · Next` |
| 3 Dock | Yes · No · Don't know, below them Write · Settings · Draw |

- **Aphasia card in the header.** An outline button in the primary text colour (Marc, 24.12.2026): a blue fill made the card look like the main function of the app. The app name is not shown on the board (Marc, 24.12.2026): beside it, longer languages wrapped the row and moved the tiles. It stays the page heading for screen readers, is visible while arranging, and on the computer stands in the website header. Size and place of the buttons: section 28. The line naming AAC is gone from the board: it speaks to professionals, not to the person using it.
- **Paging below the tiles** because it belongs to them. The number sits between two equally wide buttons whose outer edges are those of the tiles. The visible number is short (“1 of 3”), screen readers hear “Page 1 of 3”. It moves to its own line when the row is too narrow, on 320 px also with ten or more pages.
- **Answers.** Green and red tints for Yes and No from the existing success and danger tokens, Don't know neutral. Symbol and word carry the meaning; colour is an addition. Where the word does not fit beside its symbol, the symbol goes above it. Known: the Turkish “Bilmiyorum” still breaks from 150 % text on phones, as in 1.8.0.
- **Write, Settings and Draw** are flat tools without frame or fill, at least 56 px high (48 px on low screens), on the shared surface of the dock.
- **Rejected: tab bar** with Board, Write, Draw. A third tab would add a word to learn (“board”), a selected state and narrower targets, although the board is the starting point anyway. Also rejected: floating button, “More” menu.
- **Large view.** Back at the top left, picture and sentence in the middle, “Read again” across the full width at the bottom (at most 584 px on wide screens). “Edit” stays at the top right for tiles, because this is the only way to edit a tile. On low landscape screens the two bars keep their height when text is enlarged, so that the sentence gets the room.
- **Pictures.** The concrete coloured pictograms stay; only controls use reduced line icons, always with a word except close buttons, which have an accessible name. A doctor's bag for “Help” or a heart with an ECG line for “Pain” could be read as something else. That is an assumption about meaning, not a tested result.
- **First-visit guidance:** the floating note of that time was switched off on 2026-12-25 and removed on 2027-01-02. The introduction replaces it (section 49).

**Measured** in Chromium against 1.8.0, standard size: picture on 390 × 844 from 99 to 125 px, 360 × 640 from 61 to 79 px, 320 × 568 from 52 to 63 px, 768 × 1024 from 114 to 140 px. No vertical or horizontal scrolling at normal text size on 320 × 568, 360 × 640, 390 × 844, 430 × 932, 667 × 375, 768 × 1024 and 1024 × 768.

**Basis.** The studies are in `research-evidence.md`. They support words beside control icons (indirect evidence, older adults) and drawings as a usable kind of picture (direct evidence, naming task). They do not support this layout as such.

**Assumptions to test, none of them shown:** three zones are easier to take in; two tools are easier than three tabs; colour helps to find Yes and No; the card is found in the header; paging below the tiles is understood sooner.

**Not checked:** real iPhones and Android phones, VoiceOver and TalkBack, people with aphasia.

### Proposal for a formative test of pictures (not part of a release)

Question: which kind of picture lets adults with aphasia choose a message most reliably and easily?

- **Compare:** A the existing concrete pictograms; B reduced icons with a fitting meaning; C, optional, personally relevant photos.
- **Keep constant:** position, size, label, message, speech output, contrast, device. Vary the order of the conditions between people.
- **Task:** the test leader names a situation, the person taps the matching tile. Nobody has to name a picture aloud.
- **Record by hand:** correct first choice, time to the correct choice, mis-taps, help given, how clear and how tiring it felt, preference.
- **Limits:** a small formative test finds usability problems. It is not representative and shows no effect.
- **Data:** no analytics, no recording in the app, no personal health data. Contact with participants only after Marc's approval.

## 28. Header on the tile columns, settings in the footer (25.12.2026)

Marc's order of 25.12.2026. No new function; addresses, categories, tiles and stored data are unchanged. It replaces the header of section 27 (card, quiet link, gear).

- **Header: two equal buttons** (`.app-header-action`): aphasia card and topics, same size, surface, border, type and symbol size; neither is a primary button. With two tile columns they lie exactly on the columns; with one or three columns they are two halves between the outer edges of the tiles. A label of two lines is as high as the smallest tap target, so the tiles do not move. `rem` columns: at strongly enlarged text the buttons stack before a word would break.
- **Footer: Write · Settings · Draw.** Write stays left and Draw right, because people know them there. Equal shares as long as every word fits its share; on narrow phones a long word such as “Einstellungen” takes a few pixels from its neighbours. Type is never made smaller to fit. Only at strongly enlarged text, when the tools scroll with the page, does the row wrap. The gaps between the areas are gone, since they have no frame.
- **Exception:** the Ukrainian “Налаштування” breaks at a marked place up to about 344 px width and in the landscape rail. On 320 × 568 this costs the tiles 9 px of height; in every other language and size measured, the tile area is unchanged.
- **Ready-made boards** have the same footer, Write · Settings · Draw (Marc, 27.12.2026; before, Settings was missing there and people looked for it). “Back” in the settings leads to the board they were opened from, on the same page, also after visiting a subpage.
- **Name “Topics”** (Marc, 30.12.2026; from 25.12.2026 “More words”, before that “Boards”), also as heading of the page, app shortcut and in the help. It says what comes next: a choice of topics, not a list of words. From there a plain “Back” leads to the home page. Pages for professionals, search titles and the PDF list still say “boards”. Section 42.
- **Symbol:** the list, as for “My topics”. The four tiles stand for the home page only.
- **Open:** the names in the languages other than German have not been checked by native speakers.

## 29. One place for printing (25.12.2026)

Marc's decision of 25.12.2026. Before, the personal board was printed from the settings and the six PDF files were linked twice, under “More words” and on the print page; from the settings, “Back” ended in “More words”.

- **Settings → Print** (`/boards/print/`): first “Print Home” (the personal tiles, `/help/print-board/`), then the ready-made boards as PDF. It replaces “Print communication board” in sections 21 to 27. “Back” always goes up one level: Print Home → Print → Settings.
- **“Topics” is for speaking now:** six situations and nothing else. Printing is preparation, often done by relatives or professionals.
- Addresses, PDF files and offline pages are unchanged. The page for professionals links the boards and the PDF list; beside a ready-made board on a computer the PDF link stays.
- **Cost:** whoever found the PDF files under “Topics” has to look in the settings; the help says so.

## 30. Settings consolidated (25.12.2026)

Follows the UX audit of the settings of 25.12.2026. No new function, no changed address or storage key. Where older sections say something else about leaving tile management, restoring, the groups of the help or names of actions, this section applies.

### Leaving a page: one contract

- **The header is navigation, the bottom bar completes the task.** Every subpage, tile management included, has “Back” on the left and the page title. There is no “Cancel” in a page header any more; sheets keep theirs, because they are dialogs.
- **Path:** board → Settings → My Home → edit tile. **Done** stores size and order and leads to where the person came from: the settings, or the board after “Change position” in a tile. Opened directly by address, it leads to the settings, and “Back” there to the board.
- **Back without changes** leads there at once. Swapping two tiles back is no change.
- **Back with changes** asks “Close without saving?”: *Keep editing* is the main button, *Don’t save* the red one (plain words since section 32; before: “Discard changes?”). This replaces the decision of 20.12.2026 to drop the draft without asking. The question says that tiles stay: whatever was saved in the tile sheet is stored at once and is never part of the draft.
- **Same question on every way out:** “Back” in the header, browser back, the back gesture, Android back, Escape, and links of the website header on wide screens. Browsers do not let a page cancel “back”, so an open draft lies on one extra history entry (`history-guard.ts`). It is added only after a change and removed on leaving. Reloading or closing the page still drops the draft.
- **“Back” in a page header goes back in the history only if the entry behind it is the parent page.** Each history entry keeps where it was opened from (`appFrom`, `app.ts`). Without it, “Done” → “Back” left the app when the settings had been opened directly.
- The losing button of every question is red, in every sheet, and never comes first.

### Pages

- **Settings:** one row pattern for all eight entries (`Route.astro`): symbol, name, current value on the right, arrow, same height. No explaining second line; explanations belong on the subpages. This replaces the line “Create and arrange” under “My tiles” (Marc, 25.12.2026). Long names wrap, and a value that does not fit moves below its name. Values use the word of the choice itself (section 32). “Print boards” instead of “Print”: it names what is printed.
- **Print boards:** one sentence on the purpose, then two sections of the same build: heading, one sentence, list. *My Home* with the row “Print Home”, and *Ready-to-use boards*. The sentence about the QR code stands after the list.
- **My data:** three titled sections: back up and restore, share own tiles, delete data. *Create backup* and *Restore backup* are a pair of opposites; restoring asks first and names what is replaced (aphasia card, changed tiles, order, settings) and what stays (own tiles, photos, recordings). The question comes after the file was read, so a wrong file is reported without a question. *Cancel* is the main button. A picture chosen for an own tile on the device is not replaced by the one in the file.
- **Delete own data** has one name in the row, the title and the button, and says what stays.
- **An empty state is no error:** “There are no own tiles yet” is neutral, without red.
- **More voices:** choosing comes first, downloading below it, and only while the recordings of Tap for Words speak.
- **Help:** three groups with visible headings, named after what people want to do: *Communicate*, *Set up the app*, *Help in everyday life*. Steps are numbered lists, everything else is plain sentences. Names of buttons are filled in from the app's own labels. “Find a word” says what is sent before it lists the steps. “Write” and “Draw” have headings for changing and for photos.
- **Technology and privacy:** *External services* has its own heading, apart from the data that stays on the device.
- **Three words, never mixed:** *tile* (one picture with a sentence), *board* (a page of tiles, on screen or paper), *aphasia card* (the card for other people).

### Text size

- With strongly enlarged text the header of tile management scrolls along as soon as it would take more than a third of the screen, and “Undo” and “Done” stand one below the other before a word would break.
- Symbol names use the full width of their button. A few long words (Italian, Portuguese, Spanish, Swedish, Turkish, Ukrainian, Russian) still need two lines at 375 to 390 px.

## 31. Editorial layout for text pages (25.12.2026)

Binding for every page that is mainly text. One frame, `ArticlePage.astro`, and one style sheet, `src/styles/article.css`; no text styles in the page components. Privacy policy and legal notice are such pages too (`src/components/app/legal/`), in every language at `/<language>/privacy/` and `/<language>/legal-notice/`; where there is no text of its own, the English one appears inside the app of that language. The store apps still open them on the website. A new text page uses `ArticlePage`, nothing else.

### Checked against the Human Interface Guidelines (read on 25.12.2026)

| Guideline | Here |
| --- | --- |
| *Typography*: use the built-in text styles | Two sizes only: `h2` Title 3 (20 pt, bold), everything else Body (17 pt); `h3` is bold, details are grey. No larger first paragraph: on pages this short it looked like a mistake (Marc, 25.12.2026). |
| *Typography*: more leading for long passages | Text 1.6, steps 1.5. Wider than the iOS default on purpose: people with aphasia read slowly and lose the line. |
| *Typography, Accessibility*: Dynamic Type, at least 200 % | All sizes in `rem`, nothing is cut off. The inset is capped at 3.5 % of the width, so that enlarged text keeps its line. |
| *Layout*: align, group, restrict the width of text | One left edge on every settings page and sheet (Marc, 26.12.2026): the arrow of the way back, the title, text, cards, fields and buttons all start at `--app-inset` (5 % of the width, at most 20 px). Only what is inside a card is indented. On tablets the header uses the same column as the content. Boards keep 12 px, with their header on the edge of the tiles. A test in `e2e/layout.e2e.ts` measures it. |
| *Color*: grouped background with grouped content | Canvas `--tfw-canvas`, cards `--tfw-surface`; only existing tokens, light and dark. |
| *Accessibility*: 44 × 44 pt, 4.5:1 | Links that stand alone are at least 44 px high; links within a sentence stay in the line. |
| *Toolbars*: titles | The title stays in the header, as on the subpages of iOS Settings. No large title in the content: it would repeat the header word for word, and one that turns into the other while scrolling moves under the eyes of people who need orientation. Some titles are longer than the 15 characters Apple recommends; they get a line of their own instead of being shortened. |

### Page types

| Type | Pages | Build |
| --- | --- | --- |
| Editorial | Our story and purpose, about | Short sections with `h2` |
| Help and instructions | All help topics, no sound, install, find a word, add voices | Steps as a numbered list in one card (`.app-article-steps`), explanations as plain text below |
| Professionals | For professionals, design and evidence, get in touch | Short sections with `h2`, one sentence or a list each; no card for text. Sources are on the research page of the website: one entry per source with authors and year, title, journal, link |
| Legal | Privacy, legal notice, licences | Headings and plain text; the privacy summary and the list of voices in a card |
| Other | Technology | Plain text and bullets; rows and buttons on the same edge |

### Rules

- **A card needs a reason:** steps that belong together, a list of entries, or the one notice nobody may miss (`.app-article-note`). Never a card for an ordinary paragraph.
- Cards for text have no arrow and no symbol, so that they do not look like rows to tap.
- Sources are never shortened. `citationParts` only splits the citation; a test compares every entry with the data word for word.
- One `h1` in the header, then `h2`, then `h3`; no level is skipped. The order on the screen is the reading order.
- Pages with choices, forms or data (voice, print, my data, delete, feedback, settings overview) are no text pages and keep their layout.

## 32. One sentence per page, one set of parts (26.12.2026)

From the consistency pass over all screens. No new function, address or storage key. Where older sections differ, this one applies.

### The sentence below the header

- **Every settings and information page begins with one or two short sentences that say what the page is for.** The texts are in `src/lib/intro-texts.ts` (printing: `settings-texts.ts`, `boardTools.printPurpose`), in all 13 languages. The layout places them: pass `intro` to `AppLayout` or `ArticlePage`, never write the paragraph in a page.
- **Say what a choice means, not only that there is one**, if older people may not know the word. “Appearance” therefore explains light and dark in one short sentence each (Marc, 26.12.2026).
- **Look (`.app-intro`):** ordinary text, 17 pt, line height 1.6, on the common left edge, 1 rem above and below. No box, symbol, bold or grey, no extra heading.
- **Without one:** pages whose first line already says it (story, professionals, research, legal pages, find a word, install, add voices, feedback, my card, and its editor since 30.12.2026) and dialogs with one task.
- The sentence must be true for the page. “My Home” therefore says where a tile is edited, because tapping one there swaps it. It names the button exactly as the button is called.
- `intro.test.ts` checks place, number and length in every language.

### Parts

| Part | Class | Used for |
| --- | --- | --- |
| Row that opens or does something | `.app-list-group` with `.app-path-link` | All lists. Symbol box 44 px, arrow only for navigation, the external sign for other sites and PDF files |
| Row of a choice | `.app-choice-row` | Language, appearance: check mark plus colour, also for `aria-current` |
| Section title, its text | `.app-fieldtitle`, `.app-text` | Everywhere outside articles |
| Something failed, something worked | `.app-error`, `.app-message` | One look each. A new look for either in a page component is a mistake |

No text below 16 px in these parts.

### Words

- **A value has the name of its choice:** “Same as my device” in the choice and in the overview.
- **A row and the page it opens have the same name:** “Print Home”, “Lock screen”. Ready-made boards keep their short titles, because a second line would take height from the tiles.
- **Undo, Cancel and Back never sound alike.** French, Italian and Russian name the action (“Annuler l’action”).
- **Buttons say what happens to the work:** “Don’t save” instead of “Discard”.
- **After a backup** the message says where the file is, but only if it was downloaded; the share sheet of phones shows that itself.
- Help names every way that is not visible on the screen: editing, deleting and hiding a tile, and changing the card.

### Behaviour

- **The swap instruction stands directly above the tiles** and stays below the header while scrolling, so that the second step is in view wherever the first tile was tapped. Not where header and instruction would take more than a third of the screen.
- **Browser and system “back” close what lies on top first:** the large view, the card, the sheets of the lock screen, passing on tiles and the question before restoring, as the tile sheet did before. All holders share one history entry (`history-guard.ts`); with one each, an open draft could be skipped. Its listener is added in `BaseLayout.astro` before the page router: listeners on `window` run in the order they were added, and the router would otherwise reload the page and drop the draft (found in the independent review, wrong up to 1.14.6). A new sheet that holds something arms the guard too.
- Sheets carry their own `data-app-announcement`, because screen readers ignore regions behind a modal dialog.
- Forms clear their error as soon as something is entered, and give the focus back after sending has failed. Links to the privacy policy open beside a form, so that nothing typed is lost.

## 33. Editing the aphasia card from the settings (26.12.2026)

Marc's decision of 26.12.2026. The settings got a row for the card (entries and way back as of 27.12.2026: section 35); this replaces “eight entries” and “aphasia card only on the board” in sections 16, 23 and 30.

- ~~First row: “Edit my card”.~~ Replaced on 27.12.2026, section 35.
- **Two ways on purpose:** the board shows the card, the settings change it. The card button on the board and “Edit” on the card stay.
- **“Done” and “Back” lead to where the editor was opened:** “My aphasia card” in the settings or the card page. Opened directly by address, both lead to the card page.
- **“Edit” on the shown card opens the editor directly** (Marc, 26.12.2026). Before, it led from the board to the card page, which showed the same card again with a second “Edit”. The link stays on the card, because a mistake is noticed there.
- ~~Voice, Lock screen and Print stand below the groups of the editor.~~ Replaced on 27.12.2026, section 34.

## 34. The card is the page (27.12.2026)

Replaces the full view above the board (section 18), the public version with “Personalize my card” and the last point of section 33. Reasons, navigation and limits: [aphasia-card-product-strategy.md](aphasia-card-product-strategy.md).

- **One filled button per page:** “Read aloud” on the card, “Done” in the editor, “Save” in the preview.
- **“Read aloud”, “Customize” and “Save & share” stay at the bottom edge** while a long card scrolls. If they would take more than about a quarter of the screen (small phones, large text), only “Read aloud” stays there and the others follow the card. “Done” in the editor follows the same idea, and the focus always stays clear of it.
- **Controls:** main buttons 56 px, others at least 48 px, 12 to 16 px apart.
- **Card language: a pill in the header** (`CardLanguage.astro`), a native `select`, the same place on card, save, lock screen and print page. A second language is added on the print page only.
- **Held out from the board or in the installed app, only “Read aloud” is there** (Marc, 27.12.2026); the public page keeps all three.
- **“More about my card” (until 27.12.2026 “More options”) is a second view, not an accordion:** the first view has the main requests and, below the way to the second view, the personal details (Marc, 30.12.2026). Browser “back” leads to the first view.
- **“Save & share” names results, not techniques:** save as a picture, share, lock screen, PDF and print. The first two act at once, without a further page.
- **Computer:** the card stands in the phone frame like every other screen of the app; the column beside it names the card and its QR code leads to the card. Code and link always open the public card; the column says that personal details are not included, because a personal card may be standing beside it. The mock-up shows the card without a frame; one frame for all screens was preferred.

## 35. One entry for the card in the settings (27.12.2026)

Marc's decision of 27.12.2026: fewer decisions, not more visible functions. Replaces the two card rows of sections 33 and 34.

- **The settings have nine entries**, and exactly one for the card: “My aphasia card”, at the top, with the card icon.
- **It opens a page with exactly two rows:** “Edit my card” and “Save & share” (`MyCardManagePage.astro`, `/help/my-card/`, not indexed). No preview, no read aloud, no language choice, no advertising: the card is shown from the board. The page uses the same list, header and type as the settings.
- **Back:** “Done” and “Back” in the editor and “Back” in “Save & share” lead to this page, then to the settings. Lock screen and PDF lead to “Save & share” first. Opened from the public card, both lead back to the card. Opened directly by address, too.
- **Texts of the editor:** the title asks “What helps you communicate?”, the second view is called “More about my card”. French says “Autres informations sur ma carte”, because “En savoir plus” means “learn more” and promises an explanation.
- **Three contexts, never mixed:** show (board → card), manage (settings → “My aphasia card”), public tool (web address of the card).

## 36. App updates (27.12.2026)

The hidden long press on the version is replaced by a visible area at the end of “About the app” (`InfoPage.astro`), modelled on Apple's *Software Update*. Settings name an available update as a second line in the row “About the app”. The board never mentions updates.

**One state** (`src/lib/client/update.ts`), kept while the pages change: `unknown`, `checking`, `up-to-date` (once with “Update completed.”), `available`, `updating`, `ready`, `offline`, `check-failed`, `update-failed`. `update-page.ts` only shows it.

| Topic | Rule |
|---|---|
| Build identification | `astro.config.mjs` makes one id per build: the commit, plus the build time while something is uncommitted. The same id is in `build.json`, in `<meta name="app-build">` of every page and in the cache name of every worker. The id decides, never the version number: previews keep the number, a rollback lowers it. |
| Checking | Reads `/build.json` (`no-store`) and compares; it touches neither worker nor caches. An answer that is no release (sign-in page, redirect, error) is “could not check”, never “up to date”. |
| When | On opening settings and “About”, on returning to them and when the network is back; a result counts for five minutes. The button always asks anew. One request at a time, no polling, nothing on the board. |
| Updating | `registration.update()`, wait for the new worker, ask it whether its copy is complete, reload once. Leaving the page or “Later” gives up the reload, not the download. |
| After the reload | The running build decides: the expected one is “completed”, the old one “failed”, any other asks the server. Nothing reloads by itself, so there is no loop. |
| `ready` | Only if a photo of the drawing could not be stored (private mode): a reload would lose it, therefore the person decides. |
| Own content | localStorage and IndexedDB are never touched. The worker deletes only its own old copies in CacheStorage. |
| Preview | Has its own address and therefore its own storage and worker; “Version details” names the environment. |
| Store apps | Only the version as text: their store updates them. |

**Worker lifecycle.** `skipWaiting()` and `clients.claim()` stay. What changed, and why:

- *An open app ran two builds at once.* The page router keeps the scripts of the first page and adds those of the next. After a deployment both answered the same tap, and every sentence was spoken twice. `same-build.ts` compares the build of the next page: an open app stays with its stored pages; without them the next page is loaded as a whole.
- *An installation could mix two deployments.* It now compares `build.json` before and after loading and gives up if it changed; the previous version stays. Missing pages are added only from the same build, and never while a refresh is writing.
- *Every manual update loaded everything twice.* The new worker is asked without `erzwingen`; it loads again only if its copy belongs to another build. Pages up to 1.18.0 still send `erzwingen: true` and still get their answer; their note in sessionStorage is understood as well.
- New message `{ typ: 'build' }`: the build of the stored copy, for “Version details”.

**Known limit.** If a new worker takes over while an old page stays open, files that page has not loaded yet are gone (picture and PDF of the card, voice models). The action reports an error; after changing the page or restarting it works.

## 37. Structure of the settings (27.12.2026)

Marc's decision of 27.12.2026. This is the reference for the groups of the settings; it replaces the groups named in sections 16, 23 and 24. Rules for changes: `AGENTS.md`, “Information architecture and navigation”.

| Group | Entries | Purpose |
|---|---|---|
| 1. Customization | My aphasia card, My Home, My topics | Fit the person's own communication tools to them |
| 2. Preferences | Voice, Language, Appearance | How the app behaves from now on; each row shows its current value |
| 3. Personal data | My data | Back up, restore, share and delete own content |
| 4. Auxiliary action | Print boards | Do something once, with a result outside the app |
| 5. Help and information | Help, About the app | Understand the app, get support, see version and updates |

- **Three intentions, never mixed.** *Customization* changes what the person says and shows. A *preference* is set once and stays in force. An *auxiliary action* changes nothing in the app. A shared topic is no reason for a shared group.
- **Print boards stands alone, directly after My data and before Help.** From 23.12. to 27.12.2026 it was in the first group, because the paper board is a way to communicate too. That sorted by topic instead of intention: between two rows for adapting, it read as one more thing to adapt.
- **It stays directly in the settings**, without a further level, and is the only entry for printing there (section 29). The links on the public “About” page, for professionals and in “Design and evidence” stay.
- **No visible headings.** Every group has a name for screen readers only; a group with one row has the name of that row. All groups look the same.
- **Two entries instead of “My tiles” (Marc, 30.12.2026).** “My tiles” held two tasks: arranging the home page and choosing topics. “My Home” and “My topics” now stand side by side, one tap away, without a page in between and without a link from one to the other. The number of tiles per page stays in “My Home”, because its effect is visible there; it also applies to the topics. The address `#kacheln-anordnen` stays.
- **Changes need a concrete benefit**, because people with aphasia find their way by place and a moved row has to be learned again. A commissioned feature may bring the change it needs; say exactly what moved and why. The tests in `data.test.ts` and `boards.e2e.ts` protect the structure against accidental changes.

## 38. A home page that can be small (27.12.2026)

Approved by Marc. 18 tiles on three pages are too much for some people, and the topics under “Topics” repeated what the home page already showed.

- **Six tiles for a new device:** `hilfe`, `toilette`, `durst`, `schmerzen`, `verstehe`, `noch-einmal`, one page without paging. The other twelve are offered under “Topics”, each on at least one ready-made board (a unit test checks it). That six is the right number has not been tested with people with aphasia.
- **Nobody loses a tile:** `DEFAULT_START_IDS` stays at 18 and is what a device without a stored order shows. A new device gets a stored order instead (`src/lib/new-device.ts`), written before the grid is drawn. New is only who has no value of the app in storage and no service worker, in any language; in doubt a device counts as known. The native apps go by the counter of their recovery copy.
- **Backups:** the untouched six are no content. A file without an order brings all 18 to a new device. The file of a new device never hides one of the twelve on a device in use, because nobody chose to hide them.
- **“Add to Home”** stands in the corner of the large view of a ready-made board, where home tiles have “Edit”. The tile goes to the end, so learned places stay, and it stays on the board too. If it is on the home page, the same place says so as a status, not a button: a second tap must never remove a tile. Removing stays Edit, then Hide.
- **No marks on the small tiles:** a check mark there can be read as “chosen” or “yes”. No selection mode in “Topics”: a tap there always speaks.
- **No buttons for all tiles at once** (Marc, 27.12.2026): neither “Hide all” nor “Show all”. Single tiles are hidden with Edit, then Hide. “Hidden tiles” lists only what somebody hid and is missing while there is nothing; the tiles a new device never showed are marked with `later` in the stored order. No tile is forced; Yes, No and Don’t know are always there.
- **“Reset Home”** (27.12.2026) is a quiet line of text below the tiles in “My Home”, with a full-size tap area: a device that was in use before keeps its 18 tiles, and bringing tiles back one by one was the only way to a small page. It shows the first six in their first order, applies at once and can be undone. Own tiles stay behind them, tile size stays. Hidden while the page already looks like that. For handing a device on there is section 39.
- **Hospital board:** what the home page does not have comes first (`aufstehen`, `erklaeren`, `kalt`, `warm`). Pharmacy got `nicht-das` and `zeit` instead of `langsamer` and `danke-geduld` (both still under Travel), Office got `ja-oder-nein` instead of `mit-mir-reden` (still under Doctor). A sheet has room for nine.

## 39. Resetting the whole app (27.12.2026)

Approved by Marc, first of all for testing: a first start without reinstalling.

- **Place:** second button on the page “Delete my data”, below deleting own content. No row in the settings or in “My data”. Its own question, *Keep* as the main button, the same lock against double taps, a link to the backup.
- **Effect:** own content, arrangement, all settings, the language choice, every offline worker and every offline copy of this website. The device then counts as new (section 38) and starts in the language of the system. Other websites are never touched. The installed app and a browser tab share one storage and are reset together.
- **Order:** the network is checked first, because the offline copy goes too; without it nothing is deleted. Photos and recordings go before texts and settings, so a failure leaves something to try again with.
- **Result:** the order of a new device is written first, then everything else is deleted. Without a stored order for even a moment, another open window answers by storing the 18 tiles again.
- **Native apps:** no network needed. The recovery copy is deleted and stays locked until the next start (`startOver`), otherwise it would bring everything back.

## 40. Personal topics (29.12.2026, simplified on 30.12.2026)

Ordered by Marc. Architecture, data and open questions: [topics.md](topics.md).

- **Entry:** the row “My topics” in the settings, directly below “My Home” (section 37). “Back” leads to the settings. Nothing new on the home page or in “Topics”.
- **One list (Marc, 30.12.2026):** “New topic” and “Choose a template” form a group at the top, reachable without scrolling. Below stands one list of all topics, ready-made and own ones alike, under the heading “Topics”.
- **Templates (Marc, 30.12.2026):** a tap on one of the four applies it to the draft and leads straight back to the list, which is the preview and can be adapted at once. No view of its own for its topics, no “Apply”, no lasting sign of which one was chosen; screen readers hear that it was applied, and “Undo” takes it back in one step. The order never changes.
- **Arranging** follows section 41, for the topics and for the tiles of a topic. There is no mode for it. The order never changes by itself.
- **One page, several views:** list, topic, add tiles, category, picture, symbol, templates. Title and “Back” name the view and where it leads, browser back and Escape do the same, and the focus goes to the title. Going back returns the focus to the row that was opened.
- **Three targets in a row:** the grip only swaps; the wide one with picture, name and arrow opens; the switch only switches and is the only place for the visibility of a topic. The sentence “Choose and arrange your topics” above the list says what it is for instead of a word beside every switch; each switch still has its full name for screen readers. A short line separates the last two. On narrow or strongly enlarged screens the switch moves below.
- **Buttons at the bottom:** side by side as long as both words fit, also with enlarged text. If they need two lines and more than a fifth of the height, they stand below the list instead of covering it. Text and tap targets keep their size.
- **Nothing before “Done”:** “Apply” in a view takes its changes over into the draft, only “Done” in the list saves. Leaving with changes asks first. “Undo” stands beside both buttons and covers switches, order, deletion and templates.
- **Picture of an own topic (Marc, 30.12.2026):** “Change picture” leads to the same three ways as for a tile: take a photo, choose a photo, choose a symbol. A photo fills the square, a symbol is drawn into it.
- **Tiles:** a tap opens “Remove from topic” as a labelled button. The headings “Page 1”, “Page 2” show the board as it will be.
- **Editor:** new tiles use the editor of the home page. There is no second one.

## 41. Arranging: one symbol, one meaning (30.12.2026)

Ordered by Marc. The common pattern for every view in which a person puts something in order.

- **The six dots mean: this can change places.** They stand on the left, before picture and name, and nowhere else in the app, also not as decoration.
- **Two change places, all others stay.** Tapping two grips one after the other and dragging one onto the other do the same. Nothing moves up, so learned positions stay learned. It works across pages.
- **No mode, no “Sort” button.** The grips are there while editing and never while communicating.
- **The chosen one** has a filled grip and a blue frame; a line above the list, which stays visible, says what to tap next. Its wording and the one in the help are the same and stand in `sort-texts.ts`. Tapping it again clears the choice. “Undo” takes back the last swap.
- **Picture and name edit, the switch switches.** Neither ever starts sorting. In “My Home” there is nothing else to do with a tile, so there the whole tile is the target.
- **Finger:** hold for 200 ms, then drag; a swipe that starts on a grip scrolls. Many people with aphasia use only the left hand, whose thumb scrolls right where the grips are. With a mouse dragging starts at once. No result needs dragging.
- **Keyboard and screen reader:** the grip is a button named “{name}: Change position” with a pressed state; the swap is announced, and the focus stays with the element that was chosen first.
- **Size:** the grip of a row is at least 44 px wide and as high as the row. With very large text the switch moves below; nothing shrinks.
- **Aphasia card (Marc, 30.12.2026):** the same list as “My topics”: one white group with dividing lines, grip, picture, words, switch on the right. There is no arrow, because nothing opens; everything but the grip switches. With large text or on narrow phones the words move below picture and switch. Lists that can be arranged have switches; pure lists to choose from, such as thanks or the lock screen contents, keep their ticks.
- **Without “Undo”** where every change is saved at once (aphasia card): the same swap again takes it back.
- **Code:** `swapping()` in `src/lib/client/drag.ts` does all of this. A view marks its elements with `data-swap-item` and `data-swap`, and says how two ids are exchanged. No view has its own way of sorting.

### What can be arranged and what cannot

A: personal content the person arranges. B: choices in a fixed order. C: views and output of something arranged elsewhere. D: navigation and controls in fixed places. Only A gets grips.

| View | Before | What it did | Arranging useful? | Change | Files |
| --- | --- | --- | --- | --- | --- |
| My Home | A: tap two tiles or drag, dots on the right | swapped two | yes | dots on the left, common code, same mark for the chosen one | `arrange.ts`, `drag.ts`, `BoardPage.astro`, `AppLayout.astro` |
| My topics | A: “Reorder” opened a mode | tapping swapped, dragging moved everything in between | yes | mode and button gone, grip in every row, always swaps | `topics-page.ts`, `topics.ts`, `TopicsPage.astro`, `topic-texts.ts` |
| Tiles of a topic | A: tile, then “Up” or “Down” | one place at a time; the dots were only decoration | yes | grip in every row, swaps across pages; “Up”, “Down” and the word beside every switch gone | the same |
| Add tiles, categories, search | B: tick | fixed order of the library; chosen ones go to the end of the topic | no | none | `topics-page.ts` |
| Templates | B: tap | fixed order of the four; one changes only which topics are shown | no | since 30.12.2026 without a preview of its own: the list “My topics” is the preview | `topics-page.ts` |
| Picture and symbol choice | B: tap | fixed order, best matches for the typed word first | no, a search result | none | `home.ts` |
| Hidden tiles | B: tick | order of the library | no | none | `arrange.ts` |
| Edit the aphasia card: main requests, further requests, difficulties | B: tick | always in the order of `REQUEST_IDS` and `DIFFICULT_IDS` | yes, since the second order of 30.12.2026 | now A: grip and switch in every row as in “My topics”, swaps within the group | `card.ts`, `client/card.ts`, `CardSortList.astro` |
| Edit the aphasia card: explanation, own request, personal details, thanks | B: choose one, tick, text fields | fixed places | no | none | `MyCardEditPage.astro` |
| Lock screen contents | B: tick | order of the card | in the card editor | follows the order of the person | `card.ts` |
| Language, voice, appearance, tile size | B: choose one | languages by name, voices by quality | no | none | `voice.ts` |
| Passing on and receiving tiles | B: tick | received ones go to the end | no | none | `tile-share` |
| Home page | C | order from “My Home” | in “My Home” | none | `order.ts` |
| Topics, personal topic | C | order from “My topics” | in “My topics” | none | `topic-board.ts` |
| Print Home, PDF, native print | C | the same stored order as the home page | in “My Home” | none, now tested | `board-print.ts` |
| Aphasia card, public card, picture, PDF, print, emergency text | C | order of the card; the emergency text puts the own request first on purpose | in the card editor | follow the order of the person | `card.ts`, `card-pdf.ts` |
| Backup | C | carries both orders | – | none | `backup.ts` |
| Public boards, their PDFs and QR codes | C | editorial order | no | none | `board-ids.ts` |
| Settings, bottom bar, headers, website | D | fixed | no | none | – |
| Yes, No, Don't know | D | fixed | no | none | – |

### Order of the aphasia card (30.12.2026)

Ordered by Marc: helpers read the first line first, so the person decides what stands there.

- **Stored** as `order` in the card, with the ids of all statements, switched on or not: `order.bitten` for the requests, `order.schwer` for the difficulties. A list is only stored if it differs from the standard order, so an unchanged card stays an unchanged card and older cards and backups need no migration.
- **Read** through `cardOrder()`: unknown and double ids drop out, missing ones go to the end of their group, no statement gets into another group. `cleanCard()` puts the chosen ones into this order, and every output takes them from there: card, reading aloud, picture, PDF, print, lock screen, emergency text, backup.
- **Lock screen:** a selection the person has made stays the same selection, in the new order. Without one, the first three requests of the card are suggested, as before; whoever moves another request to the top gets that one suggested. If space runs out, the last request goes first. Names and phone numbers keep their own consent.
- **Public card:** a visitor without an own card sees the standard card.

## 42. One vocabulary, one symbol (30.12.2026)

Marc's decision before the first store release. The glossary and its rules are in `AGENTS.md`, the names in 13 languages and the symbols in `src/lib/terms.ts`.

| Before | Now | Why |
|---|---|---|
| More words | Topics | the page offers topics, and the settings already called them “My topics” |
| My start page (English), Ma page d’accueil | My Home, Mon accueil | short, and the usual word on a phone |
| Show in “More words” | Show | the page it stands on says where |
| Auf Startseite | Auf der Startseite | complete German |
| Print my board | Print Home | it prints the home page |
| “board” for the personal tiles, in help, first steps and sharing | Home | “board” now only means the public ones |

- **Symbols:** four tiles for the home page, the list for topics, the card for the aphasia card. The app shortcut for topics shows the list too. Before, the four tiles stood for both the topics and the home page.
- **Not a destination:** “Large keys” in Write and “Choose symbol” in the tile editor also show four squares. They are actions inside a page and were left alone.
- **Screen readers** read the visible name of the way to the topics; the longer hidden name is gone.
- **English topic “At home”:** the short title of “Home and family” would otherwise have been the same word as the home page.
- **Unchanged:** addresses, storage keys, identifiers in the code, positions, the public boards and their texts. The texts of the website followed on the same day (section 44).
- `terms.test.ts` protects names and symbols in all languages.

## Text size and zoom in the native apps

Pinch zoom is enabled. The system text size scales all `rem` values (100 to 200 %): on iOS read from the system body style, on Android from the font scale, with the WebView's text zoom off. From 150 % `<html>` carries `app-large-font`: the bottom bar labels stay at 17 px, as iOS tab bars do not grow with Dynamic Type, the board's page buttons are no longer sticky, and below 600 px the board has one column.

## 43. Word breaks: words stay whole (30.12.2026)

Binding (Marc, 30.12.2026). People with aphasia read a word as a shape; “Krankenha / us” is not a word to them.

**The rule**

1. Lines break between words. A word of up to 15 letters is never broken, up to 150 % text size, from 320 px to the desktop frame, in all 13 languages. At 200 % on a phone about 16 letters fit into a line: there the rule holds for words of up to 10 letters.
2. If a word does not fit, the layout gives way, in this order: less empty space, a slightly smaller picture, then a neighbour (symbol, switch, button) moves to another line. The text size stays; only words on tiles and in “My Home” are capped at the width of the tile.
3. Longer words may be hyphenated, with at least six letters on both sides. In paragraphs, which have the whole line to themselves, this starts at 22 characters including punctuation, so “Kommunikationshilfe” stays whole; in rows beside a symbol it starts at 18, because a word that does not fit there would otherwise break without a hyphen. The limits stand once, in `src/styles/global.css` (`hyphenate-limit-chars`, and the two `-webkit-` lengths for older versions of Safari; checked in Safari on iOS 27.3). Components do not set limits of their own.
4. Breaking anywhere is the last resort for what fits nowhere: addresses and very long own words.
5. No fixes for single words and no soft hyphens for new texts. The Ukrainian “Налаштування” in the bottom bar is whole: on screens 320 px wide that row has 15 px letters, in the side bar of a phone in landscape 13 px like all others.
6. Text at 200 % on a phone has one block of rules at the end of `src/styles/global.css` (`max-width: 13.5em`): symbols move above the words, side margins shrink, headings and button labels are capped at the width of the screen. The native apps set the text size on `<html>`, which media queries do not see; there `native/web/font-size.ts` turns every `max-width` limit in `em` into pixels. The large view shrinks its text until the longest word fits, down to 32 px.

**The pattern for rows with several parts.** The text gets `flex: 1 1 min-content; min-width: 0; overflow-wrap: break-word`, the row `flex-wrap: wrap`. The longest word then decides whether the neighbour still fits. Not `overflow-wrap: anywhere` here: it tells the browser that a single letter is enough, so the row never wraps and the word breaks instead. That was the cause of the broken topic names. Examples: `.app-topic-row`, `.app-arrange-word`.

**Check.** `layoutFaults()` in `e2e/layout-audit.ts` reports “word broken” on every page, in every dialog and on every tile size, also in Inter, the font that Android and Linux show and that is wider than the fonts of Apple. The view with 150 % text always uses Inter, otherwise a Mac misses what CI finds. Side margins that grow with the text are capped at 4 to 20 px where a word needs the room (tiles, “My Home”, website).

## Automated layout check

`e2e/layout.e2e.ts` opens every built page and every state of the board in all languages, from 320 px to desktop, in portrait and landscape, light and dark, with text up to 200 %. `e2e/layout-audit.ts` measures instead of comparing screenshots: text cut off, words torn apart, page too wide, controls smaller than 44 px, overlapping or unreachable controls, tiles that jump while loading. There are no reference images to maintain. One test feeds it deliberately broken pages, so that the check itself cannot silently stop working.

- A new page is included by itself. A new dialog or state needs one line in `STATES`.
- A fault that is intended is an exception in the check, with the reason beside it.
- It cannot judge whether something looks good, and it runs in Chromium only. Safari and real devices stay on the list in `device-test-checklist.md`.

The finding of 22.12.2026 (long words broke at 200 % text and 320 px) is resolved: the check now rejects broken words there too, in Inter, for words of up to 10 letters (section 43). Only the view with the widest font of all leaves words out.

**Version line (26.12.2026, replaced on 27.12.2026).** See section 36: the long press on the version is gone.

## 44. One product, said the same way everywhere (30.12.2026)

Ordered by Marc before the first store release, because help and website had fallen behind the app. Rules: `AGENTS.md`, “Help, website and marketing”.

- **Help follows the settings.** “My Home” (`guide-own-tiles`) takes in “Create your own tiles” and “Arrange tiles”; “My topics” (`guide-topics`) is new. The number of entries stays the same. Both carry the name and symbol of their settings entry. `guide-arrange` stays reachable and shows “My Home”, without a redirect, because one would work neither offline nor in the store apps.
- **Names of buttons** in the help are filled in from the labels of the app, so they cannot drift.
- **One sorting explanation:** the first sentence stands on the screen, both stand in the help. Only the noun differs: tiles, topics, statements.
- **A template** is described as a prepared selection for “My topics” and nowhere as something of its own.
- **Links are called after the page they open.** “Topics” leads to `/boards/`, which shows the topics of the person; the printable communication boards have their own page and name.
- **The stable order is a design principle.** The professional page says that positions stay until the person changes them, and does not claim an effect.
- **“All features”** on *About* is the complete inventory in nine entries; the visible page has no list of features.
- `editorial.test.ts` compares screen, help, website and professional page in all languages.

## 45. Dictation at the text field (31.12.2026)

Ordered by Marc. For people who can say something more easily than spell it.

- **One labelled button at the field**, never a symbol alone. A tap starts, a tap stops; no holding, no automatic end by the app before 60 seconds.
- **Text area:** a strip inside the frame, below the text, so the button never covers words. **Single line:** the button stands beside the field; at large text it moves below.
- **“Stop” stands where “Dictate” stood.** The preview always takes two lines (one with the large keys), so nothing moves while words arrive. With the large keys or the keyboard open, “Show and read aloud” stays visible.
- **The words are a suggestion.** They reach the field only after “Stop” and can be changed. Nothing is saved, sent, spoken or opened by dictating. “Cancel”, typing or leaving discards them.
- **Hidden instead of disabled** where the device cannot recognise the language by itself: no dead button, no hint about something the person cannot change.
- **In the browser** the first tap fetches the language once. The strip says so, typing goes on, and “Ready” asks for a second tap: the microphone never opens by itself.
- **Speech in and speech out are told apart by their words** (Marc, 31.12.2026): “Dictate” is only what the person says, “read aloud” only what the app says. The main button of “Write” is therefore called “Show and read aloud”, no longer “Show and speak”; without a voice it stays “Show large”.
- No own setting, no page, no entry in the navigation.

## 46. “Read”: preview experiment (31.12.2026)

Photograph, choose or paste a text, see it large and have it read aloud. Built behind a build flag for the preview only;
production and the native apps contain nothing of it. Concept, isolation, the text recognition with its measurements and
limits, the bar with four entries and what is open before production: `docs/reading.md`. Services, ways and privacy
rules for “Einfacher erklären” and “Wort finden”, the interfaces of phones and browsers and the evaluation set:
`docs/ai-providers.md`.

- The bar of the experiment has four entries in two pairs. Where one row is too narrow, the second pair moves below the
  first as a whole; letters and tap targets keep their size (“Word breaks”, section 43).
- The order Schreiben, Zeichnen, Lesen, Einstellungen moves two learned places and is approved for the preview only.
- Every text from a photo says that a word may be wrong and offers the original: the recognition's own confidence does
  not tell a wrong number from a right one.

## 47. Larger text and high contrast (02.01.2027)

Ordered by Marc. Two switches below the choice of Light, Dark and System on the page “Appearance”; no new row in the settings, whose value stays the appearance. Both are off by default and independent of the appearance and of each other.

- **Why larger text, although there is a tile size:** the tile size (“My Home”) changes how many tiles a page has. It does nothing for settings, help, writing and the card, and a web app on the iPhone does not follow the system text size.
- **Pages without tiles** grow by 25 %, on top of the text size of the browser or system and up to 200 %, the limit of section 43. Whoever already has 200 % sees no further change.
- **Pages with tiles** (`data-app-tile-board` on `<html>`) keep all measures: bars, tiles and places stay to the pixel, as iOS tab bars do not grow either. Only the words on tiles and, where the three words are short, the answers grow into the room they have. A first version that scaled the board too broke the bottom bar into two rows and shrank the pictures by a third. Sheets opened on the board, such as the tile editor, therefore keep their text size.
- **High contrast** replaces only the `--tfw-*` colours: text at least 7:1, lines, arrows and switches at least 3:1, and an outline around the groups of the settings. States keep their symbols; no meaning is carried by colour alone. Yes and No keep their green and red. It does not follow “Increase Contrast” of the device, so that nobody's screen changes without their doing.
- **Never changed:** print, PDF and the lock screen picture. All rules sit in `@media screen`.
- **Storage:** `navigator-sprechhilfe-grosse-schrift` and `navigator-sprechhilfe-hoher-kontrast`, `an` or missing. `APPEARANCE_SCRIPT` sets the classes before the first paint. In the backup `grosseSchrift` and `hoherKontrast`, only when on; loading never switches them off. “Delete my data” keeps them, resetting the whole app removes them.
- **Checks:** `appearance.test.ts` (contrast of the tokens), `appearance.e2e.ts` (places on the board in 13 languages and five sizes), `layout.e2e.ts` (every page with larger text, also on top of 150 % browser text).

## 48. Suggesting frequent tiles: preview experiment (02.01.2027)

Ordered by Marc. One switch in “My Home”, between the tile size and the tiles, and below it at most one suggested tile with two answers. Off by default, only in the preview build. It reuses the switch of section 47, the button “To home” of the large view and the draft of “My Home”: “Undo” takes an answer back, only “Done” saves. Nothing appears on the board itself. Decision, rules, data and open questions: `docs/suggestions.md`.

## 49. Introduction on the first visit (02.01.2027)

Ordered by Marc; revised the same day after his review. The first version filled the whole screen and was taken for a screen of the app. Now a small welcome card lies over the visible board. Reasons, evidence and questions for the trial: `research-evidence.md`, “First use”. State of the product, not a permanent rule.

- **Content:** “Quick introduction”, “Welcome!”, one sentence, then the functions in the order of the screen: pictures (emphasised), aphasia card, Topics, Write and Draw, Read, Settings. The headings “At the top” and “At the bottom” are gone: the board is visible behind the card. Names and symbols come from the sources of the real buttons, so they cannot drift apart. “Read” follows `READING`, the flag of the navigation; the store apps therefore do not mention it. Partners, AI services and experiments are never mentioned.
- **Look:** the pattern of the confirmation (`app-alarm`): the dialog fills the app and darkens it lightly, the card in it has its own surface, outline and shadow. No movement, except the wave while it reads aloud. Rows have no outline or arrow, because they are no buttons. On small screens and with large text the card takes more room and its text scrolls; text is never made smaller. “Try it now” stands below the text, at least 56 px high. The lower edge of the card has a fixed place, so the button does not move when “Read aloud” appears late.
- **Who gets it:** a device whose stored home page is still exactly the untouched one of a first visit (section 38) and that has no other stored value of the app. A missing order means a known device or blocked storage: no introduction. Only the board shows it, never another page or an address with `#`.
- **On the computer beside the website:** a visit opens and stores nothing. “Try it” does not open it either, because who wants to try should not have to read first. It leads to the board; on the board itself it moves the focus to the phone frame and shows that with a ring, without activating a tile (`client/try-app.ts`). The introduction is offered as a quiet link, “Quick introduction”, below the instruction in the column, at any time and as often as wanted. “Close” gives the focus back to the link, “Try it now” to the app. A partner changes none of this. Only the phone frame is darkened; a click on the website closes it, a click inside the frame beside the card does nothing. The installed app on a computer and a window without the website column behave like a phone.
- **Closing:** “Close”, “Try it now”, Escape or Android Back. `navigator-sprechhilfe-erstinfo` is then set; the first large view, the aphasia card and opening it by hand set it too, and `appIntroSeen` holds the same for the running page. If nothing can be stored, it stays closed until the page is loaded again.
- **Read aloud:** the existing speech, never by itself. The button has the states of the large view: “Read aloud”, while speaking the wave with “Stop”, afterwards “Read aloud again”. It stays outlined, because “Try it now” is the main action. The text has no bundled recording, so the button is there only if the device has a voice for the language or one was downloaded; otherwise it takes no room. The focus starts on the text, so a screen reader reads it once.
- **Again:** first row of Settings → Help, “How the app works”, opens the same component; there “Close” leads back to the help. Settings and home page have no new entry.
- **Data:** the mark is a technical setting. “Delete my data” keeps it, “Reset the whole app” removes it and the introduction appears again. The backup does not contain it; loading one on a new device counts as use. The recovery copy of the apps holds it.
- **Files:** `FirstUse.astro`, `first-use.ts` (decision before the first paint), `client/first-use.ts`, `client/try-app.ts`, `first-use-texts.ts`. Checks: `first-use.test.ts`, `first-use.e2e.ts`, `native/start.e2e.ts`.
