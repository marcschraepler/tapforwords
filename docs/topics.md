# Personal topics and communication sets

“More words” can be adapted to one person: choose which topics are shown, change what stands in them, create own topics, put them in order, start from a template. All of it is optional and happens under Settings → My tiles → My topics. While communicating, nothing was added: no switch, no search, no edit button. As of 30.12.2026.

**A topic is a topic.** For the person it makes no difference who made it: ready-made and own topics stand in one list, without a label, and are sorted, shown and hidden in the same way. Only the code tells them apart, for resetting, deleting and translating.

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

`navigator-sprechhilfe-themen`: `{ v: 1, topics: [{ id, on?, name?, symbol?, photo?, tiles?, off? }], order? }`

- Only differences from the standard are stored. No entry means: six topics shown, four hidden, contents as delivered. Nothing is migrated and nothing is written until somebody taps “Fertig” in the list of topics.
- Ready-made topics keep their ids (`hospital` … `travel`, `conversation`, `food`, `leisure`, `feelings`). Own topics have `t:` plus random characters. Names of ready-made topics come from the texts; own names are never translated.
- `photo` (own topics only) is a picture of the person, taken or chosen in the same three ways as for a tile. It is scaled to 320 px and stored as a data: URL in the topic itself, not with the photos of the tiles: it is only shown small in lists, does not use up one of the 12 photo tiles, and draft, undo, backup, recovery copy and reset include it without further code. Even 20 topics with detailed photos stay below 1 MB. The symbol stays stored as the fallback for a damaged photo; choosing a symbol removes the photo.
- `order` holds the ids of all topics, ready-made and own ones mixed. Without it the first ten ready-made ones come first (`FIRST_TEMPLATE_IDS`, a list that never changes), then the own ones as they stand in `topics`: exactly the order from before topics could be sorted. Ready-made ones added later follow behind the own ones, so an update never moves anything. It is written when somebody sorts or creates a topic. Ids missing in it go to the end, double and deleted ones are dropped, ids of a newer version keep their place. `orderOf` is the only place that decides about the order; “My topics”, the preview of a template and “More words” all use it.
- `tiles` is the full order of a changed topic, `off` the hidden ones among them. Hidden tiles keep their place.
- A topic whose tiles were changed no longer receives later additions to its template. “Reset topic” goes back to the current template.
- Unknown ids stay in storage and are not shown: they may come from a newer version, or a photo may still be loading.
- Editing an own sentence gives it a new id (it is a hash of the text); `replaceTile` follows in every topic at the same place. Deleting a tile removes it from every topic; “Undo” puts it back where it was.
- Damaged or blocked storage: the standard topics.

## Public and personal

- An unchanged standard topic opens its public page. A changed or own topic, and the four new ones, open `/…/boards/mine/#id`. The part after `#` is not sent to a server and holds only the id, never a name.
- That page is built once per language with the whole library and nothing personal. Title, description and metadata are neutral, it is not indexed, and it offers neither PDF nor QR code: its address would show something else on another device.
- If a person changed the sentence, word or picture of a standard tile, every topic with this tile opens the personal page and shows the tile as changed (`isPersonal`). Otherwise the same tile would say something else in “More words” than on the home page. The public page keeps the original.

## Order never changes by itself

Only the person changes the order of the topics, with “Reorder” in “My topics”. New tiles and new topics go to the end, also ready-made ones that a later version brings. Hiding, showing, renaming, a new picture, or applying a template moves nothing: a hidden topic keeps its place.

Reordering is a mode of the list, not a page: switches and arrows disappear, handles appear. Two topics change places when they are tapped one after the other, with the keyboard as well; a dragged one takes the place of the other and those in between move up. Dragging is `drag.ts`, as in “My tiles”; at the handle a finger drags at once, elsewhere a swipe scrolls. Removing or hiding a tile moves the following ones up, as on the home page; the editor shows the pages as they will be, before “Übernehmen”, and has “Undo”.

## One draft

- “Übernehmen” in a topic, in a template or while reordering takes the changes over into the draft of the list. Only “Fertig” in the list stores it, all at once.
- Each view has its own “Undo”. What a view took over is one step in the list; the list also undoes switches, deleted topics and templates.
- Leaving a view drops only what was changed in it, leaving the list drops the draft. Both ask first if something would be lost.
- An own tile created on the way is stored at once by the usual editor and stays; only its place in the topic is dropped. The question says that the tiles are kept.
- A closed tab or app loses the draft, as in “My tiles”.

## Two windows

Saving compares three states (`rebase`): where the draft began, the draft, and what is stored now. Changes to different topics are combined, and so are a new order in one window and other changes in the other. If the same topic was changed in both windows, or both sorted the topics differently, nothing is saved, a message says so, and a second tap on “Fertig” takes the version on the screen.

## Sets

On the screen they are called “templates” (Marc, 30.12.2026).

`PRESETS` in `src/lib/topics.ts`. A set is a list of ready-made topics to show. Applying it changes only their visibility in the draft; own topics, contents, order, home page, tile size, voice and language stay. The preview can be changed first, lists the topics in the person’s own order, and “Undo” returns to the state before.

The sets are editorial suggestions. They are not clinically validated, are not assigned to a severity of aphasia, and the app recommends none.

## Backup, recovery copy, reset

- **Backup:** field `themen`, only if topics were ever changed. Older app versions ignore it. A file without it leaves the topics of the device alone. A file with it decides about every topic it could know; own topics that exist only on the device stay.
- **Order in the backup:** a new backup always names the order, even if nobody has sorted anything (`withOrder`), so restoring it brings exactly this order back; own topics that exist only on the device follow at the end. A file without `order` is older and says nothing about it: the order of the device stays, even if it was never sorted, and the new topics of the file follow at the end.
- **Recovery copy in the apps:** part of the stored entries, and one of the entries that mark web storage as present (`OWN` in `native/web/copy.ts`).
- **Delete my data:** removes own topics and own tiles from the others; which ready-made topics are shown is a setting and stays.
- **Reset the whole app:** everything. **Reset start page:** topics are not touched.

## Adding a ready-made topic later

1. Id in `MORE_TOPIC_IDS`, tiles in `TEMPLATE_TILES`, picture in `MORE_TOPIC_SYMBOLS`.
2. Name and short name in all 13 languages in `src/lib/topic-texts.ts`.
3. It starts hidden. A topic that appears by itself would change what a person has learnt.
4. Never rename or reuse an id, and leave `FIRST_TEMPLATE_IDS` as it is: the new topic then stands at the end for everybody who already uses the app.

A public board is something else and needs its own decision; see [boards.md](boards.md).

**Exchanging sets** between therapists is not built. A set is already only a list of ids, and own topics are separate from tile contents, so a file with a set could be checked with `checkTopics`. Such a file must stay anonymous; the backup is not suitable for it, because it contains photos, recordings and the aphasia card.

## Deviations from the work order (29.12.2026)

- Moving a tile: a tap on it opens “Up”, “Down” and “Remove from topic”. There is no dragging in this list, so nothing depends on a gesture.
- The button reads “Add tiles (2)” instead of “Add 2 tiles”: the languages need up to three plural forms.
- The categories have the names they already have in the app.
- A new own tile also stands at the end of the home page, as every own tile does. The page says so.

## Decisions and deviations (30.12.2026)

Marc’s decisions: one list for all topics; the order is set by the person and never changes by itself; “Fertig” in the list is the only place that saves; the visibility of a topic is switched only in the list; changed tiles look the same in every topic; public boards stay as they are.

- While reordering, “Back” reads “Back” instead of “My tiles”: it leads to the list, not out of the page.
- While reordering, the hint stays visible below the header, as in “My tiles”, unless the text is so large that too little would be left for the topics.
- Creating a topic without a tile is allowed. It waits in the list with the note “No tiles yet” and appears in “More words” once it has one.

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
- Is “Reorder” found, and is swapping by two taps understood without help?
