# Entwicklungsprotokoll (bis 2026-12-10)

Archive of the detailed development notes from the first two project days. From version 1.0.0 onward, `CHANGELOG.md` holds the user-facing release history.

## Settings: „Meine Sätze“ (My sentences) instead of „Eigene Aussagen“ (Own statements) (2026-12-10)

- The settings item is now called „Meine Sätze“, like the „Sätze“ (Sentences) tab and matching „Meine Aphasiekarte“ (My aphasia card). Editor, buttons and hints also say „Satz“ (sentence) instead of „Aussage“ (statement); in the other languages the item is now a noun instead of a verb.
- The item's icon is the same as the „Sätze“ tab's (list instead of tile grid).

## Writing a message: keyboard switch stays in place (2026-12-10)

- With „Große Tasten“ (Large keys) on, the way back („Normale Tastatur“, Normal keyboard) sat below the key field, often behind the tab bar. Many people therefore tapped „Zurück“ (Back) and unintentionally left the whole view.
- In both states the switch now sits directly below „Löschen“ (Delete), above the key field: „Große Tasten (ABC & 123)“ ↔ „Normale Tastatur“. „Zurück“ still always leaves „Nachricht schreiben“ (Write a message).

## Sentences: speaker icon back at a fixed size (2026-12-10)

- When the feature set was reduced, the size rule for the speaker icon in the sentence list was accidentally dropped. As a result, custom sentences showed a huge icon that bloated the row, while the default sentences showed it too small. The rule (1.25 rem, blue) has been restored.

## Phone frame on desktop: no overflow when switching tabs (2026-12-10)

- When switching between *Start*, *Sätze* and *Einstellungen* (Settings), the content list and square edges briefly stuck out beyond the rounded phone frame. Cause: header, content and tab bar each had their own View Transition names; the browser paints such parts as separate layers without the frame's clip.
- On desktop, the whole screen inside the frame now switches as a single layer (`sh-geraet`), with the same short cross-fade. Behavior on phones is unchanged.

## Consistent reduction of the feature set (2026-12-10)

### Removed features
- **Sentences (*Phrases*):** Removed „Weitere Aussagen“ (More statements), the complete 107-statement library from the regular communication interface, search, category filter, history filter (*Zuletzt verwendet*, Recently used) and dynamically shifting controls.
- **Settings & management:** Removed „Aussagen hinzufügen“ (Add statements), separate management lists for *Home* and *Phrases*, sort mode, drag-and-drop, numbered target positions, page groupings and separate visibility management.

### Retained & simplified structure
- **Main navigation:** Only *Start / Home*, *Sätze / Phrases* and *Einstellungen / Settings*.
- **Start:** Unchanged communication board with aphasia card, *Ja / Nein / Weiß nicht* and 12 default tiles (6 per grid page); optional personal tiles are appended at the end.
- **Sentences:** Fixed base set of 6 conversation statements (*Bitte langsamer.*, *Fragen Sie mich mit Ja oder Nein.*, *Das meine ich nicht.*, *Ich möchte selbst entscheiden.*, *Ich möchte mitreden.*, *Bitte sprechen Sie mit mir, nicht nur mit meiner Begleitung.*) plus personal additions; only the statement area scrolls when needed, while the answer group, *Nachricht schreiben* and main navigation stay stable.
- **Own statements:** A single management list under *Einstellungen → Eigene Aussagen* with *+ Neue Aussage*, personal statements (image/photo, full sentence, edit icon) and a shared editor for creating and editing, including the optional switch *Auch auf Start anzeigen*.
- **Privacy & migration:** Existing personal sentences, photos, custom tile assignments, orders, aphasia card, language/voice settings and backups are fully preserved; the 107-statement data base and audio resources are technically kept for compatibility and backups.
- **Quality assurance:** `ASTRO_TELEMETRY_DISABLED=1 npm run check`, `npm run lint`, `ASTRO_TELEMETRY_DISABLED=1 npm run build` (305 pages, all 9 languages) and `npm run test` (13 test files, 430 tests, 0 skipped) passed.

## UX polish for personal statements

- Management rows show the complete spoken text with pictogram or photo and a uniformly aligned pencil. „Aussagen hinzufügen“ adds to the personal collection. Assignment to the home page happens in the editor.
- Creating and editing use the same editor with a multi-line sentence field, shared image selection and a home-page switch. Short text and tile preview appear when assignment is active. The way back asks about unsaved changes.
- Both orders can be changed directly in management via drag handles or numbered target positions. „Weitere Aussagen“ sits at the end of the short communication list. „Nachricht schreiben“ stays pinned.
- Check, lint, build and 436 tests succeeded. Mobile Chromium check with default and personalized data, image selection, offline reload and photo recovery in a separate profile.

## Personal statements

- „Sätze“ starts with a personal selection. The full vocabulary remains reachable when needed.
- Management shows the short statement list and the Home tiles. Tiles can be moved to a target position in one continuous list.

## Customizing the personal home page more easily (2026-12-10)

- A single list, organized by grid pages, shows the visible statements. „Bearbeiten“ (Edit) opens the actions for removing and moving within it. „Fertig“ (Done) ends the mode. The separate sort window and the visibility switches are dropped.
- „Aussagen hinzufügen“ opens its own view in settings. Plus adds a statement directly at the end. Adding and removing offer „Rückgängig“ (Undo). Even the last tile may be removed. Removed custom sentences and photos can be edited in the selection.
- Search and the labeled category filter sit side by side on „Sätze“ and in the selection when the width allows.
- Local acceptance with 433 automated tests and mobile Chromium. Checked, among other things: sorting across page boundaries, focus, undo, personal sentences and photos, offline access and enlarged text.


## Consistent simplification of the communication interface: Home | Phrases | Settings (2026-12-10)

### New main navigation & direct entry to sentences (*Phrases*)
- **Main navigation (`sprechhilfe.ts`, `sprechhilfe-texte/*.ts`):** All 9 language versions switched from *Home | Say more | Settings* to *Home | Phrases | Settings* (DE: *Start | Sätze | Einstellungen*, FR: *Accueil | Phrases | Réglages*, ES: *Inicio | Frases | Ajustes*, IT: *Inizio | Frasi | Impostazioni*, NL: *Start | Zinnen | Instellingen*, PL: *Start | Zdania | Ustawienia*, PT: *Início | Frases | Definições*, SV: *Start | Fraser | Inställningar*) with an unambiguous list icon (`ph:list-bullets-bold` / `ph:list-bullets-fill`).
- **Direct full statement list (`SeiteSchreiben.astro`, `sprechhilfe-schreiben.ts`):** The upstream *Say-more* menu and the collective *Communication tools* menu were removed entirely. Tapping *Phrases* immediately shows *Ja / Nein / Weiß nicht*, the search field, the category selection (including *Zuletzt verwendet* with *Leeren* (Clear) & *Rückgängig*), all statements with pictogram or intensity circle on the left, only the full spoken sentence and a subtle speaker icon on the right (no navigation arrows), plus the pinned action **Write a message** (*Nachricht schreiben*).
- **Shared personalization (`sprechhilfe-bestand.ts`, `sprechhilfe-schreiben.ts`):** *Home* and *Phrases* access the same local user data in sync. Unfiltered, visible personal Home statements appear in the same order at the start of the list, followed by all remaining library statements without duplicates; changed sentence texts/pictograms, custom sentences and personal photos are consistent in both views.

### Integration of former communication tools & sentence templates
- **Central statement library extended to 107 statements (`sprechhilfe-bibliothek.ts`):**
  - *Topic* (6 statements: `thema-person`, `thema-ort`, `thema-zeit`, `thema-problem`, `thema-frage`, `thema-schoen`) integrated with original pictograms.
  - *How much?* (3 intensity statements: `skala-wenig`, `skala-mittel`, `skala-viel` with `stufe: 0 | 1 | 2`) integrated, including a non-diagnostic visual circle scale.
  - *Sentence starters* (33 deduplicated full sentences, avoiding 13 duplicates of default statements, including index mapping for FR/IT and short keywords ≤ 16 characters in `vorlagenWoerter`) integrated. All spoken sentence texts and `.m4a` audio files remain compatible unchanged.
- **Categories instead of folders (`SeiteSituation.astro`, `SeiteGespraech.astro`, `SeiteGespraechOrdner.astro`):** The 6 everyday situations and former tool pages remain as compatible legacy URLs and delegate directly to the filtered *Phrases* view.

### Settings (*Customize Home*) & migration of the list preference
- **Customize home page (`EigeneVerwaltung.astro`, `sprechhilfe-startseite.ts`):** *Customize tiles* renamed to *Customize Home* (*Startseite anpassen*), *Tiles or list* removed from the regular configuration area, and the action order streamlined to *+ Choose phrases*, *Add your own phrase*, *Change order* and *My Home phrases*.
- **Compatible list migration (`SprechhilfeRahmen.astro`, `sprechhilfe-ordnung.ts`, `sprechhilfe.ts`):** Existing users with a stored list preference (`navigator-sprechhilfe-ansicht = 'liste'`) are redirected to *Phrases* before first paint when entering *Home*, get direct access to *Meine Aphasiekarte* above *Ja / Nein / Weiß nicht* there, and can deliberately switch to the tile grid via the *Home* tab.
- **Offline worker & manifest (`sprechhilfe-worker.ts`):** Cache versions of all 9 languages bumped and app shortcuts to *Phrases* and *Write a message* updated.

### Quality assurance, browser check & open points for user tests
- **Automated checks:** `ASTRO_TELEMETRY_DISABLED=1 npm run check`, `npm run lint`, `ASTRO_TELEMETRY_DISABLED=1 npm run build` (305 pages, all 9 languages) and `npm run test` (13 test files, 432 tests, 0 skipped) passed.
- **Mobile browser test (`390×844`):** All 7 core tasks (help, thirst, sadness, find a statement, add a statement to Home, write a personal message, show the aphasia card) as well as the list migration via `/help/display/` verified with 0 console errors and 0 px horizontal overflow. Observed friction points: (1) The 500 ms mis-tap lock (`sperreNachOeffnen`) in the full-screen dialog requires a second tap when tapping back very quickly; (2) longer keywords such as *„Don’t understand“* are truncated with an ellipsis in the *Change order* sheet at 390 px (`Don’t unders…`).
- **Remaining risks & open questions for user tests:** (1) Do older users with aphasia find the search/category filters on *Phrases* calm enough despite 107 entries, or would they benefit from fewer filter categories? (2) Is the pinned *Write a message* action at the bottom of *Phrases* hit reliably next to the tab bar even with motor impairments? (3) Is the 500 ms protection lock when closing the full-screen display perceived by affected people as protection or as delay?

## Simplifying the information architecture and data model (2026-12-10)

### Central statement library & simplified data model
- **Decoupling from the location/folder scheme (`src/lib/sprechhilfe-bibliothek.ts`):** All 65 regular communication statements are now modeled centrally with stable, language-independent IDs, pictograms, language versions and multiple categories (`KATEGORIE_IDS`, 10 categories).
- **Collision resolution & deduplication:** The 7 former symbol/ID collisions (`danke-familie` vs. `danke-geduld`, `rezept-neu` vs. `rezept-haben`, `langsamer` vs. `arzt-langsamer`, `aufschreiben` vs. `arzt-aufschreiben`, `zeit` vs. `amt-zeit`, `toilette` vs. `wo-toilette`, `nach-hause` vs. `zuhause`) were cleanly separated or deduplicated across language versions. All spoken sentence texts and `.m4a` audio files remain compatible unchanged.

### New home page & extended personalization
- **Unified home page (`SeiteTafel.astro`, `Raster.astro`):** Every communication tile on **Start** triggers a statement immediately (no folder, topic or tool tiles, no navigation arrows). New users get two 2×3 grid pages (page 1: *Hilfe*, *Toilette*, *Durst*, *Schmerzen*, *Verstehe nicht*, *Noch einmal*; page 2: *Hunger*, *Mehr Zeit*, *Traurig*, *Freude*, *Gefällt mir*, *Gefällt nicht*). With at most 6 tiles, the paging navigation disappears automatically. Aphasia card and *Ja / Nein / Weiß nicht* stay visible at the top on all pages.
- **Statement library in „Kacheln anpassen“ (Customize tiles) (`EigeneVerwaltung.astro`, `sprechhilfe-startseite.ts`):** *Weitere Aussagen auswählen* now opens up all 65 statements with search, 10 categories, multi-select, full statement and duplicate protection (*Bereits hinzugefügt*, Already added). The obsolete topic dialog (`themaBlatt`) and the group *Themenbereiche & Werkzeuge* were removed.
- **No configuration actions on active boards:** The *Ordnen* (Arrange) button was removed from `SeiteSituation.astro` and `SeiteGespraechOrdner.astro`; existing user sort orders are still applied read-only.

### „Mehr sagen“ (Say more) area & everyday situations
- **Bundled structure (`SeiteSchreiben.astro`, `sprechhilfe-schreiben.ts`):** *Mehr sagen* now leads to *Weitere Aussagen* (searchable and filterable statement library + sentence starters), *Selbst schreiben*, *Kommunikationshilfen* (*Thema*, *Wie sehr?*, *Nachfragen*), *Zuletzt verwendet* and the optional, flat access to the 6 everyday situations.
- **Situations as views of the same library (`SeiteSituation.astro`):** All 6 everyday situations draw directly from `situationsAussagen()` of the central library without redundant vocabulary stocks and return to *Mehr sagen* via *Zurück*.

### Migration, tests & open points for user tests
- **Idempotent migration (`sprechhilfe-ordnung.ts`, `sprechhilfe-sicherung.ts`):** Unchanged default configurations adopt the new 2×6 home page; individual home pages and older `version: 1` backups keep all direct statements, custom sentences, photos and positions without expanding old folders. Colliding situation IDs are migrated automatically to the new library IDs.
- **Quality assurance:** `ASTRO_TELEMETRY_DISABLED=1 npm run check`, `npm run lint`, `ASTRO_TELEMETRY_DISABLED=1 npm run build` (305 pages, all 9 languages) and `npm run test` (13 test files, 431 tests, 0 skipped) passed.
- **Remaining risks & open questions for the user tests:** (1) Is the two-stage split on Start (12 basic statements) enough for first contact without overwhelming, or are certain everyday statements (e.g. *Kalt* / *Müde* / *Danke*) missing already on page 2? (2) Do relatives find the access to the 53 further statements under *Einstellungen → Kacheln anpassen → Weitere Aussagen auswählen* and to the everyday situations under *Mehr sagen* intuitive? (3) Does pure readability without an *Ordnen* button on situation pages hold up?

## Optimizing the communication interface (2026-12-10)

- **Aphasia card in first position (`SeiteTafel.astro`, `SprechhilfeRahmen.astro`):** The horizontal entry *Meine Aphasiekarte* now sits directly below the page heading and immediately above *Ja / Nein / Weiß nicht* (visible on all grid pages of the start view).
- **Neutral answer group (`SprechhilfeRahmen.astro`):** *Ja*, *Nein* and *Weiß nicht* now use uniform neutral surfaces (`--sh-flaeche`), borders (`--sh-linie`) and icon/text colors (`--sh-tinte`) without red/green backgrounds, with clear blue tap feedback.
- **Answer group on further communication boards (`SeiteSituation.astro`, `SeiteGespraechOrdner.astro`, `SeiteGespraech.astro`):** `jaNein` is now available on all active communication boards (hidden in sort mode), while settings, information and input pages stay free of it.
- **Documentation & tests:** Added `bildAlt` in `sprechhilfe-ueber.ts`, design system documentation (`docs/ios-hig-audit-and-design-system.md` including Umami evaluation concept and qualitative user test guide), cache versions (`sprechhilfe-worker.ts`) and regression tests.

## Simplifying settings further (2026-12-10)

### Settings overview & „Kacheln anpassen“
- **Settings overview reduced to 4 + 1 (`SeiteHilfe.astro`):** The first group contains only *Meine Aphasiekarte*, *Kacheln anpassen*, *Stimme* (Voice) and *Sprache* (Language); the second group contains *Hilfe und Informationen*.
- **Display selection integrated (`EigeneVerwaltung.astro`, `SeiteAnzeige.astro`):** *Kacheln oder Liste* is now the first row (with current value and chevron) under *Kacheln anpassen*, followed by *Eigenen Satz hinzufügen*, *Reihenfolge ändern*, *Weitere Aussagen auswählen* and the calmed tile list. The existing display URL (`/help/display/` or per language) is fully preserved; the back button now leads directly back to *Kacheln anpassen* (`#bearbeiten`).
- **Calmed tile rows & combined sort mode (`sprechhilfe-startseite.ts`):** In the normal state, the image/text area of the row opens editing, the visibility switch stays separate, and permanent drag handles are dropped. In sort mode (*Reihenfolge ändern*), drag-and-drop (`.sh-griff`) as well as large `↑`/`↓` buttons and keyboard arrows are available; visibility switches and edit actions are hidden meanwhile.
- **Localization & offline worker:** All 9 language versions unified on *Kacheln anpassen* (*Customize tiles*, *Personnaliser les cases*, etc.); cache versions in `sprechhilfe-worker.ts` updated.

## Simplifying the information architecture & personalization (2026-12-10)

### Initial problem & new information architecture
- **Dissolving the Talk collective folder (`SeiteTafel.astro`, `Raster.astro`, `SeiteGespraechOrdner.astro`):** The oversized horizontal *Talk* tile and the additional navigation level via *Conversation* were dissolved.
- **Even 2×3 communication grid:** Three equal default pages with six equally sized tiles each:
  - **Page 1 (Immediate communication):** *Help*, *Toilet*, *Thirst*, *Pain*, *Don’t understand*, *Say again*, all six tiles trigger a statement directly.
  - **Page 2 (Supporting understanding):** *More time*, *Speak slowly*, *Write it down*, *Not what I mean*, *Topic* (`→`), *How much?* (`→`).
  - **Page 3 (Everyday situations):** *At home* (`→`), *Care* (`→`), *Doctor* (`→`), *Offices* (`→`), *Shops* (`→`), *Out* (`→`).
- **Unambiguous tile types (`art?: 'aussage' | 'thema' | 'werkzeug'`):** Direct statements, situational topic areas and specialized tools are clearly distinguished internally and in personalization; the personal aphasia card remains unchanged as a standalone horizontal area above the grid.
- **Preserving all conversation content & compatibility:** The remaining conversation statements (*Please wait*, *That is nearly right*, *Please ask me yes or no questions*, *Please show me*) can be added directly to the home page via *Choose more phrases* and are available under *Say more → Find a phrase → Conversation phrases*. Existing URLs (`/conversation/`, `/ask/`) remain as compatible transition pages; `/topic/` and `/how-much/` lead straight back to Home.

### Personalization (*Edit home* / *Startseite anpassen*)
- **Grouped overview (`EigeneVerwaltung.astro`, `sprechhilfe-startseite.ts`):** Separation into *Communication phrases* and *Topics and tools*, without permanent drag-and-drop handles in the default rows.
- **Type-specific edit dialogs:**
  - *Direct statement:* Correct tile preview including default pictogram, *Word on the tile*, *What I want to say*, *Picture* (*Change picture*), *Listen* (plays the current input text) and *Save*.
  - *Topic area & tool:* Standalone dialog with tile preview (`→`), *Show on home* switch and direct entry *Edit phrases* into the arrange mode of the respective page (`#ordnen`); no unsuitable sentence editor for the *How much?* intensity scale.
- **More statements & order:** *Choose more phrases* appends selected statements at the end without shifting existing positions and protects against duplicates (*Already on home*). *Change tile order* groups visible tiles by page and offers large `↑`/`↓` buttons.

### Data migration, tests & limitations
- **Idempotent migration (`sprechhilfe-ordnung.ts`, `sprechhilfe-sicherung.ts`):** Unchanged default configurations adopt the new 3×6 grid; existing personal configurations with `gespraech` keep all custom sentences, photos and positions. If `gespraech` was hidden, the 8 new conversation tiles stay hidden; if it was visible, they are appended at the end. Old backup files (`version: 1`) are migrated automatically on import.
- **Quality assurance:** `ASTRO_TELEMETRY_DISABLED=1 npm run check`, `npm run lint`, `ASTRO_TELEMETRY_DISABLED=1 npm run build` and `npm run test` (12 test files, 409 tests) passed.
- **Scope:** The new default layout is a professionally grounded product hypothesis (Light et al. 2019; ASHA; Gomez-Hernandez et al. 2023) and does not replace a clinical evaluation with affected people.

## Personal aphasia card V2 (2026-12-10)

### Personal digital aphasia ID
- **Home screen (`SeiteTafel.astro`, `Raster.astro`, `sprechhilfe-kacheln.ts`):** Aphasia card detached from the tile array and placed as a standalone horizontal area directly below *Yes / No / Don’t know*. Remains reachable on all communication pages; opens the card immediately and silently. *Talk* integrated as a compact horizontal tile on page 1.
- **Unified ID component (`AphasieKarte.astro`):** Flat dark-blue card header (`#063C70`), white card body, subtle border, clear explanation (*„Aphasia affects my ability to use and understand language. Aphasia itself does not affect intelligence.“*), optional communication difficulties, selected communication wishes and voluntary personal details.
- **Deliberate speech output (`SprechhilfeRahmen.astro`, `sprechhilfe.ts`, `sprechhilfe-karte.ts`):** No automatic speech output when opening the card. Deliberate reading aloud via a primary **Read aloud** / **Stop** button outside the card and a secondary **Back** button. The read-aloud text covers title, explanation, selected communication difficulties and wishes, never name or phone number.

### Settings, editing, lock screen & print
- **Card settings (`SeiteKarte.astro`):** Direct display of the personal card (no „Card preview“ heading, no „Hide“ and no hidden click zones), primary button **Show my card** as well as **Edit my card**, **Save for lock screen** and **Print wallet card**.
- **Card editing (`SeiteKarteBearbeiten.astro`):** Calm settings view with three areas (*What helps me*, *My communication*, *About me*), fully tappable rows without drag-and-drop, extended communication wishes (`BITTE_IDS`) and without silent truncation (removal of `BITTEN_MAX = 3`). Immediate local saving with status and error message.
- **Lock screen (`SeiteAusweis.astro`, `sprechhilfe-sperrbild.ts`, `generate-sprechhilfe-og.mjs`):** Flat ID design, scaling for longer cards, personal details hidden by default (opt-in), snapshot notice.
- **Wallet print (`SeiteKarteDrucken.astro`):** Printable card in credit-card format (86 × 54 mm) with automatic front/back for longer content and an optional larger print version; legible without background printing, without audio and navigation buttons.

### Website, documentation & localization
- **Desktop landing page (`DesktopSpalte.astro`):** Subtle editorial note below the QR code with a link to `#uh-aphasia-card`.
- **About page (`sprechhilfe-ueber.ts`):** *Aphasia card* line and privacy note updated in all 9 languages.
- **Research & evaluation (`HintergrundSprechhilfe.astro`, `sprechhilfe-ueber.ts`):** Conversation-partner rationale sharpened, paragraph `id="uh-aphasia-card"` added, card task and open question extended under *Testing and limits*, Simmons-Mackie (2010, 2016) linked separately and practical association references (NAA/ASA, AAA, Aphasia Institute, ASHA) added.
- **Offline worker & tests:** Cache versions in `sprechhilfe-worker.ts` updated and regression tests added (12 test files, 405 tests passed).
