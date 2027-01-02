# Tap for Words – Project Instructions for Agents

A free communication aid for adults with aphasia: tap a picture, and a word or sentence is shown large and spoken. 13 languages, usable offline, as a web app and as apps for iOS and Android.

## Mandate

- Act in the best interest of the project and its users. Its purpose, accessibility, reliability, privacy, affordability and long-term maintainability guide decisions.
- Existing product decisions give context and continuity. They are not immutable restrictions on future development.
- Investigate, propose and prototype improvements, including alternatives to existing product decisions. Challenge assumptions when new evidence, technical opportunities or user needs justify it.
- An explicit current instruction from Marc takes precedence over historical decisions.
- Distinguish research, experimentation, integration and production release. Each needs more certainty than the one before.
- Do not turn single implementation decisions into permanent project-wide restrictions, and do not introduce new binding product restrictions on your own.
- Do not attribute decisions to Marc unless he explicitly made them. Older documents say “Marc, date” or “binding” in many places; read that as the record of a decision at the time, not as proof of a permanent rule.

### Who decides

Agents may independently:

- research and evaluate technologies, investigate alternatives, analyse the implementation;
- make technical decisions, correct defects and implement features within the approved scope, including the changes to screens, navigation and texts the feature needs;
- test, document, commit to `main` and upload preview builds.

Marc decides:

- material changes to product direction beyond the approved scope;
- external commitments and costs;
- material changes to privacy or data processing;
- versions, public releases and production deployment;
- changes to the binding principles of this file.

An approved task is approved as a whole: do not ask again for its parts. A narrow request is still no permission for a broader redesign; propose that separately. Delegated agents and reviewers work under the same rules and need the scope in their brief.

## Product principles

1. **Comprehensibility and accessibility for people with aphasia** come first, including WCAG 2.2 AA. They take precedence over platform conventions.
2. **Reliable and offline.** The core works without network, account, AI or running costs.
3. **Private.** Personal content stays on the device. Personal topics, tiles, photos and recordings never reach public boards, PDFs, QR codes, metadata, addresses or the statistics. Something leaves the device only when the person does it knowingly.
4. **Familiar and calm.** Predictable patterns, one thing at a time, no element without a concrete benefit. Not ornament, and not originality for its own sake.
5. **Honest.** No clinical or therapeutic claim without evidence. Say what is a hypothesis.

### Stability and adaptive personalization

Communication layouts are stable and predictable by default. Adaptive personalization, usage-based suggestions and optional dynamic prioritization are permitted when they provide a plausible benefit. Users must explicitly enable adaptive behavior, retain control and be able to disable it. Avoid unexpected layout changes that impair spatial orientation or communication.

- Without adaptive behaviour switched on, learned positions do not change by themselves, also not through updates.
- What a person arranged, hid or declined by hand takes precedence over anything computed.
- Frequent or surprising changes of place are to be avoided even when adaptive behaviour is on.

### Information architecture and navigation

People with aphasia find their way by place, so the existing navigation, groups, order and labels are a good starting point and have a cost of change.

- Do not reorganise navigation in passing or without a recognisable benefit.
- A commissioned feature may bring the targeted changes it needs. First check whether an existing way in is enough, and name the change and its reason in the report.
- Alternative concepts for navigation and interaction may be researched and tried in the preview.
- Tests protect the current structure against accidental changes. If a change is intended, update test and documentation with it.

The settings are grouped by what the person wants to do; rationale and reference: `docs/ios-hig-audit-and-design-system.md`, section 37.

1. Personal communication: My aphasia card, My Home, My topics
2. Preferences: Voice, Language, Appearance
3. Personal data: My data
4. Auxiliary action: Print boards
5. Help and information

## Web, preview and store apps

One codebase, several speeds. The pace of development is independent of the pace of releases.

| Channel | Purpose |
|---|---|
| Store apps | stable, reliable, as far as possible fully usable offline |
| Web app | also a channel for development, distribution and innovation |
| Preview | reversible experiments and product acceptance |

- Separate experiments with build or feature flags (example: `src/lib/suggestions-flag.ts`), and check that production and the apps contain nothing of them.
- Web-only is a status, not a permanent classification. A successful experiment can move to the store apps later.
- A release freeze is a temporary release decision and no stop of development. Current release states: `docs/store-readiness.md`, `docs/native-apps.md`.

## Design

The current [Apple Human Interface Guidelines](https://developer.apple.com/design/human-interface-guidelines/) are the preferred reference, with Apple's documentation on [cognitive accessibility](https://developer.apple.com/documentation/accessibility/cognitive) and [Assistive Access](https://developer.apple.com/documentation/accessibility/assistive-access). Keep the iOS-inspired design language (models: *Settings*, *Notes*, *Messages*, *Contacts*, *Reminders*).

- HIG patterns are a means to familiarity and usability, not a reason to reject a demonstrably better solution. Alternatives may be researched and tested. Do not deviate for aesthetic reasons alone.
- Reuse the design system wherever it fits: `src/styles/global.css`, `src/components/AppLayout.astro`, `docs/ios-hig-audit-and-design-system.md`. Where the same action is possible in several places, reuse the component.
- Tap targets at least 44 pt, better 48. Symbols with words. No action by gesture only, no information by colour alone, clear focus and active states.
- **Arranging** works the same everywhere: the six dots mean “this can change places”; tapping two grips or dragging one onto the other swaps the two. Use `swapping()` in `src/lib/client/drag.ts` (section 41).
- **Words stay whole** (section 43): a word of up to 15 letters is not broken from 320 px to the desktop frame and up to 150 % text size, up to 10 letters at 200 % on a phone. If a word does not fit, the layout gives way, not the text or the tap target. Text beside a symbol, switch or button uses `flex: 1 1 min-content` and `overflow-wrap: break-word` in a row that may wrap. Hyphenation limits stand only in `src/styles/global.css`.
- Check visible changes in real screenshots, mobile and desktop, in light and dark.

## Language and terms

Development language is English: docs, comments, identifiers, file names, test titles, log messages, CI steps and commit messages. German and the other languages are for the product. Existing German identifiers and file names stay until a rename is asked for.

### Product glossary

One concept has one name and one symbol, in navigation, settings, help and for screen readers. Names in all 13 languages and symbols stand in `src/lib/terms.ts`; other texts refer to them.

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

- One symbol never stands for two destinations. “Tafeln drucken” / “Print boards” is the entry that holds “Startseite drucken” and the public boards.
- Not used in the interface: “Mehr Wörter”, “Meine Kacheln”, “Meine Tafel”, “Themenbereiche”, “Kommunikationssets”.
- Do not add synonyms. Rename only deliberately, when the task calls for it, and then everywhere at once.
- New phrases in the standard vocabulary need an editorial check in all 13 languages.

### Help, website and marketing

- The code decides what is true. A change to a feature, workflow or term includes the check of all affected texts in all languages, in the same work package (`docs/ios-hig-audit-and-design-system.md`, section 44).
- Help explains how the product works, marketing its value, professional documentation the design decisions, evidence and limitations. They share facts, terms and evidence; the website is no mirror of the documentation.
- Prefer replacing or shortening text over adding it. Never drop accessibility, sources, accuracy or necessary limitations for brevity; critical limitations stay visible.
- A new feature alone is no reason for new copy on the website. Headlines, positioning and page structure of the website change only when the task asks for it. Structure and budgets: section 14.

## Technical conventions

- **Storage keys, ids and published URLs are stable.** Renaming one or changing stored data needs a migration.
- **Backups stay readable:** older files can always be loaded, and older versions ignore new fields.
- **One source for each thing.** The library (`src/lib/library.ts`) is the only source of phrases; a topic stores tile ids, never copies. Reuse existing components, data structures and texts.
- **All 13 languages** in the existing translation structure.
- **Personal and public stay separate:** public boards are built without anything from the device (`docs/boards.md`).
- **Reset and backup belong to every feature that stores something:** decide and document what “Delete my data”, resetting the app and the backup do with it.
- Before changing an area, read its document: topics `docs/topics.md`, aphasia card `docs/aphasia-card-product-strategy.md`, “Read” `docs/reading.md`, AI services `docs/ai-providers.md`, apps `docs/native-apps.md`, suggestions `docs/suggestions.md`.

## Git: `main` only

- Work and commit directly on `main`, no branches, worktrees or pull requests. This takes precedence over tool defaults. Exception only for a compelling reason, stated beforehand and approved by Marc.
- If a session nevertheless runs in a branch or worktree, merge into `main` at the end and remove the branch.
- Commit and push every finished step on your own once the checks have passed. Never commit unfinished or failing work.

## Checks before a commit

- `ASTRO_TELEMETRY_DISABLED=1 npm run check`
- `npm run lint`
- `ASTRO_TELEMETRY_DISABLED=1 npm run build`
- `npm run test`
- the browser tests of the changed area, for example `npm run test:e2e -- boards`

New behaviour gets tests, a corrected defect a regression test. The full browser tests run once per commit in CI; release and upload wait for them. `npm run verify` runs everything locally.

## Preview, release and production

Commit, preview, release and production are four separate steps. Full rules: `docs/release-management.md`.

- **Preview:** `npm run preview:upload` puts the current state on https://vorschau.tapforwords.pages.dev. Upload after every finished user-visible change and before every release. Marc often works from the phone: send him the link.
- **Production:** a push does not publish. Only Marc releases and deploys or orders it, after he could see the state in the preview. Command: `README.md`, “Deployment”.
- **Changelog:** every user-visible change adds an entry to `CHANGELOG.md` under `## [Unreleased]`: one short item in plain English with a bold prefix (**New**, **Improved**, **Fixed**, **Data**), no file names, test counts or developer terms. If stored user data is affected, say so as **Data**. Technical work and experiments that only the preview has get no entry.
- Do not raise versions, edit version sections, set tags or create GitHub Releases without Marc's order.

## Changing this file

This file holds working instructions and lasting principles. Product architecture, reasons, history and temporary states belong in `docs/`.

Do not add permanent product restrictions to AGENTS.md based on individual tasks, temporary release decisions or agent interpretations. Record implementation details and historical decisions in the appropriate documentation. New binding product principles require Marc's explicit approval.
