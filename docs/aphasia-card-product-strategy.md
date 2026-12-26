# Aphasia card: product, decisions, open points

As of 26.12.2026. The aim is the clearest and simplest card, not the one with the most functions.

## Who does what

| Situation | What the page offers |
|---|---|
| First visit, for example from a search | What the card is for, “Personalize my card”, “Use this card now”, print or save. The app is mentioned below the tool |
| Someone who uses the app | Board: card large, “Edit” opens the editor with voice, lock screen and print. Card page: own card, “Show my card”, edit, lock screen, print or save |
| A conversation | Card large, read aloud, other language. No advertising, no notices |
| Paper | Credit card size (86 × 54 mm) or large, printer or PDF, one or two languages |
| No personal details wanted | Ready-made PDF per language |

“First visit” means: nothing stored and not opened from the home screen. The check runs before the first paint. The apps never show the public version.

## Decisions

- **The sentence stays.** “Aphasia affects my ability to use and understand language. Aphasia itself does not affect intelligence.” It explains, it does not claim that the person understands everything.
- **Three default requests, ten to choose from.** Time, slow and clear, yes-or-no questions. More requests make the card harder to read for the other person.
- **IDs and storage keys are unchanged.** The PDF, the languages and the contact choice are per copy and are not stored.
- **The PDF is made on the device.** No library, no upload. Every side is a picture with an invisible, tagged text layer, because embedding fonts for Chinese and Cyrillic would cost megabytes. Letter size where printers hold it, otherwise A4; the card has the same size on both.
- **Own words are never translated.** The page says so, and the PDF marks their language.
- **More than two sides are printed large,** because they cannot be folded into one card. Text is never shrunk below the basic size.
- **Lock screen:** short version suggested, name and phone off by default, no clock in the saved picture.
- **Rejected:** more requests, choice of colours or paper size, user accounts, links that carry card content.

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
| all | The texts in `src/lib/card-texts.ts` are new (26.12.2026) |

## Usability test (not carried out)

Five to eight people with aphasia of different severity, plus three people who do not know aphasia. No recording without consent; no names in the notes. Say one short sentence, show the picture, wait at least ten seconds.

| Task | Passed when |
|---|---|
| “Make this your card.” (first visit, no help) | One request changed, back on the card |
| “Show it to me.” | Card large within three taps |
| “Put your name on it.” | Group found, name visible on the card |
| “I need it on paper.” | PDF saved or print dialog open |
| Other person reads the card for ten seconds | Names two of the three requests |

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
