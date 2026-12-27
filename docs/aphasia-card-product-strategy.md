# Aphasia card: product, decisions, open points

As of 27.12.2026. The aim is the clearest and simplest card, ready to use at once and always on the phone. Not the one with the most functions.

## What was wrong before (up to 1.15.2)

- A first visitor saw an explanation and “Personalize my card” before anything could be used.
- The card existed twice: large above the board and again on its own page, with different buttons.
- The editor mixed content with voice, lock screen and printing.
- Digital use ended with paper: there was no picture to save or send.

## Who does what

| Situation | What the page offers |
|---|---|
| First visit, for example from a search | The ready card with the standard sentences, “Read aloud”, “Customize”, “Save & share”. The app and “Recommend this tool” stand below |
| Someone who uses the app | The same page with their own card, larger, without heading or advertising |
| A conversation | Card, read aloud, other language |
| Always with you | Save as a picture, share, lock screen, PDF and print |
| No personal details wanted | Standard card as a picture, or the ready-made PDF per language |

“First visit” means: nothing stored and not opened from the home screen. The check runs before the first paint. The apps never show the public version.

## Navigation

| Page | Leads to | “Back” |
|---|---|---|
| `my-card/` | Edit, save | Board |
| `my-card/edit/` | “More options” (second view of the same form) | Where it was opened: card or settings |
| `my-card/save/` | Picture and sharing on the spot, lock screen, print | Card |
| `aphasia-card/` (lock screen), `my-card/print/` | Sheets | Save page |

The card button on the board opens `my-card/`. No address was renamed.

## Decisions

- **One card view.** The large card above the board is gone; the page is the card.
- **Six requests, then “More options”.** Further requests, difficulties, own explanation, personal details and thanks are one step away. Everything that could be set before can still be set.
- **Removed from the editor:** voice, lock screen, print. The voice is a setting of the app; the other two are ways to save.
- **The standard sentence stays** until Marc decides. “Speaking and understanding can be difficult for me.” is a new choice under “My explanation”. That a shorter sentence works better is an assumption, not a finding. The same holds for requests as direct sentences (“Give me time.”); they are not built.
- **Stored cards are never changed.** Only one new value for the explanation; IDs and storage keys are the same.
- **“Not an official document” stays** below the card for first visitors although the mock-up leaves it out: the German word “Ausweis” could suggest the opposite.
- **The language of the card** goes along to saving, lock screen and print, and ends when the card is left. It is not stored.
- **Own words are never translated.**

## Pictures, sharing, PDF

- Everything is drawn on the device: no library, no upload, no server. Picture and PDF use the same drawing code, so they look alike. The picture is a PNG, 1200 px wide.
- **Name and contact are left out** of picture, PDF and print until somebody ticks them, every time. The lock screen picture keeps the choice, because it is made again after every change of the card. If the card holds personal or own text, a preview comes first.
- “Share” passes only the picture to the share menu, never an address with personal content. Without a share menu it is saved and the page says so.
- “Recommend this tool” shares the public address only.
- The lock screen picture leaves room for the clock and the lower buttons, shows at most three requests and leaves out the long explanation.
- PDF: every side is a picture with an invisible, tagged text layer, because embedding fonts for Chinese and Cyrillic would cost megabytes.
- **Limits:** an app cannot set the lock screen itself. On the iPhone, a picture gets into Photos through the share menu. The Android app has only the dialog for saving files, so “Share” is not offered there; a share menu needs a change in the native part. App versions before this one do not know “Speaking and understanding can be difficult for me” and fall back to the standard explanation when they read a backup: release the store apps together with the website. Saved copies do not change with the card; the page says so.

## What may be said

Allowed: “tells others how to communicate with you”, “based on principles of supported conversation”, free, no ads, no sign-up, 13 languages.

Not allowed without evidence: clinically tested, tested with people with aphasia, proof of understanding or consent, suitable for emergencies, best in the world. The card is not an official document.

## Prototype: Yes / No / Don't know under the card

Switched off. `PUBLIC_CARD_ANSWERS=1 npm run preview:upload` shows it in the preview only. The answers are never stored, counted or called “confirmed”.

For it: the card asks for yes-or-no questions, the answer would be right there. Against it: the card is held towards the other person, so the buttons are upside down for the one who answers; it takes space from the requests; the board already has the three answers. **Decision: Marc.** Recommendation: try it with some people first.

## Wording that needs a native speaker

No language except German has been checked by a native speaker ([language-review.md](language-review.md)). Open points:

| Language | Question |
|---|---|
| it | Would “tessera” be more usual than “scheda afasia”? |
| nl | Would “afasiekaartje” be more usual than “afasiekaart”? |
| pl | “Karta afazji” or “karta osoby z afazją”? Is “pytania tak lub nie” natural? |
| ru, uk | Is “карточка афазии” / “картка афазії” understood without an explanation? |
| zh | Is 失语症卡片 the usual term? |
| fr | “Questions par oui ou non” or “questions fermées”? |
| all | The texts in `src/lib/card-texts.ts` are new (27.12.2026), above all “Save & share”, “More options” and the short explanation |

## Usability test (not carried out)

Five to eight people with aphasia of different severity, plus three people who do not know aphasia. No recording without consent; no names in the notes. Say one short sentence, show the picture, wait at least ten seconds.

| Task | Passed when |
|---|---|
| “Show me your card.” | Card visible, held towards the other person |
| “Let the phone read it.” | “Read aloud” found without help |
| “Change one thing the other person should do.” | One request changed, back on the card |
| “Show it in French.” | Language changed; and back again |
| “Save it on your phone.” | Picture found again in Photos or Files |
| “Send it to someone you trust.” | Share menu open, the right picture in it |
| Other person reads the card for ten seconds | Names two of the three requests |

Compare in the same session, order changed from person to person: standard explanation and short explanation; “Give me time to respond” and “Give me time.” Ask the other person what the card says.

For every task note: done alone or with help, taps that were not needed, errors, words not understood, and how easy it felt (three faces).

Note: where help was needed, wrong taps, words not understood. Change what fails for two or more people.

## Later, only with evidence of need

| Idea | Effort | Condition |
|---|---|---|
| More languages | About two days each with review | Native speaker available; right-to-left scripts need layout work |
| Template for associations | Three to five days | A partner asks for it |
| Moving the card between devices | None now: the backup file does it | Reports that the backup is too hard |
| Apple and Google Wallet | One to two weeks, certificates and a server | See [wallet-evaluation.md](wallet-evaluation.md); card content would leave the device |

## Not verified

Real iPhone and Android devices, VoiceOver and TalkBack, Acrobat, a physical printer, people with aphasia. Steps: [device-test-checklist.md](device-test-checklist.md), section 7. Whether Google has indexed the pages is unknown.
