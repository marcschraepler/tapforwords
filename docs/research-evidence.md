# Research evidence behind the product texts

Status: checked 2026-12-20 against PubMed abstracts (full text only for Light 2019 and the first part of the ASHA page); drawing checked 2026-12-21 (Sacchett 1999 abstract, ASHA AAC page). Nothing here is a claim about Tap for Words itself.

## Rules

1. Four layers stay separate in every text: the research (what a study examined and found), the design decision we derive from it, the feature that exists, and the pending evaluation (Tap for Words itself has not been scientifically evaluated).
2. No text claims effectiveness, clinical validation, certification or superiority, and none names an institution, seal or testimonial.
3. Sources are cited only through `STUDIEN`, `PRAXIS` and `quelleNachId` in `src/lib/sprechhilfe-ueber.ts`.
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
