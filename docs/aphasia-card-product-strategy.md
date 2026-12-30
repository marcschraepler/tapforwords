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
| Public address in a browser: search, link, bookmark, first visit or coming back | The card (own or standard), “Read aloud”, “Customize”, “Save & share”. The app and “Recommend this tool” stand below |
| Card button on the board, installed app, store app | Only the card, its language and “Read aloud”. Changing, saving and sharing are in the settings under “My aphasia card” |
| Settings → “My aphasia card” | Two rows: “Edit my card”, “Save & share”. No card, nothing to read aloud |
| A conversation | Card, read aloud, other language |
| Always with you | Save as a picture, share, lock screen, PDF and print |
| No personal details wanted | Standard card as a picture, or the ready-made PDF per language |

Two views of one page with one card and one set of data (Marc, handover V3, 27.12.2026). **What is stored on the device never decides**: before, anyone who came back with a card lost the public tool. The card button on the board marks its history entry (`appCardShown`, no card data in it), so reloading, back and forward keep the view and other tabs are not affected. Another language of the app keeps the view. A tap on the button before the page router has loaded leaves a short-lived note for the next page instead (`sh-karte-zeigen`, a time, no card data). Typing the address again is a new way in. Links from other pages, such as “For professionals”, open the public tool; it has no “Back” in the page, the browser's own leads back. The installed app and the store apps always show only the card. Without the mark, for example when the browser lost the history, the public tool shows. The check runs before the first paint.

## Navigation

| Page | Leads to | “Back” |
|---|---|---|
| `my-card/` | Edit, save | Board |
| `my-card/edit/` | “More about my card” (second view of the same form) | Where it was opened: card or “My aphasia card” |
| `my-card/save/` | Picture and sharing on the spot, lock screen, print | Where it was opened: card or “My aphasia card” |
| `help/my-card/` (“My aphasia card”, not indexed) | Edit, save | Settings |
| `aphasia-card/` (lock screen), `my-card/print/` | Sheets | Save page |

The card button on the board opens `my-card/`. No address was renamed.

## Decisions

- **Order of the editor (Marc, 30.12.2026), a deliberate product decision, not to be rearranged in passing:** 1. title “Edit my card”, 2. “What helps you communicate?” with the main requests to choose and arrange, 3. “More about my card”, 4. “Personal details”, 5. “Done”. Communication comes first; personal details complete the card but do not determine how it is used. The question is the heading of its list and no longer the title of the page; one sentence explains the dots, and there is no sentence below the header.
- **Personal details (Marc, work order and mock-ups of 30.12.2026):** three optional fields, name, contact person and phone number, open below “More about my card” instead of in a closed group. They are never read aloud. On every output the name stands below the heading, without a label, and the contact at the end; what is empty leaves neither label nor line. The requests stay the main content. No further personal data: no date of birth, address, photo or medical details; the card is not an emergency pass. The contact is called “contact person” in all languages, no longer “trusted person”, which is a legal term in some of them.
- **One sentence beside the card (Marc, 30.12.2026):** on a computer the column says once what the card is for (`entryText`). The hint with the arrow said nearly the same and is gone there.
- **One card view.** The large card above the board is gone; the page is the card.
- **Six requests, then “More about my card”.** Further requests, difficulties, own explanation and thanks are one step away. Everything that could be set before can still be set.
- **The person decides what comes first (Marc, 30.12.2026).** Main requests, further requests and difficulties are arranged with the six dots, each within its group; explanation, own request, personal details and thanks keep their places. They look and work like the list of “My topics”, with a switch in every row. Switching and arranging never change each other. The card itself shows no grips. How it is stored and what follows it: `docs/ios-hig-audit-and-design-system.md`, section 41.
- **Removed from the editor:** lock screen and print; they are ways to save.
- **Voice (Marc, 30.12.2026, replaces the decision of 27.12.2026):** no voice row in “My aphasia card” or in the editor. The card speaks with the voice of the tiles, and that is chosen in the settings only. The rows came from a time when the card sounded different; `one-voice.test.ts` now keeps both the same in every language. Visitors of the public card reach the settings by way of the board.
- **The standard sentence stays** until Marc decides. “Speaking and understanding can be difficult for me.” is a new choice under “My explanation”. That a shorter sentence works better is an assumption, not a finding. The same holds for requests as direct sentences (“Give me time.”); they are not built.
- **Stored cards are never changed.** Only one new value for the explanation; IDs and storage keys are the same.
- **“Not an official document” stays** below the card for first visitors although the mock-up leaves it out: the German word “Ausweis” could suggest the opposite.
- **The language of the card** goes along to saving, lock screen and print, and ends when the card is left. It is not stored.
- **Own words are never translated.**

## The card held out to someone

- **It fills the screen however little is on it:** a smallest height, never a fixed one; longer content grows and scrolls. No request: the blue part fills the card and “Please” is gone. One short request: large and centred. Two to four: picture and text spread over the height. Five and more: closer together.
- **Dark mode, look B:** the lower part of the card stays light, as on the board tiles and in the saved picture. Look A (dark like the app) was compared and dropped. Reasons for B: the other person knows neither the app nor its dark mode, black on white reads best in daylight, and the pictograms need no white boxes. Against it: brighter in a dark room. This is a judgement, not a tested preference. Marc confirmed B on 27.12.2026.
- The styles hang on the page and this view only; the saved picture, PDF, print and lock screen do not use them.

## Pictures, sharing, PDF

- Everything is drawn on the device: no library, no upload, no server. Picture and PDF use the same drawing code, so they look alike. The picture is a PNG, 1200 px wide.
- **Name and contact are left out** of picture, PDF and print until somebody ticks them, every time a picture is opened for saving and on every visit of the print page; there the tick stays beside the visible preview while the page is open. The lock screen picture keeps the choice, because it is made again after every change of the card. Beside every tick stands what it means: others can then see these details. If the card holds personal or own text, a preview comes first.
- “Share” passes only the picture to the share menu, never an address with personal content. Without a share menu it is downloaded and the page says so. The page never claims “saved” for a download: a browser does not report it. Only the save dialog of the Android app does. If the picture takes so long that the browser would refuse the share menu, the page asks for a second tap.
- “Recommend this tool” shares the public address only.
- The lock screen picture leaves room for the clock and the lower buttons, shows at most three requests and leaves out the long explanation.
- PDF: every side is a picture with an invisible, tagged text layer, because embedding fonts for Chinese and Cyrillic would cost megabytes.
- **Limits:** an app cannot set the lock screen itself. On the iPhone, a picture gets into Photos through the share menu. In the Android app “Share” opens the share menu and “Save” the dialog for saving (checked on an emulator with Android 17, 27.12.2026); it needs a new store version of the app. App versions before this one do not know “Speaking and understanding can be difficult for me” and fall back to the standard explanation when they read a backup: release the store apps together with the website. Saved copies do not change with the card; the page says so.

## Search and first impression

- Page titles say “free digital aphasia card” in all languages (27.12.2026), no longer “create and print”. Printing is named in the description. English uses “ID card” in the title because the American associations do; the card itself stays “Aphasia card”.
- Checked live on 27.12.2026: all 13 public card pages are current, indexable and linked to each other; editor, saving, lock screen and print are not indexable. Whoever opened the app before can see the previous page for one visit, or longer while offline: that is the offline copy, not a fault.
- Whether and how Google lists the pages is unknown.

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
| fr, nl, uk, zh | The yes-or-no request on the card. An AI review suggests fr “Posez-moi des questions par oui ou par non”, nl “ja/nee-vragen”, uk “Ставте запитання на «так» чи «ні»”, zh “问能用“是”或“不是”回答的问题”. Not changed: it is on every card and has a recording |
| nl | “bemoeilijkt mijn vermogen” in the standard explanation; suggestion: “Door afasie is het voor mij moeilijk om taal te gebruiken en te begrijpen.” Not changed, same reason |
| es, pt, nl, pl | Names of the iPhone menu entries for saving a picture (check on a device) |
| all | The texts in `src/lib/card-texts.ts` are new (27.12.2026), above all “Save & share”, “More about my card” and the short explanation |

## Usability test (not carried out)

Ready to use, with a record sheet: [German](partners/aphasia-card-test-de.md), [English](partners/aphasia-card-test-en.md), [French](partners/aphasia-card-test-fr.md).

Five to eight people with aphasia of different severity, plus three people who do not know aphasia. Compare the standard and the short explanation in the same session, order changed from person to person. Direct requests (“Give me time.”) can be compared on paper; only German changes its grammatical form, so do not add up the languages. Change what fails for two or more people.

## Later, only with evidence of need

| Idea | Effort | Condition |
|---|---|---|
| More languages | About two days each with review | Native speaker available; right-to-left scripts need layout work |
| Template for associations | Three to five days | A partner asks for it |
| Moving the card between devices | None now: the backup file does it | Reports that the backup is too hard |
| Apple and Google Wallet | One to two weeks, certificates and a server | See [wallet-evaluation.md](wallet-evaluation.md); card content would leave the device |

## Not verified

Real iPhone and Android devices, VoiceOver and TalkBack, Acrobat, a physical printer, people with aphasia. Steps: [device-test-checklist.md](device-test-checklist.md), section 7. Whether Google has indexed the pages is unknown.
