# Tap for Words – Project Instructions for Agents

Development language: everything in the repository is written in English, including docs, code comments, identifiers, file names, test titles, script and log messages, CI steps and commit messages. German is only for the product itself: app texts, the German website pages and everything users read in German. Existing German identifiers, file names, storage keys and published URLs stay as they are until Marc asks for a rename; storage keys and published URLs must never be renamed without a migration (Marc, 21.12.2026).

## Binding design and development guideline: Apple Human Interface Guidelines

For every further development, adjustment or redesign of the user interface of **Tap for Words**, the **current official Apple Human Interface Guidelines (HIG)** are the binding reference:

- https://developer.apple.com/design/human-interface-guidelines/
- In particular: *Designing for iOS*, *Accessibility*, *Inclusion*, *Layout*, *Typography*, *Color*, *Icons*, *Buttons*, *Toolbars*, *Tab bars*, *Lists and tables*, *Toggles*, *Text fields*, *Text views*, *Sheets*, *Alerts*, *Menus*, *Motion*, *Feedback* and *Writing*
- Plus Apple's documentation on cognitive accessibility:
  - Cognitive Accessibility: https://developer.apple.com/documentation/accessibility/cognitive
  - Assistive Access (as inspiration): https://developer.apple.com/documentation/accessibility/assistive-access

### Priorities for design decisions

1. Comprehensibility and accessibility for people with aphasia (incl. WCAG 2.2 AA).
2. Familiar, predictable iOS standard patterns (modelled on Apple *Settings*, *Notes*, *Messages*, *Contacts*, *Reminders*).
3. Consistency across the application through the central design system (`src/styles/global.css`, `src/components/AppLayout.astro`, `docs/ios-hig-audit-and-design-system.md`).
4. Visual quality and a calm hierarchy.
5. No unnecessary design originality.

Deviate from classic iOS patterns only where the particular needs of people with aphasia explicitly justify it (e.g. tap targets larger than 44 pt, combined icon and text labels, mixed upper and lower case, stronger focus and active states, no gesture-only actions).

## Product glossary

Binding (Marc, 30.12.2026). One concept has one name and one symbol, in the navigation, in the settings, in help texts and for screen readers. The names in all 13 languages and the symbols stand in `src/lib/terms.ts`; other texts refer to them.

| Concept | German | English | Symbol |
|---|---|---|---|
| The tiles at hand when the app opens | Startseite | Home | – |
| Settings: arranging them | Meine Startseite | My Home | `ph:squares-four-bold` |
| Groups of tiles for situations and interests | Themen | Topics | `ph:list-bullets-bold` |
| Settings: choosing, arranging and creating them | Meine Themen | My topics | `ph:list-bullets-bold` |
| One picture with a word or sentence | Kachel | Tile | – |
| Prepared selection of topics | Vorlage | Template | – |
| Public, printable boards | Kommunikationstafeln | Communication boards | – |
| Aphasia card | Aphasie-Ausweis | Aphasia card | `ph:identification-card-bold` |
| A foreign text from a photo, shown large and read aloud | Lesen | Read | `ph:scan-bold` |

- Navigation and settings use the same vocabulary. The settings add “Meine/My” because they personalize.
- The same destination has the same symbol everywhere, and one symbol never stands for two destinations.
- “Mehr Wörter” / “More words” is no longer a navigation term. “Meine Kacheln”, “Meine Tafel”, “Themenbereiche” and “Kommunikationssets” are not used in the interface either.
- “Tafeln drucken” / “Print boards” stays the name of the entry that holds “Startseite drucken” and the public boards.
- Public communication boards stay technically separate from personal topics.
- “Lesen” / “Read” is the fourth entry of the bar in the web app: Schreiben, Zeichnen, Lesen, Einstellungen (Marc, 31.12.2026). Its names in all 13 languages stand in `src/lib/reading-texts.ts`. The apps for the stores do not have it (`docs/reading.md`).
- New synonyms and changes to approved names need Marc's approval first.

## Settings information architecture

The settings screen has a stable, intentional information architecture (approved by Marc, 27.12.2026). Its groups represent different user intentions, not technical implementation categories:

1. **Personal communication customization:** My aphasia card, My Home, My topics (exactly these three, in this order; Marc, 30.12.2026)
2. **Application preferences:** Voice, Language, Appearance
3. **Personal data:** My data
4. **Auxiliary action:** Print boards, a standalone group immediately after My data and before Help
5. **Help** and the existing subsequent information, support and application-management entries

- The first group is reserved exclusively for personalizing the user's communication tools, the second exclusively for persistent application preferences.
- Auxiliary actions must not be inserted into either group merely because they relate to communication boards or other existing features.
- There is one voice for tiles and aphasia card, and it is chosen in the settings only. No voice row in “My aphasia card” or its editor (Marc, 30.12.2026).

Rationale and reference structure: `docs/ios-hig-audit-and-design-system.md`, section 37.

### Personal topics and communication sets

Binding decisions from Marc's work order (29.12.2026). Details: `docs/topics.md`.

- “My Home” and “My topics” are each one tap away in the settings, without a page in between, and do not link to each other (Marc, 30.12.2026). Setting up belongs there; “Topics” and the boards get no switches, search, edit buttons or set selection.
- The library is the only source of phrases. A topic stores tile ids, never copies of words, sentences or pictures.
- All topics stand in one list. Ready-made and own topics are equal for the user; only resetting, deleting and translating tell them apart (Marc, 30.12.2026).
- The user sets the order of the topics. It never changes by itself; hiding, showing and templates keep it.
- A tile the user has changed looks the same in every personal topic; the public boards stay as they are.
- Nothing is sorted, shown, hidden or suggested automatically, and not by usage. New tiles and topics go to the end; a new ready-made topic starts hidden.
- Personal topics never reach public boards, PDFs, QR codes, metadata, addresses or shared links.
- Communication sets (“templates” on the screen) are editorial suggestions to start from: no clinical claims, no severity levels, no recommendation from health data.
- A template is a prepared selection of visible topics for the one personal list of topics. Tapping it takes the selection over into the open draft of “My topics” and leads straight back there; that list is the preview and the only place to adapt it. No separate view for editing templates, no extra step to apply one (Marc, 30.12.2026).
- A template changes only which ready-made topics are shown, never their order. Own topics, tiles, photos and all other settings stay. Only “Done” saves.
- No patient profiles, no templates saved by users, no communication modes.
- Where the same action is possible in several places, reuse the existing component instead of building a second one.
- New phrases in the standard vocabulary need editorial approval and a check in all 13 languages.

### Arranging and sorting

Binding (Marc, 30.12.2026). Pattern, reasons and the audit of all views: `docs/ios-hig-audit-and-design-system.md`, section 41.

- One symbol has the same meaning everywhere, and similar actions work alike everywhere. The six dots mean “this can change places” and are never decoration.
- Freely arranged content uses the common pattern: grip on the left, tapping two grips or dragging one onto the other swaps exactly these two, no separate mode.
- New views use `swapping()` in `src/lib/client/drag.ts`; no own implementation of sorting.
- The statements of the aphasia card can be switched on and arranged in the same list as “My topics” (Marc, 30.12.2026): main requests, further requests and difficulties, each within its group. Order and choice are stored separately; neither ever changes the other. A new statement goes to the end of its group.
- The order of the card editor is a product decision: title, main requests, further details, personal details, “Done” (`docs/aphasia-card-product-strategy.md`).
- Other lists to choose from are not lists to sort. The order of the library, of languages and of navigation is fixed; Yes, No and Don't know keep their places.
- Output (print, PDF, boards, card) takes the order of its source and has none of its own.
- Learned positions never change by themselves.
- No additional interface elements without a concrete benefit.

### Word breaks

Binding (Marc, 30.12.2026). Reasons, pattern and check: `docs/ios-hig-audit-and-design-system.md`, section 43.

- Words stay whole. Lines break between words; a word of up to 15 letters is never broken, from 320 px to the desktop frame and up to 150 % text size. At 200 % on a phone this holds for words of up to 10 letters; longer ones may get a hyphen.
- If a word does not fit, the layout gives way: less empty space first, then the neighbour moves to another line. Do not shrink text or tap targets for it; only at 200 % text on a phone may headings and button labels be capped at the width of the screen.
- Text beside a symbol, switch or button uses `flex: 1 1 min-content` and `overflow-wrap: break-word` in a row that may wrap, not `overflow-wrap: anywhere`.
- Hyphenation limits stand only in `src/styles/global.css`. No fixes for single words.

### Navigation stability and scope control

Stable navigation is particularly important for people with aphasia and cognitive accessibility needs. Familiarity and predictability take precedence over opportunistic reorganization. These rules apply to all navigation, not only the settings:

- Existing navigation, menu groups, item order, labels and entry points are intentional product decisions. Agents must preserve them unless Marc explicitly approves a change.
- A feature implementation does not implicitly authorize changes to the information architecture, and new functionality does not automatically justify a new settings entry. The settings screen is not a dumping ground for new features.
- Before proposing a new navigation entry, determine the user's intention, the expected usage context and whether an existing entry point is sufficient.
- If a new entry or structural change is necessary, propose its exact placement and rationale to Marc and wait for approval.
- Do not reorganize adjacent UI as an incidental part of another task, and do not reinterpret a narrowly scoped request as permission for a broader UX redesign.
- These rules apply equally to the primary agent, delegated agents, subagents and review agents. Every delegated task affecting UI must explicitly include the relevant scope and navigation constraints.
- Regression tests must protect approved product decisions, not merely reproduce the current DOM. If a test conflicts with an approved product decision, correct the implementation and update the test to enforce that decision.

## Product communication

Binding (Marc, 30.12.2026). Reasons and the pattern: `docs/ios-hig-audit-and-design-system.md`, section 44.

- Product functionality, help, public website and marketing copy must remain synchronized. The current code decides what is true.
- Every change to a user-facing feature, workflow or term requires an editorial consistency check across all affected surfaces and languages in the same work package.
- One concept, one name, one symbol (“Product glossary”).
- Help explains how the product works. Marketing explains its value. Professional documentation explains design decisions, evidence and limitations.
- Prefer replacing or shortening existing copy over adding new paragraphs or sections.
- Never sacrifice accessibility, scientific references, factual accuracy or necessary limitations for brevity.
- Do not introduce features, navigation or terminology without Marc's approval.
- Editorial changes require mobile and desktop visual verification.
- How to change places is explained in one wording, for tiles, topics and statements: `src/lib/sort-texts.ts`.

## Public website editorial quality

The public website is not a mirror of application documentation (approved by Marc, 27.12.2026).

- Website and application share facts, terminology, positioning and scientific evidence. They may present these differently.
- The public Try it page prioritizes immediate product experience.
- About prioritizes purpose, human context and essential benefits.
- For professionals prioritizes rapid assessment, practical resources, limitations and access to evidence.
- New features, technical details or research findings do not automatically justify new visible paragraphs or sections.
- Before adding visible copy, determine whether existing content can be replaced, shortened or moved into progressive disclosure.
- Preserve the approved public page structure and editorial budgets.
- Scientific findings, references and relevant qualifications must not be removed to achieve brevity.
- Critical limitations remain visible.
- Agents must not rewrite approved headlines, product positioning or public page structures without an explicit request.
- Do not propagate an application documentation change into public-facing marketing copy without assessing the editorial effect.
- Any public copy or layout change must be reviewed through actual desktop and mobile screenshots.
- All delegated agents are bound by the same scope and editorial constraints.

Page structure, budgets and disclosure approach: `docs/ios-hig-audit-and-design-system.md`, section 14.

## Git: `main` only

Marc works alone on this project.

- **Do not create branches or worktrees.** All changes are made and committed directly on `main`. This takes precedence over tool defaults that branch before committing.
- No pull requests.
- Exception only for a compelling reason Marc cannot know: state the reason **beforehand** and wait for his approval.
- If a session nevertheless runs in a branch or worktree (e.g. cloud or desktop app), merge the work into `main` at the end and remove the branch.
- Commit every finished task and push it to `main` on your own, without asking, once the checks below have passed: one commit per completed step, so that work can proceed in steps (Marc, 30.12.2026). Never commit unfinished or failing work.
- This covers commits on `main` only. Versions, tags, releases and uploads to production stay with Marc.

## Quality assurance before commit / deploy

- `ASTRO_TELEMETRY_DISABLED=1 npm run check`
- `npm run lint`
- `ASTRO_TELEMETRY_DISABLED=1 npm run build`
- `npm run test`

Also run the browser tests of the area you changed, for example `npm run test:e2e -- boards`. The full browser tests run once per commit, in CI after the push to `main`; the release and the upload wait for them (Marc, 25.12.2026). `npm run verify` runs everything locally if needed.

## Deployment

A push to `main` does not publish the site. Production on Cloudflare Pages is updated by uploading the build by hand; the command is in `README.md`, section “Deployment”.

Marc often works from the phone and cannot start a local server. While a user-visible change is still being worked on, show it with `npm run preview:upload` at https://vorschau.tapforwords.pages.dev instead of making a release, after the quick checks of the changed area. The preview always has the latest finished state: upload it again after every finished user-visible change, and before every release. Send Marc the link and wait for a yes before publishing, even if “deploy” was said before Marc could see that state (Marc, 26.12.2026).

## Release management

Tap for Words is published like a store app. Full rules, and the product principles that decide what gets built at all: `docs/release-management.md`. Read the principles before proposing or building a feature.

- Every **user-visible** change adds an entry to `CHANGELOG.md` under `## [Unreleased]`, in English: one short item in plain user language with a bold prefix (**New**, **Improved**, **Fixed**, **Data**). No file names, test counts or developer terms.
- Purely technical work (refactoring, tests, dependencies, documentation) gets no entry.
- If a change affects locally stored user data (phrases, photos, aphasia card, backups), the entry says so explicitly as **Data**.
- Agents **never** raise the version in `package.json`, edit version sections, set tags or create GitHub Releases. Only Marc does that with `npm run release`.

## Find a word: in-app word search (status 15.12.2026)

Built, but **switched off and not live**: `WORD_SEARCH_INTERN.active` stays `false`; since 31.12.2026 it follows `AI_CHOICE['word-finding']` in `src/lib/ai.ts`, which stays on the hand-over (`docs/ai-providers.md`); online, the hand-over to ChatGPT is what runs. Marc has deliberately put this on hold until device tests and feedback show that the detour via ChatGPT is a problem. Switch it on and deploy only on Marc's explicit word. Status, model test, limits and the switch-on checklist: `docs/ios-hig-audit-and-design-system.md`, section 13.
