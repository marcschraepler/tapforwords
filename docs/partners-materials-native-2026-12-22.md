# Partners, setup, print materials and native functions (2026-12-22)

Findings and prototypes, not a roadmap and no approval to build. Studies mostly read as abstracts; nothing here was tested with people with aphasia or on real devices.

## Personal recordings: what was built

One optional row in the sheet of an own tile; nothing on the board. Mono WAV, at most 15 seconds, in a database of its own (`tap-for-words-recordings`), under the identifier of the tile. The recording belongs to the draft: only “Speichern” keeps it.

| Decision | Why |
|---|---|
| Own tiles only | The standard tiles have checked recordings; a personal sentence, name or dialect does not |
| WAV instead of the browser's format | Browsers record in different formats; a backup has to play on another phone. About 32 KB per second |
| Tap to start, tap to stop | Holding a button is hard with one hand or a tremor |
| A changed text only asks whether the recording still fits | Deleting it would destroy a person's voice without being asked |
| Damaged recording: the device voice speaks | A tile must never be silent because of its recording |
| Backup stays version 1 with an extra field | Older app versions ignore it, older files load as before |

Limits: a photo tile without text whose recording is damaged stays silent. A recording longer than 15 seconds ends by itself without a separate notice.

## Partner support

Evidence supports **training** partners (Kagan 2001 and 2018, 40 dyads), not a sheet or an app hint. In Better Conversations (8 couples, no control group) unhelpful behaviour decreased, helpful behaviour did not increase ([Best 2016](https://pmc.ncbi.nlm.nih.gov/articles/PMC5097900/)). Written choices helped three people with severe aphasia to longer exchanges ([Garrett 1993](https://digitalcommons.unl.edu/dissertations/AAI9406076)). No study was found on drawing together on one device, on tapped versus spoken yes/no, or on key words written by the partner alone.

Already covered: Yes / No / Don't know on the board, repair phrases (“Verstehe nicht”, “Nicht gemeint”, “Fast richtig”), a shared drawing surface, photo tiles without text, requests on the aphasia card. The gap is guidance, not a function.

Three concepts, all help text without a new control, waiting for Marc:

1. Four sentences under „Für Angehörige“: write key words, offer two or three words plus “something else”, say back what you understood, check important things a second way. Against it: text is not training.
2. One sentence in the help for drawing: two people can draw and write on it. Against it: paper is larger and at hand.
3. One sentence in the help for own tiles: a photo can start a conversation. Against it: evidence from 2 to 8 people.

Rejected: a choice mode, a confirmation after every answer, a yes/no test. Of 29 people judged unreliable with yes/no, 5 answered all ten easy questions correctly ([NCT03257696](https://clinicaltrials.gov/study/NCT03257696)); a test could give false certainty.

## Supported first setup

No wizard. The existing functions are enough: choose two situations together, “Neue Kachel” with a symbol (the sentence is filled in), a photo or an own recording if wanted, move the tiles to the front. A relative or therapist can prepare tiles on another phone and pass on single tiles (since 25.12.2026, “Meine Daten”); the board, settings and card of the other device stay as they are. Do not use the full backup for this: it also carries settings, order and aphasia card. The setup sheet for the trial describes exactly this.

## Print materials

The existing board print was checked on A4 in German and Polish: rows stay whole, long own sentences fit. The full sentences were 10.5 pt; they are now 12 pt.

Two prototypes from existing pictures and texts, not part of the app: small cards (10 per A4, 85 × 54 mm) and a bilingual sheet (German and Polish; any pair of languages works, because phrases share their identifiers). Both also work with an empty battery. Before publishing: native-speaker check of each language pair.

Rights: sentences and layout are the project's own. The pictures were generated with ChatGPT; whether copyright exists in them and which licence others would get is open and belongs to the legal questions in `store-readiness.md`. Phosphor icons are MIT.

## Native functions

| Worth a prototype | Condition |
|---|---|
| Direct way to the aphasia card: Android shortcut, iOS control for the Lock Screen and Control Center | iOS 18 for the control; needs Xcode and the Android SDK |
| Check in Assistive Access (`UISupportsFullScreenInAssistiveAccess`) | iOS 17; look first, claim nothing before |

Already used: recovery copy, share, print, system text size, haptics. Not worth it: on-device language models (few devices, invented statements), Personal Voice (no European language besides English, needs reading aloud), picture recognition (a wrong word does harm), handwriting recognition (does not get around aphasia), Siri as the main way (needs speech).
