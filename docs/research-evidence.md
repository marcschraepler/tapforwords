# Research evidence behind the product texts

Status: checked 2026-12-20 against PubMed abstracts (full text only for Light 2019 and the first part of the ASHA page); drawing checked 2026-12-21 (Sacchett 1999 abstract, ASHA AAC page). Nothing here is a claim about Tap for Words itself.

## Rules

1. Four layers stay separate in every text: the research (what a study examined and found), the design decision we derive from it, the feature that exists, and the pending evaluation (Tap for Words itself has not been scientifically evaluated).
2. No text claims effectiveness, clinical validation, certification or superiority, and none names an institution, seal or testimonial.
3. Sources are cited only through `STUDIEN`, `PRAXIS` and `sourceById` in `src/lib/about.ts`.
4. Research questions for professionals stay in this file and in the internal fact sheet, never on the website.
5. A feature sentence is removed from every text if its feature is cut from a release.

## Matrix

| ID | What the source says | Population, method | Transfer | Limits | Visibility |
|---|---|---|---|---|---|
| petroi2014 | The number of symbols per screen and the number of levels affected accuracy and response time when identifying symbols. | 10 people with Broca aphasia, 10 without; finding symbols on a speech-generating device; experiment. | Supports keeping the number of tiles per view small and adjustable. | No optimal number shown. The figures per condition were not read in full text (publisher page 403), so no text states a number from the study. Small sample, one aphasia type, other devices and symbol sets. | Listed in `STUDIEN`; cited for principle 1 |
| nakkawita2023 | Two AAC apps were compared in people with aphasia without AAC experience. Without training no significant learning was seen; the authors stress the role of training. | 9 people with aphasia; pilot study, Proloquo2Go against Speak for Yourself. | A warning against promising “usable without introduction”. | Pilot, small sample, other apps. Supports no design principle of Tap for Words. | Internal only |
| russo2017 | Studies of high-technology AAC after stroke are mostly positive but inconsistent; high-technology AAC is classed as a compensatory strategy. | Systematic review, adults with post-stroke aphasia. | Frame for all principles: AAC technology is a reasoned approach, the evidence is heterogeneous. | Says nothing about Tap for Words. | Listed in `STUDIEN`; cited by no principle |
| ashaAac | AAC can combine several forms (boards and books, pictures, photographs, writing, line drawings, drawing or writing on a tablet, speech-generating devices and apps). Vocabulary should reflect the person's personality, preferences and values. Communication partners belong to AAC. | Practice guide of a professional body, not a study. | Supports principles 3 (several ways) and 4 (individual adaptation) as practice guidance. | Read verbatim only in the first part of the page. “Personal photos” is not in that text, only “photographs”. No effectiveness claim. | Listed in `PRAXIS`; cited for principles 3 and 4 |
| sacchett1999 | A 12-week drawing therapy programme improved communicative drawing; other language and gesture scores did not change. Carers reported effects at home. | 7 people with severe, long-standing aphasia; therapy study on individual and group sessions, no control group reported in the abstract. | Supports offering drawing as one more way to communicate (principle 3), together with ASHA. | Trained drawing in therapy, not an untrained digital drawing area; abstract only; very small group. No effect of the Tap for Words drawing area has been studied. | Listed in `STUDIEN`; cited for principle 3 |
| light2019 | For adults with acquired conditions, research supports personalised photo scenes and text fields beside the scene. Tentatively: number, type and pairing of symbols in grids can affect performance. | Review of eye-tracking and performance studies. | Supports personalisation (4) and, tentatively, grid density (1). | About scene images, not photos in tiles. Screen studies only. The grid findings are called tentative by the authors. | Cited for principle 4 only |
| gomez2023 | Design guidelines for mobile apps for older adults. | Systematic review; not aphasia specific. | General legibility and operability (1). | Not aphasia specific. Not rechecked. | Cited for principle 1 |
| rose2011 | Aphasia-friendly written information: content and design. Participants preferred the aphasia-friendly versions. | 40 adults with aphasia, interviews. | Legibility and layout of single views (1). | Printed health information, not AAC grids. | Cited for principle 1 |
| ireadmore2022 | Co-design of a digital aphasia therapy app. | Framework analysis of a co-design process. | Involving people with aphasia, adaptability (4). | Therapy app, not AAC. Not rechecked. | Cited for principle 4 |
| brown2019, hux2020, knollman2022 | Hearing and reading together can improve comprehension and efficiency (27 adults); a medium rate was preferred (25); personally chosen settings shortened reading time at equal accuracy (20). | Experiments with adults with aphasia. | Text and speech offered together and adjustable (3). | About reading and comprehension, not expression. Pictures not examined. | Cited for principle 3 |
| kagan2001, simmons2010, simmons2016 | Training conversation partners improves their conversation skills (controlled trial, 40 volunteers); two systematic reviews (31 and 25 studies) report positive results. | See left. | Justifies involving the conversation partner (5). | About training people, not an app. Acute aphasia insufficiently covered. | Cited for principle 5, unchanged |
| Big CACTUS | Study of computer-based word practice. | – | About word training, not AAC. | Not examined here. | Neither on the website nor in code |
| others (liu2021, wildenbos2018, urbano2020, altamimi2026, tilton2023, allen2025, adikari2025, dietz2020) | – | – | – | Unchanged, not rechecked. | Unchanged |

## Citations of the new entries

- Petroi D, Koul RK, Corwin M. Effect of number of graphic symbols, levels, and listening conditions on symbol identification and latency in persons with aphasia. Augment Altern Commun 2014;30(1):40-54. PMID 24575783.
- Russo MJ et al. High-technology augmentative communication for adults with post-stroke aphasia: a systematic review. Expert Rev Med Devices 2017;14(5):355-370. PMID 28446056.
- Nakkawita SG, Duncan ES, Hartzheim DU. AAC apps for aphasia: a pilot study on the role of intuition and learning. Disabil Rehabil Assist Technol 2023;18(5):610-620. PMID 33756090.
- ASHA. Augmentative and Alternative Communication (AAC), Practice Portal.
- Sacchett C, Byng S, Marshall J, Pound C. Drawing together: evaluation of a therapy programme for severe aphasia. Int J Lang Commun Disord 1999;34(3):265-289. PMID 10884902.

## Open gap: freehand drawing on a device

No source in this file examines untrained freehand drawing on a phone or tablet as a communication aid for adults with aphasia. Texts may say that drawing is one way to communicate, never that the drawing area helps or improves anything.

## Translations

The seven languages other than German and English follow the same sentences, with the vocabulary already used in each language. They are not checked by native speakers; Marc approves them before release.

## First use: “Accessible from the first interaction” (21.12.2026)

What was built: on the first visit to the board, one line below the subtitle says what to do and what happens (“Tap a picture. The app shows the sentence large and reads it aloud.”). It has no box, no button and no highlight on a tile. The first large view (any tile, “Yes”, “No”, “Don't know”, the aphasia card, “Show and speak”) ends it for good; it disappears behind the open large view, so nothing moves under the finger. Short phones (height up to 700 px) show only “Tap a picture.” in the subtitle's place; landscape shows it in the header row beside the name; the computer page has its own invitation beside the phone and does not show it. Not shown to anyone who has saved anything (own tiles, arrangement, settings, card, drawing) or saw the first-start hint removed on 16.12.2026 (same storage key `navigator-sprechhilfe-erstinfo`). No audio before a tap, no timer, no extra tracking.

Why not the earlier hint: the card removed on 16.12.2026 pushed the tiles down by about a card's height, needed a separate “Got it” and highlighted one tile (“Thirst”). The line takes one or two text lines (or none extra on short phones and in landscape) and needs no extra action.

Alternatives compared:

| | Cognitive and language load | Actions to first sentence | Board space and stability | Returning users |
|---|---|---|---|---|
| A. Nothing | None, but the purpose of a tap is not said | 1 | Unchanged | Unaffected |
| B. One line on the board (chosen) | Two short sentences, read once | 1 | Up to two lines on tall phones, none extra on short phones and in landscape | Never shown again |
| C. Optional one-step introduction (screen or dialog) | A screen to read and a decision before communicating | 2 or more | Covers the board | Must be skipped |
| D. Permanent hint | Low, but always there | 1 | Costs space for good | Clutter for people who know the app |

### Evidence-to-design mapping

Categories: A normative (WCAG 2.2), B established guidance, C empirical evidence in aphasia, D findings from related groups or contexts, E our own hypothesis.

| Decision | Source and finding | Cat. | Limits | How to evaluate |
|---|---|---|---|---|
| The real first tap is the introduction; no tour, no simulated tile | Apple HIG Onboarding: people learn more by doing the task than by watching instructions; onboarding fast and optional. NN/g (Kendrick 2020, n=70, four iPhone apps): no significant difference in success or time with or without a tutorial; tutorial readers rated tasks harder | B, D | General users, not aphasia | Does a first-time user open a sentence without help? |
| Instruction in context, next to the tiles, not before them | Apple HIG Onboarding (context-specific tips); NN/g Laubheimer 2023 (contextual “pull” help over “push” tutorials); COGA 4.6.1 Limit Interruptions, 4.6.2 Make Short Critical Paths | B | Guidance, not tested with aphasia | Hesitation before the first tap |
| Say the purpose and the result of the action | COGA 4.2.1 Make the Purpose of Your Page Clear, 4.2.5 Clearly Identify Controls and Their Use; WCAG 3.3.2 Labels or Instructions | A, B | – | Can the person say or show what the app does after one tap? |
| Wording: two short sentences, active, familiar words, action in bold, icon beside text | COGA 4.4.1 Use Clear Words, 4.4.2 Simple Tense and Voice, 4.4.5 Keep Text Succinct, 4.4.9 Separate Each Instruction, 4.2.7 Icons that Help; SCA (Aphasia Institute): short simple sentences, key words written; Rose et al. 2011: 40 adults with aphasia preferred aphasia-friendly written material | B, C | Rose 2011 checked in the abstract only; its detailed design rules are not cited from it. Printed health information, not app text | Reading difficulty observed in tests |
| Minimal support, no tutorial voice, adult tone | SCA: start with minimal support, add only as needed, overuse can feel patronising; acknowledge competence | B | Conversation-partner training, transferred to an interface | Do participants find the line patronising? |
| No dismiss button, no timer; ended by the user's own first tap | Apple HIG Accessibility (cognitive): avoid views that dismiss on a timer; WCAG 2.2.1, 2.2.2 not triggered | A, B | – | Does it ever disappear before it was read? |
| Nothing moves under the finger; the line leaves behind the open large view; short phones and landscape add no height | COGA 4.5.1 Ensure Controls and Content Do Not Move Unexpectedly, 4.9.1 Let Users Control When Content Moves; WCAG 3.2.1, 3.2.2 | A, B | – | Automated test: page-1 tiles stay where returning users have them, nine languages, six screen sizes |
| Large targets unchanged; tiles barely smaller | Gomez-Hernandez et al. 2023 (review, older adults): simplify, keep controls large and apart | D | Not aphasia specific; abstract only | Mis-taps in tests |
| Pictures with words plus spoken output as the experienced result | Brown 2019, Hux 2020, Knollman 2022 (see principle 3): hearing and reading together can help comprehension | C | About comprehension, not first use | – |
| Shown only once; Help keeps the full explanation (“Communicate with tiles”) | Apple HIG Onboarding: not shown again, findable in Help; COGA 4.8.5 Make It Easy to Find Help; 4.7.5 Do Not Rely on Memorizing | B | – | Do returning users ever see it again? |
| Do not promise that the app needs no introduction | Nakkawita et al. 2023 (9 people with aphasia, no AAC experience): no significant learning across two trials, training matters; Wallace and Hux 2014 (2 people with severe aphasia): a transparent layout needed fewer learning sessions | C | Pilot and case studies, other apps | – |
| That this one line helps people with aphasia communicate on their own | No study found on first use or onboarding of AAC apps in aphasia (PubMed search 21.12.2026) | E | Hypothesis | Test below |

Public text: eighth design principle “Accessible from the first interaction” (`id: 'uh-first-use'`) in `src/lib/about.ts`, all nine languages, on the website's research page and in the app's design principles. It cites `appleOnboarding`, `coga`, `sca` (in `PRACTICE`) and `rose2011`, and says that the line has not been tested with people with aphasia. NN/g, Wallace and Hux 2014 and Nakkawita 2023 stay internal.

### Sources added here

- W3C. Making Content Usable for People with Cognitive and Learning Disabilities. Working Group Note, 29 April 2021. https://www.w3.org/TR/coga-usable/ (informative, not part of WCAG conformance).
- W3C. Web Content Accessibility Guidelines (WCAG) 2.2. Recommendation, 12 December 2024. https://www.w3.org/TR/WCAG22/
- Apple. Human Interface Guidelines: Onboarding; Accessibility (Cognitive). https://developer.apple.com/design/human-interface-guidelines/onboarding
- Aphasia Institute. Supported Conversation for Adults with Aphasia. https://www.aphasia.ca/communication-tools-communicative-access-sca ; Kagan A. Aphasiology 1998;12(9):816-830. doi:10.1080/02687039808249575.
- Rose TA, Worrall LE, Hickson LM, Hoffmann TC. Aphasia friendly written health information: content and design characteristics. Int J Speech Lang Pathol 2011;13(4):335-347. PMID 21682542.
- Kendrick A. Mobile Tutorials: Wasted Effort or Efficiency Boost? Nielsen Norman Group, 2020. https://www.nngroup.com/articles/mobile-tutorials/ ; Laubheimer P. Onboarding Tutorials vs. Contextual Help. NN/g, 2023. https://www.nngroup.com/articles/onboarding-tutorials/
- Wallace SE, Hux K. Disabil Rehabil Assist Technol 2014;9(2):173-182. PMID 23692409.
- Microsoft Inclusive Design (recognise exclusion, learn from diversity, solve for one, extend to many). https://inclusive.microsoft.design/

### Still to test with people with aphasia

Task without demonstration: “Please tell me with the phone that you would like a drink.” Record only: done alone, with a hint, with help, or not done; hesitation; controls misunderstood; extra actions; reading or motor difficulty; whether the line helped or distracted. No names, health data or communication content. The product is evaluated, not the person. Open questions: is the line read at all; is “picture” understood for a tile; does the line matter for people who cannot read; do relatives and therapists who open the link from social media understand the purpose without the line's second sentence on short phones.

Usage statistics can show whether a first visit reaches a large view (share of visits with `gross`), not comprehension, independent use, clinical benefit or suitability for a given impairment.
