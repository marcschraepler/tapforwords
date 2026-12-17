Superseded; kept for history.

# Work Order: Personal Statements in Tap for Words

Implement the six work packages below in the existing project and hand the tested state to Marc **for local acceptance**. This order contains the approved product decisions and the expected results. **No push, release or deployment before Marc's separate approval.**

## Baseline

- Project: `/Users/marc/Developer/tapforwords`. Repository: [marcschraepler/tapforwords](https://github.com/marcschraepler/tapforwords). Verified starting point: `22714cdb31c4a5502517763de7e758964d971036` on `main`.
- First check `git status -sb` and `git rev-parse HEAD`. Account for newer changes and preserve other people's local work. Read `AGENTS.md`, `CHANGELOG.md` and `docs/ios-hig-audit-and-design-system.md`.
- The project uses Astro, TypeScript, npm and Node 24 or later. Use the existing components, pictograms, language files and tests. Personal data stays on the device. The task requires neither a backend nor new external dependencies.
- Work through the packages in the order given. For the data changes, add the specified regression tests first. Verify every change through its normal entry point. Report actual deviations between the current code and this order if they affect the result.

## What Marc must be able to try locally

| Location | Binding behavior |
|---|---|
| Home | The existing communication board opens as before. Aphasia card, Yes/No/Don't know, 2×3 grid, default layout, manual page switches and directly speaking tiles are preserved. |
| Phrases | The first view shows the answer group, the short speakable list, „Weitere Aussagen“ (More statements) and „Nachricht schreiben“ (Write message). Tapping a statement starts its existing output. The communication list has no edit mode. |
| Weitere Aussagen | The entire template inventory remains speakable, with pictograms, search and categories. Anyone who needs a sentence once can say it directly. Only an explicit „In Aussagen merken“ (Save to statements) after the output adds it to the short list. |
| Settings → Aussagen verwalten | A single management entry opens **one page** with „Meine Aussagen“ (My statements) and „Home-Kacheln“ (Home tiles). Both sections open the same sentence editor. Templates can also be saved here. Statements are edited, Home tiles removed or reordered only here. |

**Example of the functional separation.** A relative saves „Ich möchte meine Tochter anrufen“ (I would like to call my daughter). The sentence is immediately speakable in Phrases. Via „Auf Home anzeigen“ (Show on Home) she can add a tile later. A short tile word and a photo are optional. If she removes the tile from Home, the sentence and photo remain in Phrases. A bundled Home tile such as „Toilette“ (Toilet) is not automatically also shown in the short list on a fresh setup.

Home, Phrases and Settings remain the three main tabs. Use the HIG-oriented design system and WCAG 2.2 AA. Preserve existing language and voice settings, the aphasia card, full screen, free writing, large letter and number keys, offline use and backups. Do not introduce situation folders, automatic re-sorting or additional main navigation.

## 1. Compute the short list and Home separately

Entry points: `src/lib/sprechhilfe-bibliothek.ts`, `src/lib/sprechhilfe-ordnung.ts`, `src/lib/client/sprechhilfe-bestand.ts`; tests in `src/lib/__tests__/sprechhilfe-ordnung.test.ts` and `sprechhilfe-bibliothek.test.ts`. Use the existing ID functions and the catalog. The short list is an ordered selection of references. Keep reading sentences, translations, images and audio data from their existing sources.

Initial layout on a fresh setup, in this order: `langsamer`, `ja-oder-nein`, `nicht-das`, `entscheiden`, `mitreden`, `erzaehlen`, `mit-mir-reden`, `familie-anrufen`. All eight must resolve in all nine languages. Home keeps its twelve default IDs. Do not place a copy of Home in front of the eight sentences.

Store the order of the short list as an explicitly present ID list. A missing field means "not yet initialized". An existing empty array means "deliberately empty". When using another ordering entry, preserve its empty value specifically in `pruefeOrdnung`. Treat other empty ordering entries as before. For Phrases, do not use a helper that automatically re-inserts removed default IDs.

**Example test.** Given Home = [hilfe, toilette] and Phrases = [langsamer]. Saving aufschreiben twice yields Phrases = [langsamer, aufschreiben]. Home stays [hilfe, toilette]. After adding aufschreiben to Home and then removing it, both lists are back in exactly this state. After removing both templates from Phrases, Phrases stays empty even after reload.

## 2. Migrate existing devices and backups

Entry points: `src/lib/sprechhilfe-ordnung.ts`, `src/components/SprechhilfeRahmen.astro`, `src/lib/sprechhilfe-sicherung.ts` and `src/lib/client/sprechhilfe-sicherung.ts`. Decision order: (1) use an existing Phrases list, including []; (2) if the list is missing and a former list preference exists, adopt the currently visible Home IDs in their actual order; (3) otherwise start with the eight initial values. In both initializations, preserve existing personal texts, photos and individually modified default templates once, and append missing personal entries in their previous relative order. After a successful migration, save the new state. Keep the existing decision about which tab opens at startup separate.

Load the photo inventory before the first permanent migration. If access to IndexedDB fails, keep showing the available statements and repeat the migration later. A missing photo resolution must not remove any stored ID. The history is not a source of memberships.

Keep reading backup version 1. Include the new selection in export, validation, import and deliberate reset. If the new field is missing, preserve an existing local selection. Preserve already existing local texts and photos during additive import. When importing onto an empty device, restore a newly backed-up order exactly, including []. Add tests with an old and a new backup, repeated import and an already personalized target device. An imported selection must not make locally existing personal content unreachable.

**Example test.** Old list preference, Home = [toilette, hilfe], hidden own photo F, no stored Phrases list. After a successful migration Phrases is [toilette, hilfe, F]. Then reorder Home to [hilfe, toilette]. A restart and an export/import onto an empty device must preserve [toilette, hilfe, F].

## 3. Encapsulate shared changes to statements

Entry points: `src/lib/client/sprechhilfe-startseite.ts` with `oeffneBlatt`, `speichereSatz`, `speichereStandard` and `speichereAlsFoto`; also `src/lib/sprechhilfe-saetze.ts`, `src/lib/sprechhilfe-fotos.ts` and `src/lib/sprechhilfe-grenzen.ts`. Reuse the existing editor and validation. Update both lists using the same ID. Do not create a second copy of the content.

| Action | Expected state |
|---|---|
| Own sentence is saved | One entry at the end of Phrases. Home unchanged. New own IDs are implicitly visible in `ordneStart` today. Handle this case explicitly on creation. |
| Statement is added to Home | One entry at the end of Home. An existing position in Phrases is preserved. |
| Own sentence is renamed or receives a personal photo | The text hash or type of the ID may change. Replace the old ID in both orders and in the associated visibility data. Position, photo and other statements are preserved. |
| Tile is removed from Home | Change only the Home membership. The same sentence and its image remain accessible. Undo restores the old position. |
| Template is removed from the short list | Remove only the Phrases reference. The template remains speakable in „Weitere Aussagen“ (More statements). |
| Personal content is permanently deleted | Only after confirmation, remove the content and references from both views. Cancelling preserves all data. |
| Writing or photo storage fails | Preserve the draft and existing content. Show success only after saving succeeded. Double-tapping or retrying does not create a second statement. |

Free writing allows 200 characters today, saved own sentences 120. Support the full 200 characters when creating, editing, linking a photo, backing up and restoring. In particular, check the photo text sanitization for its own limit. Keep 20 own texts and 12 photos as the existing capacity limits. Report a full collection and preserve the draft. Test with 121 and 200 characters and a full collection.

## 4. Connect the conversation surfaces

Entry points: `src/components/sprechhilfe/SeiteSchreiben.astro`, `src/lib/client/sprechhilfe-schreiben.ts`, `src/components/SprechhilfeRahmen.astro`. Render the short selection on the normal Phrases page. In „Weitere Aussagen“ (More statements), use the full library with search and categories. A normal row tap speaks immediately. After the output of an unsaved template, „In Aussagen merken“ (Save to statements) is available. Only an explicit save changes data. Back restores search text, category, focus and a sensible scroll position. A free message can be saved the same way. For a template, adopt its ID; for a free message, the personal text.

Do not show the 107 rows briefly as a personal list on first load. Check existing direct links, language routes, writing view, history, large keys and full screen at their existing entry points. `src/components/sprechhilfe/SeiteTafel.astro`, `src/components/sprechhilfe/Raster.astro` and `src/lib/client/sprechhilfe-kacheln.ts` are reference points for the existing Home behavior.

## 5. Connect and test management

Entry points: `src/components/sprechhilfe/EigeneVerwaltung.astro` and `src/lib/client/sprechhilfe-startseite.ts`. Develop the existing Settings entry to „Aussagen verwalten“ (Manage statements) further. Render both sections simultaneously on one page. Both pass the same statement ID to the same editor. Return and focus lead to the calling entry. Under „Meine Aussagen“ (My statements), create personal sentences and save templates. Under „Home-Kacheln“ (Home tiles), also show bundled tiles that are missing from the short list. To move, select a row and a named target position. Moving position 12 to 2 shifts the previous positions 2 through 11 by one each. Cancelling before the target selection preserves the order. The last tile can be removed and restored.

**Acceptance test for the shared editor.** In Settings, save a sentence with a photo and additionally put it on Home. Change the text via „Home-Kacheln“. Via „Meine Aussagen“, open the same changed sentence including its photo. In Phrases, tap the sentence: the output starts, no editor opens. Then remove the tile from Home in Settings: the sentence stays in Phrases with its image, and Home no longer contains it.

## 6. Acceptance and handover

Maintain all new texts, including accessible names, in `src/lib/sprechhilfe-texte/{de,en,es,fr,it,nl,pl,pt,sv}.ts`. Check at 320 px and with enlarged text. Walk through speaking, saving, creating, moving and returning with the keyboard. On mobile, check with a fresh profile and with an old personalized list including a photo. After the first online visit, reload offline, speak or show existing output, edit, close and reopen. Assess the device's language availability separately from the success of local storage.

**Four mandatory checks** to run in the project directory, with results reported individually:

```sh
ASTRO_TELEMETRY_DISABLED=1 npm run check
npm run lint
ASTRO_TELEMETRY_DISABLED=1 npm run build
npm run test
```

**Provide the local acceptance.** Start the built application with `npm run preview -- --host 127.0.0.1`. Verify the actual local URL and a language route in the browser. For tests with personal data, use a separate browser profile and fictitious content. For offline and restore checks, use the local production build.

Give Marc the reachable preview URL, a short click sequence for fresh and already personalized data, and mobile screenshots of Home, short list, template view, Settings, shared management and sentence editor. List changed files, test results and cases that were actually not verified. Update `CHANGELOG.md` and the relevant architecture documentation. The local demonstration completes the order. Publishing requires Marc's explicit approval.
