# Suggesting frequent tiles

Status 02.01.2027: experiment, ordered by Marc, in the preview only. Not on tapforwords.app and not in the apps.

The app can count on the device which tiles from “Topics” and the boards are used regularly and suggest them for the home page. The person, or somebody who helps, decides under Settings → My Home. No tile ever moves by itself.

**This is not a validated improvement.** Research on stable layouts and personal vocabulary in AAC supports the frame (places stay, content is personal); there is no direct evidence that suggestions by usage help adults with aphasia. No text of the product may claim it.

## Decision

| Option | Result |
|---|---|
| Sort the home page by usage | not in this experiment: changes learned places without being asked; could be tried later as an option the person switches on |
| A row of frequent tiles on the board | not in this experiment: one more area while communicating, and its content changes |
| Only the existing button “To home” in the large view | exists and stays; but somebody has to notice the repetition and think of it during a conversation |
| **Suggest in “My Home”, the person decides** | built |

Everything is reused: tile ids, the stored order of the home page, the draft with “Undo” and “Done”, the switch of the settings, the words of the button “To home”.

## Rules

- **Counted** is a tile that was opened large and spoken, at most once a day. Ten taps in a minute, “Say again”, writing and arranging do not count. One number covers frequency, several situations and nervous tapping.
- **Suggested** from the third different day on, and no longer after 30 days without use. More days first, then the more recent. One tile at a time.
- **Never suggested:** tiles on the home page, also on a later page of it; own tiles, which always stand on the home page; tiles the person has hidden there; declined ones; ids the library no longer has. Default tiles that a new device has not shown yet can be suggested.
- **Edited tiles** keep their id and are suggested with the changed word and picture.
- **Taking over** puts the tile at the end; from there it can be swapped in the same draft.
- **“Don't suggest”** holds until the function is switched off.
- **Switching off** deletes counts and refusals with “Done”; tiles already taken over stay. Switching on again starts from nothing.

The limits stand as constants in `src/lib/suggestions.ts`. They are estimates, not findings.

## Data

`navigator-sprechhilfe-vorschlaege`: `{ used: { id: [days, last day] }, declined: [id] }`. The entry exists only while the function is on.

- No words, times of day, order of use, own tiles or recordings. Nothing is sent or reported to the statistics.
- What somebody says often can be sensitive, so the entry is neither in the backup nor in the recovery copy of the apps.
- “Delete my data” and “Reset the whole app” remove it.

## Code

| File | Job |
|---|---|
| `src/lib/suggestions-flag.ts` | on only with `PUBLIC_TFW_SUGGESTIONS=1`, set by `npm run preview:upload` |
| `src/lib/suggestions.ts` | counting and choosing, without DOM |
| `src/lib/client/suggestions.ts` | reading and writing |
| `src/lib/suggestion-texts.ts` | texts in 13 languages, privacy sentence in three |
| `src/components/app/Suggest.astro` | the card |
| `src/lib/client/arrange.ts`, `home.ts` | steps of the draft, saving all or nothing |

Tests: `suggestions.test.ts` (also checks that `dist` and `dist-native` have no switch) and `npm run test:e2e:suggestions`, which builds the preview variant. CI does not run the browser tests of the experiment.

**Removing it:** delete the files above, the calls in `arrange.ts`, `home.ts`, `app.ts` and the storage key; leave the key in `BACK_OWN` for a while so that old entries can still be deleted.

**Before production:** results of the trial, Marc's decision, flag removed, browser tests in CI, a help text, a changelog entry (**New** and **Data**), and a decision for the apps.

## Questions for the trial

Measure with and without the function: time until the wanted speech output, number of touches, scrolling, wrong taps, finding the tile again after several days, orientation and acceptance in the person's own words.

- Does anybody find the suggestion? It waits in the settings, and nothing on the board points to it.
- Who answers it, the person or a relative, and is the question understood without a sentence of explanation?
- Are three days and 30 days right?
- The end of the home page can be page 3 or later. Is the tile found there faster than under “Topics”, or is it swapped forward?
- Should frequent tiles on later pages of the home page be suggested for an earlier place? Today they are not; that would move a second tile.
- Usage follows reach: what is hard to find is seldom used and never suggested. Rare but important tiles must not look unimportant because of that.
- Does a shared device (ward, practice) mix several people?
