# Personal topics and communication sets

“More words” can be adapted to one person: choose which topics are shown, change what stands in them, create own topics, start from a ready-made set. All of it is optional and happens under Settings → My tiles → My topics. While communicating, nothing was added: no switch, no search, no edit button. As of 29.12.2026.

## Four things that stay separate

| What | Where | Who changes it |
|---|---|---|
| Library: every ready-made phrase, once | `src/lib/library.ts`, `src/lib/texts/` | us |
| Home page | `STORAGE_KEYS.ORDER` | the person, under “My tiles” |
| Public boards: page, PDF, QR code | `src/lib/board-ids.ts`, [boards.md](boards.md) | us |
| Personal topics | `STORAGE_KEYS.TOPICS` | the person, under “My topics” |

A topic is a list of tile ids and nothing else. Word, sentence, picture and recording always come from the library or the own tile, so a changed tile is changed everywhere the person uses it, and never on a public board.

## Code

| File | Job |
|---|---|
| `src/lib/topics.ts` | Data model, templates, sets, every change as a pure function |
| `src/lib/topic-texts.ts` | Texts in 13 languages |
| `src/lib/client/topic-store.ts` | Reading and writing |
| `src/lib/client/topic-board.ts` | “More words” and the page for one topic |
| `src/lib/client/topics-page.ts`, `TopicsPage.astro` | “My topics” with all its views |
| `TopicBoardPage.astro` | The one page `/…/boards/mine/` for every personal topic |

## Stored data

`navigator-sprechhilfe-themen`: `{ v: 1, topics: [{ id, on?, name?, symbol?, photo?, tiles?, off? }] }`

- Only differences from the standard are stored. No entry means: six topics shown, four hidden, contents as delivered. Nothing is migrated and nothing is written until somebody taps “Fertig”.
- Ready-made topics keep their ids (`hospital` … `travel`, `conversation`, `food`, `leisure`, `feelings`). Own topics have `t:` plus random characters. Names of ready-made topics come from the texts; own names are never translated.
- `photo` (own topics only) is a picture of the person, taken or chosen in the same three ways as for a tile. It is scaled to 320 px and stored as a data: URL in the topic itself, not with the photos of the tiles: it is only shown small in lists, does not use up one of the 12 photo tiles, and draft, undo, backup, recovery copy and reset include it without further code. Even 20 topics with detailed photos stay below 1 MB. The symbol stays stored as the fallback for a damaged photo; choosing a symbol removes the photo.
- `tiles` is the full order of a changed topic, `off` the hidden ones among them. Hidden tiles keep their place.
- A topic whose tiles were changed no longer receives later additions to its template. “Reset topic” goes back to the current template.
- Unknown ids stay in storage and are not shown: they may come from a newer version, or a photo may still be loading.
- Editing an own sentence gives it a new id (it is a hash of the text); `replaceTile` follows in every topic at the same place. Deleting a tile removes it from every topic; “Undo” puts it back where it was.
- Damaged or blocked storage: the standard topics.

## Public and personal

- An unchanged standard topic opens its public page. A changed or own topic, and the four new ones, open `/…/boards/mine/#id`. The part after `#` is not sent to a server and holds only the id, never a name.
- That page is built once per language with the whole library and nothing personal. Title, description and metadata are neutral, it is not indexed, and it offers neither PDF nor QR code: its address would show something else on another device.
- If a person changed a standard tile on the home page, an unchanged topic still opens the public page with the original sentence. Changing anything in the topic makes it personal.

## Order never changes by itself

New tiles and new topics go to the end. Hiding and showing a topic, or applying a set, moves nothing. Removing or hiding a tile moves the following ones up, as on the home page; the editor shows the pages as they will be, before “Fertig”, and has “Undo”.

## Two windows

Saving compares three states (`rebase`): where the draft began, the draft, and what is stored now. Changes to different topics are combined. If the same topic was changed in both windows, nothing is saved, a message says so, and a second tap on “Fertig” takes the version on the screen.

## Sets

`PRESETS` in `src/lib/topics.ts`. A set is a list of ready-made topics to show. Applying it changes only their visibility; own topics, contents, order, home page, tile size, voice and language stay. The preview can be changed first, and “Undo” returns to the state before.

The sets are editorial suggestions. They are not clinically validated, are not assigned to a severity of aphasia, and the app recommends none.

## Backup, recovery copy, reset

- **Backup:** field `themen`, only if topics were ever changed. Older app versions ignore it. A file without it leaves the topics of the device alone. A file with it decides about every topic it could know; own topics that exist only on the device stay.
- **Recovery copy in the apps:** part of the stored entries, and one of the entries that mark web storage as present (`OWN` in `native/web/copy.ts`).
- **Delete my data:** removes own topics and own tiles from the others; which ready-made topics are shown is a setting and stays.
- **Reset the whole app:** everything. **Reset start page:** topics are not touched.

## Adding a ready-made topic later

1. Id in `MORE_TOPIC_IDS`, tiles in `TEMPLATE_TILES`, picture in `MORE_TOPIC_SYMBOLS`.
2. Name and short name in all 13 languages in `src/lib/topic-texts.ts`.
3. It starts hidden. A topic that appears by itself would change what a person has learnt.
4. Never rename or reuse an id.

A public board is something else and needs its own decision; see [boards.md](boards.md).

**Exchanging sets** between therapists is not built. A set is already only a list of ids, and own topics are separate from tile contents, so a file with a set could be checked with `checkTopics`. Such a file must stay anonymous; the backup is not suitable for it, because it contains photos, recordings and the aphasia card.

## Deviations from the work order (29.12.2026)

- Moving a tile: a tap on it opens “Up”, “Down” and “Remove from topic”. There is no dragging in this list, so nothing depends on a gesture.
- The button reads “Add tiles (2)” instead of “Add 2 tiles”: the languages need up to three plural forms.
- The categories have the names they already have in the app.
- Topics themselves cannot be reordered; the work order asks for a stable order and gives no control for it.
- A new own tile also stands at the end of the home page, as every own tile does. The page says so.

## Reasons and their limits

Sources and what they do not show: [research-evidence.md](research-evidence.md), “Personal topics”.

## Phrases that could be missing

Checked against the 111 phrases of the library. **Nothing was added.** Every addition needs editorial approval and a check in all 13 languages.

| | Phrase | Why it is not covered | Situation |
|---|---|---|---|
| 1 | Das möchte ich nicht. | “Nein” only answers a question; `aufhoeren` stops something that is already happening; `gefaellt-nicht` is an opinion; the others name one thing (eat, drink, phone) | Somebody starts dressing, washing or examining without asking |
| 2 | Lassen Sie mich es selbst versuchen. | `entscheiden` is about deciding, not about doing. Left out on 25.12.2026 as too close; worth a second look | Relatives finish a sentence or open a bottle |
| 3 | Ich habe eine Frage. | `thema-frage` names the subject of a hint and does not claim the floor | At the end of a doctor’s visit |
| 4 | Noch etwas, bitte. / Genug, danke. | `skala-…` rates an amount; only as a pair | At table, during care |
| 5 | Das war ein Scherz. | Nothing similar. Left out on 25.12.2026 as personal, but it repairs a misunderstanding | A joke was taken literally |
| 6 | Ich vermisse dich. | `vorlage-fuehle-allein` says nothing about the other person | On the phone with family |

Already covered: “Ich freue mich, dich zu sehen” (`wiedersehen`, identical), “Ich möchte jemanden anrufen” (`vorlage-telefonieren`, `familie-anrufen`), “Ich möchte etwas anderes sagen” (`nicht-das`, `anderes-thema`), “Bitte fragen Sie mich” (`mitreden`, `mit-mir-reden`, `entscheiden`), “Das ist lustig” (`gefaellt`, `freude`).

Better as own tiles: coffee, tea, water, breakfast, music, reading, garden, sport. What somebody drinks and likes is personal, and own tiles can now stand in “Food and drink” or “Leisure”.

## Open questions for trials with people with aphasia

- Is “My topics” found below “My tiles”, by relatives and therapists as well?
- Is the difference understood between opening a topic and switching it on?
- Do fewer topics help to find a phrase faster, or is something missed that was hidden?
- Are the names of the four new topics and the sets understood? “Leisure and interests” and “Feelings and well-being” are abstract.
- Who sets this up: the person alone, together, or somebody else for them? Does the person agree with the choice?
- Is a set used as a starting point, or left as it is?
