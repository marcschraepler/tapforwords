# Research evidence behind the product texts

Status: last extended 2026-12-25 (section “Evidence to design”). First checked 2026-12-20 against PubMed abstracts (full text only for Light 2019 and the first part of the ASHA page); drawing checked 2026-12-21 (Sacchett 1999 abstract, ASHA AAC page). Nothing here is a claim about Tap for Words itself.

## Rules

1. Four layers stay separate in every text: the research (what a study examined and found), the design decision we derive from it, the feature that exists, and the pending evaluation (Tap for Words itself has not been scientifically evaluated).
2. No text claims effectiveness, clinical validation, certification or superiority, and none names an institution, seal or testimonial.
3. Sources are cited only through `STUDIEN`, `PRAXIS` and `sourceById` in `src/lib/about.ts`.
4. The website says openly what has not been studied (since 25.12.2026). Detailed research questions for professionals stay in this file and in the internal fact sheet.
5. A feature sentence is removed from every text if its feature is cut from a release.

## Matrix

**Numbers in brackets since 26.12.2026:** the website shows the five design decisions of the app instead of the former principles. Principle 1 is now “Manageable choices”, 3 “Multiple communication modes”, 4 “Personal communication”; the sources of each decision are in `DESIGN_EVIDENCE` (`src/lib/about.ts`).

| ID | What the source says | Population, method | Transfer | Limits | Visibility |
|---|---|---|---|---|---|
| petroi2014 | The number of symbols per screen and the number of levels affected accuracy and response time when identifying symbols. | 10 people with Broca aphasia, 10 without; finding symbols on a speech-generating device; experiment. | Supports keeping the number of tiles per view small and adjustable. The location level mattered as well: fewer tiles per page mean more pages, a possible cost of its own. Both effects also appeared in the control group, so they are not specific to aphasia. | No optimal number shown. The figures per condition were not read in full text (publisher page 403), so no text states a number from the study. Small sample, one aphasia type, other devices and symbol sets. | Listed in `STUDIEN`; cited for principle 1 |
| nakkawita2023 | Two AAC apps were compared in people with aphasia without AAC experience. Without training no significant learning was seen; the authors stress the role of training. | 9 people with aphasia; pilot study, Proloquo2Go against Speak for Yourself. | A warning against promising “usable without introduction”. | Pilot, small sample, other apps. Supports no design principle of Tap for Words. | Internal only |
| russo2017 | Studies of high-technology AAC after stroke are mostly positive but inconsistent; high-technology AAC is classed as a compensatory strategy. | Systematic review, adults with post-stroke aphasia. | Frame for all principles: AAC technology is a reasoned approach, the evidence is heterogeneous. | Says nothing about Tap for Words. | Listed in `STUDIEN`; cited by no principle |
| ashaAac | AAC can combine several forms (boards and books, pictures, photographs, writing, line drawings, drawing or writing on a tablet, speech-generating devices and apps). Vocabulary should reflect the person's personality, preferences and values. Communication partners belong to AAC. | Practice guide of a professional body, not a study. | Supports principles 3 (several ways) and 4 (individual adaptation) as practice guidance. | Read verbatim only in the first part of the page. “Personal photos” is not in that text, only “photographs”. No effectiveness claim. | Listed in `PRAXIS`; cited for principles 3 and 4 |
| sacchett1999 | A 12-week drawing therapy programme improved communicative drawing; other language and gesture scores did not change. Carers reported effects at home. | 7 people with severe, long-standing aphasia; therapy study on individual and group sessions, no control group reported in the abstract. | Supports offering drawing as one more way to communicate (principle 3), together with ASHA. | Trained drawing in therapy, not an untrained digital drawing area; abstract only; very small group. No effect of the Tap for Words drawing area has been studied. | Listed in `STUDIEN`; cited for principle 3 |
| light2019 | For adults with acquired conditions, research supports personalised photo scenes and text fields beside the scene. Tentatively: number, type and pairing of symbols in grids can affect performance. | Review of eye-tracking and performance studies. | Supports personalised photo scenes, not own sentences as such; for those see Wallace & Canter 1985 below. Tentatively grid density (1). | About scene images, not photos in tiles. Screen studies only. The grid findings are called tentative by the authors. | Cited for principle 4 only |
| gomez2023 | Design guidelines for mobile apps for older adults. | Systematic review; not aphasia specific. | General legibility and operability (1). | Not aphasia specific. Not rechecked. | Cited for principle 1 |
| rose2011 | Aphasia-friendly written information: content and design. Participants preferred the aphasia-friendly versions. | 40 adults with aphasia, interviews. | Legibility and layout of single views (1). | Printed health information, not AAC grids. | Cited for principle 1 |
| ireadmore2022 | Co-design of a digital aphasia therapy app. | Framework analysis of a co-design process. | Involving people with aphasia, adaptability (4). | Therapy app, not AAC. Not rechecked. | Cited for principle 4 |
| brown2019, hux2020, knollman2022 | Hearing and reading together can improve comprehension and efficiency (27 adults; in the follow-up of 2019 better than hearing alone, not significantly better than reading alone); a medium rate was preferred (25); personally chosen settings shortened reading time at equal accuracy (20). | Experiments with adults with aphasia. | Text and speech offered together and adjustable (3). | About reading and comprehension, not expression. Pictures not examined. | Cited for principle 3 |
| kagan2001, simmons2010, simmons2016 | Training conversation partners improves their conversation skills (controlled trial, 40 volunteers); two systematic reviews (31 and 25 studies) report positive results. | See left. | Justifies involving the conversation partner (5). | About training people, not an app. Acute aphasia insufficiently covered. | Cited for principle 5, unchanged |
| Big CACTUS | Study of computer-based word practice. | – | About word training, not AAC. | Not examined here. | Neither on the website nor in code |
| urbano2020 | Older adults were slower in icon search (22.3 against 11.3 s) and made more errors in page navigation (35 against 13 %) with flat design than with skeuomorphic design; 75 % of them preferred the skeuomorphic one. | 20 older (65–77) and 20 younger adults, laptop, laboratory; abstract and most of the full text read on 22.12.2026. | None for our visual style: it points the other way. Internal reminder that controls must look like controls (outline, fill, icon with word). | No aphasia, no touch screen. | Removed on 22.12.2026 (TW-19): it had been cited for the contemporary style it speaks against |
| altamimi2026 (R-SPEAK) | Participants liked the interface for its simplicity, font size, colours and spacing, and asked for adjustable text and colours. | 4 people with aphasia, 1 carer, 6 clinicians; interviews and focus group; read in part on 22.12.2026. | Weak support for a simple, clear screen and for a choice of appearance. | No styles were compared; supports neither “contemporary” nor any superiority. | Cited for the principle on visual design |
| liu2021 | Nine interface recommendations for older adults, two of them about motor coordination. Most of the 74 studies had methodological limits and did not test single design features. | Systematic review of mobile health apps for older adults; abstract, 23.12.2026. | Large targets and simple operation (one-hand principle). | Nothing on stroke, aphasia or one-handed use in the abstract. | Cited for the one-hand principle |
| wildenbos2018 | Cognition, motivation, physical ability and perception are the four groups of barriers to using mobile health apps. | Scoping review, older adults; abstract, 23.12.2026. | Same. | Same. Together these two are the only sources of the one-hand principle, which makes it the weakest supported one on the website. | Cited for the one-hand principle |
| others (tilton2023, allen2025, adikari2025, dietz2020) | – | – | – | Unchanged, not rechecked. | Unchanged |

## Evidence to design (25.12.2026)

Every row keeps four things apart: **A** what research has shown, **B** what we carry over from it, **C** what is technically tested, **D** whether Tap for Words works. D is “not studied” in every row.

| Finding (A) | Decision (B) | In the app | Expected benefit | Limit | Tested (C) |
|---|---|---|---|---|---|
| Personally relevant photos in context: more accurate matching, preferred (mckelvey2010) | Own photos on tiles | Own tiles with photo, word, sentence, recording | Content that matters to the person | 8 people, one task; Dietz 2026 found no consistent gain in speech | Yes |
| Number of symbols and levels affects speed and accuracy (petroi2014) | Few tiles, no folders | Six per page, adjustable | Less searching | No ideal number known; more pages cost taps too | Yes |
| Labels make symbols clearer (leung2011, people without aphasia); pictograms often not recognised (Azevedo 2023) | Never a picture without a word | Word on every tile | Fewer mix-ups | Our pictures were never tested | Yes |
| Text plus speech understood better than speech alone, **not significantly better than reading alone**, and faster (brown2019, Knollman-Porter 2019) | Show and read aloud | Large view | Two ways to understand | About comprehension, not expression | Yes |
| Training partners works (kagan2001, simmons2010, simmons2016) | Address the partner | Advice for relatives, aphasia card, repair phrases | Time, checking back | Reading advice is not training | Texts only |
| Partners predict wishes only in part (Beringer 2013: 65 %; Haley 2019: 69 %) | The person decides what goes on the board | Nothing ticked when passing on; preview before adding | Self-determination | Other tasks | Yes |
| Carers prepared content together with 4 people; 2 improved (Waller 1998) | Preparing on another device | Passing on single tiles | Setup without risk for the board | Very small; other device | Yes |
| Priorities include opinions, autonomy and dignity (Worrall 2011); talk is largely about family, stories and interests (Holland 2010) | Phrases beyond needs | See “Coverage of the phrases” | Starting and steering a conversation | No study tests prepared phrases of this kind | Yes |
| Navigation, shame and lacking training hinder use (Azevedo 2023); TouchSpeak was used by 6 % after three years, for most as a temporary support (2007) | Less to learn | No new mode, no new main menu item | Longer use | Long-term use of the app is unknown | – |

### Studies added

Read as abstracts unless marked. IDs in brackets are in the tables above and are not repeated.

| Study | Type, people | Result | Limits | Used for |
|---|---|---|---|---|
| Azevedo N. et al. (2023). Understanding the experience of users of communication aids and applications through focus group discussions. [doi](https://doi.org/10.3389/fcomm.2023.1219331). **Full text** | Two focus groups, 5 people with aphasia (one with PPA), 5 spouses | Words get lost behind the first screen, unclear pictograms, wish for own pictures and short messages, shame outside the home, no training for partners | Opinions, small | Word on every tile, fixed places |
| Knollman-Porter K. et al. (2019). [doi](https://doi.org/10.1044/2019_ajslp-19-0013) | Experiment, 28 adults with aphasia | See above | Comprehension of written text | Show and read aloud |
| Pillay S. B. et al. (2026). Is a picture worth a thousand words? Preliminary image preferences of persons living with aphasia to support their communication. [doi](https://doi.org/10.1159/000552766) | Exploratory, 12 people | 11 preferred coloured photos, 10 scenes | Stated preference, not use | Confirms own photos; no reason to replace the drawings |
| Dietz A. et al. (2014). [doi](https://doi.org/10.3109/07434618.2014.966207) | Case study, 5 people with chronic aphasia | Photo with text felt helpful | No comparison | Photo and word together |
| Allen M., McGrenere J., Purves B. (2007). PhotoTalk. [doi](https://doi.org/10.1145/1296843.1296876). **Full text**; continued 2008 [doi](https://doi.org/10.1145/1361203.1361208) | Usability with 5 people, field use by 2, later 3 | Used on 20 of 28 and 21 of 30 days; the third person on 9 of 48 | Two to three people | Photos can start a conversation |
| Palmer R. et al. (2017). [doi](https://doi.org/10.1371/journal.pone.0174065) | 9,999 words chosen by 100 people with aphasia | The 100 most frequent cover 27 %; food and drink 31 % | Words for therapy | Personal words cannot be supplied by us |
| Holland A. L. et al. (2010). [doi](https://doi.org/10.1044/1058-0360%282010/09-0095%29) | 100 scripts of 33 people | 68 % of the monologues were personal stories; dialogues mostly family, information, interests | Therapy setting | Initiative |
| Worrall L. et al. (2011). [doi](https://doi.org/10.1080/02687038.2010.508530) | Interviews, 50 people | Goals include opinions, autonomy, dignity | Not AAC | Opinion, stopping |
| Haley K. L. et al. (2019). [doi](https://doi.org/10.1080/02687038.2018.1506087). **Results read in full**, PMC13568426 | 26 people with aphasia, 20 relatives | Joking matters to over 80 %; agreement 69 % | Questionnaire with cards | The person chooses |
| Beringer A. et al. (2013). [doi](https://doi.org/10.1080/02687038.2012.744809) | 10 couples | Partners predicted 65 % | Small | The person chooses |
| Sherratt S., Simmons-Mackie N. (2016). [doi](https://doi.org/10.1080/02687038.2015.1092495) | Observation in groups | Humour arises in the moment | No prepared jokes | No joke tile |
| Waller A. et al. (1998). [doi](https://doi.org/10.1080/136828298247929) | 4 people, carers enter stories | Conversation changed in 2 | Old device | Preparing together |
| Nicholas M. et al. (2005). [doi](https://doi.org/10.1080/02687030544000245); (2011) [doi](https://doi.org/10.1080/09602011.2011.559051), **results read in full**, PMC3091954 | 5 and 10 people, C-Speak | 4 of 10 conveyed more on selected tasks. Telephone task: 7 of 10 effect sizes at least 1.5 after six months or more of training | Prepared calls, change from own baseline | Telephone stays a future option |

**Not supported by anything found:** that more phrases are better; that photos are better in general; that a familiar voice helps; that Tap for Words improves speech or participation. No study was found on prepared phrases for opinion or humour, on relatives preparing content against other ways, or on long-term use of simple phone apps.

## Coverage of the phrases (25.12.2026)

111 phrases, 18 of them on the first board. Examples, not a full list.

| Function | Covered by | Gap before | Decision |
|---|---|---|---|
| A Basic needs | thirsty, hungry, bathroom, pain, tired, cold, rest, help | – | – |
| B Self-determination | decide for myself, don’t want to eat / drink / talk about it, not be disturbed | Interrupting an action | Added “Please stop.” |
| C Conversation repair | not what I mean, nearly right, again, more slowly, more time, write it down, show me, yes or no questions | Changing the subject | Added “I want to talk about something else.” |
| D Information | about a person / place / time / problem, question, where is … | – | Drawing, writing and own tiles carry the rest |
| E Closeness | good to see you, thank you, do something together, lonely | – | Names, jokes and memories are personal: own tiles |
| F Opinion | like, don’t like, unsure, feelings | Disagreeing | Added “I see it differently.” |
| G Initiative | tell you something, join in, talk about family / hobby / vacation | Asking the other person | Added “What’s new?” |

All four are off at first, so no board changes. **Left out:** “How are you?” (“What’s new?” already asks the other person), a joke, “I want to try it myself” (close to “decide for myself”), “Show me your photos” (“Please show me.” covers it). The rest of the library stays unchanged.

## Second pass: gaps and counter-evidence (23.12.2026)

Search in Europe PMC, one session, mostly title searches. Read as abstracts unless marked “parts of the full text”. “No study found” means not found this way. Six of the records were opened a second time and matched. None of this is on the website, and none of it supports a claim about the app itself.

| Finding | Source, design, people | Limits of transfer | In the app today | Open hypothesis |
|---|---|---|---|---|
| Constant symbol positions: no difference in session 1, faster finding by session 5. | [Thistle 2018](https://doi.org/10.1044/2018_ajslp-17-0129), experiment, 2 × 12 preschoolers without disabilities. | Children, no aphasia; the authors ask for replication. | Order is stable, new tiles go to the end. Changing the tile size re-divides the pages; removing a tile moves those after it. | Settling on a tile size early avoids relearning. |
| A repeating sequence of positions can be learned in aphasia; implicit exposure did not improve sentence comprehension. | [Goschke 2001](https://doi.org/10.1162/08989290151137412); [Schuchard 2017](https://doi.org/10.1080/02687038.2016.1147526), 9 people with aphasia, 21 controls; reaction time experiments. | Button sequences in a laboratory, small groups. | No training claim. | After a week the most used tile is found with less searching. |
| 4 of 10 conveyed more with a picture-based program after at least six months of training; only executive function correlated with the response. | [Nicholas 2011](https://doi.org/10.1080/09602011.2011.559051), 10 people with severe non-fluent aphasia. | A more complex program that builds messages; correlation. | One tap speaks a whole sentence. | Switching between Board, Write and Draw is harder than using one of them. |
| Themes in photo scenes were recognised faster than in grids; accuracy was near 100 % for both. In a second study scenes were preferred. | [Thiessen 2022](https://doi.org/10.1044/2022_ajslp-21-00248), 21 adults with aphasia; [Thiessen 2025](https://doi.org/10.1080/07434618.2025.2567054), 19. | Understanding a picture, not choosing a message. | Grid only; own photos in tiles. | For telling about an event a photo helps more than pictograms, for “thirst” it does not. |
| Performance was better with personally relevant material. | [Wallace & Canter 1985](https://doi.org/10.1044/jshd.5004.385), 24 people with severe aphasia. | Language tasks, not AAC. | Own sentences, photos, recordings. | People with own tiles return more often (would not show a cause). |
| Personal photos and text did not consistently lead to better spoken language. | [Dietz 2026](https://doi.org/10.1080/07434618.2026.2633132), retrospective series, 4 people. | Very small, uncontrolled. | Photos are offered as an addition, never as an improvement. | Offer photo and pictogram as equal choices. |
| A familiar voice was easier to follow against a second talker. People with brain damage can fail to recognise their own voice. | [Domingo 2020](https://doi.org/10.1037/xap0000247), spouses and friends; [Candini 2018](https://doi.org/10.1016/j.nicl.2018.03.021), brain-damaged patients. | Listeners without aphasia; no AAC. | Recordings are optional, the device voice stays the fallback. | Ask “Is this you?” in the trial, for own recordings too. |
| After left-hemisphere stroke the less affected arm has deficits too, and they go with independence. | [Jayasinghe 2020](https://doi.org/10.3389/fnhum.2020.599220), 20 people, 10 per hemisphere. | Arm tasks, not touchscreens; correlation. | Targets of at least 48 px, no required swipe, stray second taps filtered. | Left hand, phone on a table: make it a fixed test condition. |
| Small buttons (3 against 9 mm) slowed and tired older thumbs. | [Xiong 2016](https://doi.org/10.1186/s40064-016-2877-y), 20 older adults, parts of the full text. | Two sizes only, no threshold. | Tiles are far larger. | Repeated paging tires more than opening a tile. |
| Older adults did best with buttons at the **top**; text size mattered far more. | [Yeh 2020](https://doi.org/10.1016/j.heliyon.2020.e04147), 32 older and 32 younger adults, parts of the full text. | Tablet fixed on a table; the paper is inconsistent about the worst position. | Toolbar at the bottom, a platform convention. | On a tablet on a table the toolbar is noticed later. |
| People with essential tremor did not differ significantly from controls; smartphone experience mattered. | [López-Blanco 2021](https://doi.org/10.1016/j.nrleng.2018.05.009), 31 patients, 40 controls. | Pilot; no stroke. | Stray-tap filter. | In arranging mode slow taps (over 200 ms) start a drag by accident. |
| In a hospital an aphasia app alone was not enough; workload and emotions limited its use. | [Lamborn 2026](https://doi.org/10.1080/09638288.2026.2742538), 10 professionals, 3 people with aphasia. | One app, one setting. | Aphasia card, printed board. | On a ward paper is used more than the phone. |
| Multimodality therapy did not differ significantly from usual care in aphasia severity. | [Rose 2022, COMPARE](https://doi.org/10.1136/jnnp-2021-328422), 201 analysed. | A therapy, not an app. | – | Never cite therapy trials for “several ways to communicate”. |

## Pictures, symbols and photos (24.12.2026)

Checked for the board of 1.8.1. The website shows five of these studies in “Studies on pictures and symbols” (`src/lib/study-texts.ts`).

| ID | Read | What was found | Population, task | Limits | Category, use |
|---|---|---|---|---|---|
| reymond2022 | Full text | No significant effect of picture type on naming accuracy (z = -0.01, p = .991) or latency (t = 0.63, p = .529). People with aphasia, nouns: 53.7 % photo, 56.0 % drawing; verbs: 48.6 and 49.2 %. | 33 people with aphasia, 33 controls of similar age; naming 128 pictures (64 nouns, 64 verbs) in German. | Naming, not choosing a message. Mixed aphasia group; line drawings in the screening may have helped. No difference found is not proof of equality. | Direct. Drawings are a usable kind of picture. |
| mckelvey2010 | Abstract | More accurate word-picture matching with personally relevant photos in context, and a preference for them. | 8 adults with severe aphasia. | Very small, one task. | Direct. Own photos are more than decoration. |
| griffith2014 | Abstract | Personal photos were used more often than line drawings, both were rated equally helpful; text was used by all four. | 4 adults with aphasia, case series; retelling stories with a device. | Single cases; the authors ask for individual assessment. | Direct. Picture plus word, photo as an option. |
| thiessen2022 | Abstract | Photo scenes were identified faster and with fewer fixations; accuracy near 100 % for both (ceiling effect). | 21 adults with aphasia, eye tracking, choosing a theme out of four. | Understanding a theme, not expressing one. | Direct. Speaks rather against a grid; named as such on the website. |
| koul1998 | Abstract | People with aphasia did not differ significantly from controls in learning 40 Blissymbols; symbols whose meaning is easy to see were recognised better. | Aphasia, right-hemisphere damage, controls; numbers not in the abstract. | Learning abstract symbols. | Direct. Listed as a source only. |
| leung2011 | Full text | Interpretation by the older group: icon only 38 %, icon with label 71 %, label only 73 %; close meaning 80 %, far meaning 41 %. By combination: abstract close 84, concrete close 75, concrete far 43, abstract far 39 %. Labels helped both age groups; the older group did not gain more from them. | 18 adults aged 65 and over (mean 71.5), 18 aged 20 to 37; no aphasia; icons of existing mobile devices. | Shown enlarged on paper; ceiling effects in the younger group. Overall, abstract icons were interpreted slightly better than concrete ones (69 against 66 %). | Indirect. Words beside control icons. |
| mcdougall2000 | Abstract | Concreteness mattered mainly for grasping the meaning at first, complexity longer and for searching. | Series of experiments; people not described in the abstract. | Not aphasia. | Indirect. Listed as a source only. |

**What none of them shows:** that coloured pictures are better than plain icons or the other way round, that this layout lowers the effort, that fixed positions are better in this app, or that Tap for Words works better than another aid.

**Kinds of support, kept apart:** direct evidence from people with aphasia · indirect evidence from other groups · professional recommendations (ASHA, W3C COGA, Apple HIG) · requirements (WCAG 2.2 AA) · our own assumptions (design document, section 27) · tests of the product with people: none so far.

### Design decisions without a study behind them

No study with adults with aphasia was found for: six tiles as the default, linear pages, a grid instead of scenes, fixed answers and tools at the bottom, their colours, paging below the tiles, 48 and 56 px targets, the stray-tap filter (1000 ms, 40 px), the 200 ms hold in arranging mode and the default speech rate. That does not make them wrong; they rest on platform guidance or our own judgement and belong in the user trial.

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

### Current solution: one introduction over the board (02.01.2027)

A small card over the visible board, so that it is recognised as an introduction and not taken for the app. One view, one action, shown once; build and rules in `ios-hig-audit-and-design-system.md`, section 49. It replaces the spotlight described below, which was switched off on 2026-12-25 and is now removed.

Why not the spotlight again: it explained only the tap on a picture, not where topics, writing, drawing, the card and the settings are; its panel covered controls; dimmed tiles could be read as disabled; it moved.

What the decision rests on:
- Apple HIG, Onboarding: brief, optional, and learning by doing. Hence no steps, no questions, no permissions, and the first real tile is the exercise.
- W3C COGA, “Help users understand what things are and how to use them” and “Clear step-by-step instructions”: short sentences, familiar symbols with words, the same names as on the screen.
- Words beside symbols and the option to listen: indirect evidence for written plus auditory presentation in aphasia, as mapped below.

This is evidence-informed, not clinically validated. No study known to us tested an introduction of this kind in an AAC app with people with aphasia. Known counter-argument: introductions are often skipped and little is remembered (NN/g, below). That is why it is one view, costs one tap and can be opened again in the help. Beside the website on a computer it is only offered as a link: the page already says what the app is, and “Try it” has to lead to trying.

**Open: trial with people with aphasia.** Observe, without explaining beforehand:
- Does the person understand the purpose of the app after opening it for the first time?
- Do they find a way to communicate without explanation?
- Can they activate a tile by themselves?
- Do they find Topics, Write and Draw, and the aphasia card?
- Does the introduction help, or is it one more hurdle?
- Do they need support to read or to close it?

No names, health data or communication content; no tracking was added.

### Earlier solution: spotlight (21.12.2026, removed)

The text below describes the design as it was.

Last design (third revision, 21.12.2026 late evening, after the inline note above the tiles still read as an ordinary part of the app): a coach mark with a spotlight. A white panel with a shadow floats just above the tiles, with a tapping hand on a blue circle, “**Tap a picture.**” and “The app speaks for you.” on every screen size, a close button (48 × 48 px target) and a pointer down to the tiles. All six tiles of the page sit in a lit area with a blue outline; the rest of the board, header included, is dimmed slightly (24 % black in light mode, 35 % in dark mode; dimmed grey text stays above 4.5:1). For about three seconds the outline pulses twice while the hand taps twice; the first touch or key press stops it, and with reduced motion everything is static. Nothing takes layout space: tiles, paging, card and “Write”/“Draw” are pixel-identical to a returning visitor's board before and after (automated test, nine languages, eight sizes). The panel covers only the page buttons; in landscape it lies over the aphasia card instead, so “Yes” and “No” stay readable. Dimming and outline ignore pointers, so every control stays usable; the first large view, a tap anywhere on the panel (since 22.12.2026, before only the close button) or Escape end the guidance for good, and focus then goes to the first tile. All tiles are lit, not only the first row: dimming tiles that still work would suggest they are disabled.

Design hypothesis, not a validated effect. Evidence as mapped below (signaling and spatial contiguity in learners, COGA 4.3.4, Apple HIG Onboarding, NN/g Harley 2014 on hints that must look unlike controls, Abrams & Christ 2003 on brief motion onset, WCAG 2.2.2 under 5 s); none of it tested a coach mark with people with aphasia. Open risks for the test below: dimming read as “disabled”, the panel hiding the page buttons, the close button tapped instead of a tile.

Previous version (inline note, replaced the same evening): on the first visit to the board, a note sits directly above the tiles: a hand-tap icon, “**Tap a picture.**” in bold and below it “The app speaks for you.” It has a pale blue background and a blue bar on its leading edge and no border, shadow or chevron, so it reads as a note and not as one of the app's controls. All controls are boxes with a border all round, and light blue with a blue border means “selected”. For about three seconds a soft halo appears twice around one real tile, “Thirst”: 0.8 s delay, 1.5 s per cycle, the shadow's colour fades in and out, and the tile does not move or change size. The first touch or key press anywhere stops the halo. With `prefers-reduced-motion` the halo stands still instead. The first large view (any tile, “Yes”, “No”, “Don't know”, the aphasia card, “Show and read aloud”) ends note and halo for good. They disappear behind the open large view, so nothing moves under the finger. The highlighted tile works like every other: one tap shows and speaks its own sentence.

Screen sizes:
- Up to 760 px height and in the phone frame on the computer, only “Tap a picture.” is shown, and the subtitle makes room. Up to 760 px, “1 of 3” also gives way; greyed “Previous” and active “Next” still tell that there are more pages.
- At 600 px height and below, the note gets tighter padding.
- In landscape it sits in the header row beside the name.

Not shown to anyone who has saved anything or saw the first-start hint removed on 16.12.2026 (storage key `navigator-sprechhilfe-erstinfo`). No audio before a tap, no button, no extra tracking.

Why the first version (one line under the subtitle, 21.12.2026 morning) was replaced: it looked like the subtitle and was overlooked. The aphasia card below it was far more prominent, and the line sat away from the tiles it referred to. Keeping distractions low had been confused with making the essential instruction hard to notice.

Why not the hint removed on 16.12.2026: it pushed the tiles down by a card's height and needed a separate “Got it”. It also highlighted “Thirst” permanently. The note now costs some tile height but needs no action, and the halo is brief.

Wording: “Tap a picture. The app speaks for you.” names the action and its purpose in two short sentences. It was checked against the tiles a first-time visitor can see: only the bundled tiles, all with a sentence. Photo-only tiles exist only after saving something, and then the note is never shown. Every visible tile, “Yes”, “No” and “Don't know” speak after one tap, as long as a voice is available. Without a voice the large view says so. The longer sentence before (“shows the sentence large and reads it aloud”) was more precise but twice as long.

Placement compared (screenshots 390×844, 320×568, 844×390, 820×1180 and the 1280×800 and 1440×900 computer frame, light and dark):

| | Discoverable | Proximity to tiles | Competes with | Tile height on first visit (390×844, returning visitor 146 px) | Layout |
|---|---|---|---|---|---|
| A. Line under the subtitle (first version) | Low: looks like the subtitle | Far: card, answers and paging in between | Card is more prominent | 128 px | Stable |
| B. Note directly above the tiles (chosen) | High | Directly above, 8 px gap | Card stays above, but the note is next to the target | 120 px (82 %) | Stable; nothing moves when it goes, the large view covers the board |
| C. Same note in the header, under the subtitle | High | Far | Sits next to the card, similar light blue, can be read as a second card | 106 px (73 %) | Stable |

Demonstration compared (both on top of B):

| | Shows where | Risk of misleading | Distraction | Reduced motion |
|---|---|---|---|---|
| B0. Note only | Text and icon only | None | None | Same |
| B1. Note plus halo around “Thirst”, twice, then gone (chosen) | Yes, on a real tile | Halo might be read as “the right choice” or as focus; the note says “a picture” | About 3 s, then still | Static halo until the first large view |
| B2. B1 plus an animated hand over the tile | Yes | Hand covers part of the tile and its neighbour; points at one answer even more | More moving parts | Needs a static hand |

B1 is the simplest variant that shows where the action is. It does not cover anything and leaves the board alone after three seconds.

### Evidence-to-design mapping

Categories:
- A: normative (WCAG 2.2)
- B: established guidance
- C: empirical evidence in aphasia
- D: findings from related groups or contexts
- E: our own hypothesis

Sources marked “abstract” were checked only in the abstract or a summary.

| Decision | Source and finding | Cat. | Limits | How to evaluate |
|---|---|---|---|---|
| The real first tap is the introduction; no tour, no simulated tile, no extra step | Apple HIG Onboarding: “teach through interactivity”, people learn more by doing the task. NN/g Kendrick 2020 (n=70, four iPhone apps): no significant difference in success or time with a tutorial; tutorial readers rated tasks harder | B, D | General users | Does a first-time user open a sentence without help? |
| Make the essential instruction visually prominent, not quiet | COGA 4.3.4: make the most important action easy to find and visually prominent. Mayer, signaling: 26 of 28 tests, median d = 0.70; visual cues 11 of 12, d = 0.71; strongest when cues are used sparingly (students, learning outcomes). Richter, Scheiter & Eitel 2016 meta-analysis: r = .17, mostly for low prior knowledge (abstract) | B, D | Learning from multimedia, not interface discovery | Is the note noticed before the first tap? |
| Place it directly above the tiles it refers to | Apple HIG Onboarding: show tips near the area they explain. COGA 4.5.7: instructions before or next to what they describe. Mayer, spatial contiguity: 9 of 9 tests, median d = 0.82 (students). Gestalt proximity and common region (Wagemans et al. 2012 review) | B, D | Transfer to a UI hint is our assumption | Does the gaze go from the note to the tiles? |
| Look like a note, not a control | NN/g Harley 2014: hints styled like interface elements were tapped; keep hints clearly distinct from interactive elements. In this app every control has a full border; light blue with a border means “selected” | B | Expert critique, not a controlled study | Does anyone try to tap the note? |
| Short wording, bold action, icon next to text, large print and space | COGA 4.4.1, 4.4.5, 4.4.9, 4.2.7. Brennan, Worrall & McKenna 2005 (n=9, aphasia): simpler words and syntax, larger print and more white space improved reading comprehension; added clip-art did not. SCA (Aphasia Institute): short sentences, competence-based adult tone | B, C | Brennan: small sample, paper texts (abstract) | Reading difficulty, patronising? |
| A brief halo on a real tile shows where to tap | Abrams & Christ 2003 (young adults): the onset of motion captures attention, ongoing motion does not, so a short cue that stops fits. Höffler & Leutner 2007 meta-analysis: animation beats static pictures most for procedural-motor knowledge, d = 1.06 (abstract). Light et al. 2019: emerging evidence that motion draws attention in visual scene displays, only in children and adolescents with developmental disabilities | D, E | No study in adults with aphasia. Tversky et al. 2002: advantages of animation are often illusory | Is the halo noticed, helpful or distracting? Is “Thirst” taken as the only right choice? |
| Two cycles, about 3 s, fade only, stops on first touch, no flashing, no movement | WCAG 2.2.2: auto-starting motion is fine if it lasts under 5 s. WCAG 2.3.1: at most three flashes a second; one fade in and out is one flash. WCAG 2.3.3 (AAA): colour or opacity changes are not motion animation. Apple HIG Motion: purposeful, brief, never the only carrier of information. COGA 4.6.1, 4.9.1: moving content distracts, let users control it | A, B | The parameters are our design hypothesis, not validated thresholds | Distraction or discomfort in tests |
| Reduced motion: a static halo instead | Apple HIG Accessibility: under Reduce Motion, cut automatic animation. WCAG technique C39 (`prefers-reduced-motion`) | A, B | – | Is the static halo confused with focus or selection? |
| Not only motion, not only colour, not only text | Apple HIG Motion: never rely on motion alone. The note carries icon plus text, the halo is extra | B | – | Can people who cannot read follow the halo? |
| Attention is limited and varies in aphasia, so keep competing signals few | Murray 2012: attention deficits in most, not all, people with aphasia, linked to communication measures. Itti & Koch 2001: salience depends on context | C, D | Says nothing about interface cues | – |
| No dismiss button, no timer; ended by the user's own first tap | Apple HIG Accessibility: avoid views that dismiss on a timer. Kendrick 2020 and Laubheimer 2023: contextual help over push tutorials | B | – | Does it disappear before it was read? |
| Nothing moves under the finger; tiles keep at least 80 % of their height; no tile that a returning user sees is pushed out of view | COGA 4.5.1, WCAG 3.2.1, 3.2.2; Gomez-Hernandez et al. 2023 (older adults): keep controls large | A, B, D | – | Automated test: nine languages, eight screen sizes |
| Do not promise that the app needs no introduction | Nakkawita et al. 2023, Wallace & Hux 2014 (structured instruction needed), Sitren & Vallila-Rohter 2019 (iPad skills of 16 adults with aphasia vary and depend on executive function) | C | Small samples, other apps | – |
| That note and halo help people with aphasia communicate on their own | No study found on onboarding, instructional hints or animated cues in AAC or apps for adults with aphasia (PubMed, 21.12.2026) | E | Hypothesis | Test below |

On the evidence as a whole:
- Prominent placement next to the target is supported by guidance and by robust general findings in students. It is not supported by aphasia-specific studies.
- The motion cue is permitted by WCAG and shaped by the attention research: brief, onset rather than ongoing. Its benefit for adults with aphasia is untested.
- None of the colours, sizes or timings is clinically validated.

(Until 26.12.2026.) Public text: eighth design principle “Accessible from the first interaction” (`id: 'uh-first-use'`) in `src/lib/about.ts`, all nine languages. It quotes the note, mentions the brief halo and its reduced-motion form, and says that this has not been tested with people with aphasia. It cites `appleOnboarding`, `coga`, `sca` and `rose2011`. The studies on signaling, motion and attention stay internal.

Computer page: the link beside the phone said “Try it now. Tap a picture.” right next to the note with the same instruction. It now says only “Try it now.” The paragraph above still explains what the app does. Explanation stays in the column, the instruction stays in the app, and the app is understandable on its own when opened on a phone.

### Sources added here

- W3C. Making Content Usable for People with Cognitive and Learning Disabilities. Working Group Note, 29 April 2021. https://www.w3.org/TR/coga-usable/ (informative, not part of WCAG conformance).
- W3C. WCAG 2.2. Recommendation, 12 December 2024. https://www.w3.org/TR/WCAG22/ ; Understanding 2.2.2 https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html ; 2.3.1 https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html ; 2.3.3 https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html
- Apple. Human Interface Guidelines: Onboarding; Motion; Accessibility (Cognitive). https://developer.apple.com/design/human-interface-guidelines/onboarding ; https://developer.apple.com/design/human-interface-guidelines/motion . Assistive Access: https://developer.apple.com/documentation/accessibility/assistive-access (fewer elements, large labelled controls; nothing on onboarding).
- Aphasia Institute. Supported Conversation for Adults with Aphasia. https://www.aphasia.ca/communication-tools-communicative-access-sca ; Kagan A et al. JSLHR 2001;44:624. PMID 11407567.
- Rose TA, Worrall LE, Hickson LM, Hoffmann TC. Int J Speech Lang Pathol 2011;13(4):335-347. PMID 21682542 (abstract).
- Brennan A, Worrall L, McKenna K. Aphasiology 2005;19:693. doi:10.1080/02687030444000958 (abstract).
- Murray LL. AJSLP 2012;21:S51. PMID 22230179.
- Sitren A, Vallila-Rohter S. AJSLP 2019;28:1523. PMID 31518501.
- Wallace SE, Hux K. Disabil Rehabil Assist Technol 2014;9(2):173-182. PMID 23692409.
- Light J et al. AAC 2019;35:42. PMC6436972.
- Mayer RE. Research-based principles for designing multimedia instruction (summary of Multimedia Learning, 3rd ed., 2021). https://www.unh.edu/teaching-learning-resource-hub/sites/default/files/media/2023-06/itow-research-based-principles-for-designing-multimedia-instruction-mayer.pdf
- Richter J, Scheiter K, Eitel A. Educ Res Rev 2016;17:19-36 (abstract). Schneider S et al. Educ Res Rev 2018;23:1-24 (not opened; its figures are not cited here).
- Abrams RA, Christ SE. Psychol Sci 2003;14:427. PMID 12930472. Itti L, Koch C. Nat Rev Neurosci 2001;2:194. PMID 11256080. Kramer AF et al. Psychol Aging 1999;14:135 and Lien MC et al. Psychol Aging 2011;26:188 (older adults are not more prone to capture by sudden onsets).
- Tversky B, Morrison JB, Bétrancourt M. IJHCS 2002;57:247. Höffler TN, Leutner D. Learn Instr 2007;17:722 (abstract).
- Wagemans J et al. Psychol Bull 2012;138:1172. PMID 22845751.
- Kendrick A 2020, Mobile Tutorials, https://www.nngroup.com/articles/mobile-tutorials/ ; Laubheimer P 2023, https://www.nngroup.com/articles/onboarding-tutorials/ ; Harley A 2014, Instructional Overlays and Coach Marks, https://www.nngroup.com/articles/mobile-instructional-overlay/ ; Nielsen J 2006, Progressive Disclosure, https://www.nngroup.com/articles/progressive-disclosure/

### Still to test with people with aphasia (earlier solution)

Replaced by the trial questions under “Current solution”. Plan of that time: compare static (B0) and with halo (B1), each person seeing one, without explanation beforehand.

Task: “Please tell me with the phone that you would like a drink.” Record only:
- done alone, with a hint, with help, or not done;
- whether the note was noticed;
- whether the intended action was understood;
- whether the note was taken for a button;
- whether “Thirst” was taken as the only right choice;
- whether the halo felt helpful or distracting;
- hesitation and controls misunderstood;
- other elements that drew attention first, such as the aphasia card or “Yes/No”.

No names, health data or communication content. The interface is evaluated, not the person.

Open questions:
- Is “picture” understood for a tile?
- Does the note matter for people who cannot read?
- Do relatives and therapists who open the link from social media understand the purpose?

Usage statistics (see `docs/product-analytics.md`) can show the share of visits with at least one `gross` and the `quelle` of that event. They cannot separate first visits from returning ones. They cannot show time to the first tap, what was tapped before it, or later interactions, since each event counts once per load. A before and after comparison is not causal: the referrer mix changes at the same time, through sharing on Facebook. Tile activation is not proof of comprehension or independent use.

## Personal topics (29.12.2026)

Topics can be chosen, changed and created (see [topics.md](topics.md)). What supports this, and what does not:

| Decision | Source | What it does not show |
| --- | --- | --- |
| Choose topics and create own ones | ASHA Practice Portal on AAC and RCSLT guidance on AAC: vocabulary is selected for the individual | Recommendations of professional bodies, not a test of this app |
| Personal words are own tiles, not part of the library | Palmer 2017: the 100 most frequent words cover only 27 % of what 100 people chose | Words for word-finding therapy. It does not validate any set or board for AAC |
| Own photos in topics | McKelvey 2010: personally relevant photos in context were preferred and matched more accurately | 8 people, one task |
| Topics about conversation, leisure and feelings next to care | Worrall 2011: goals include opinions, autonomy and dignity | Interviews about goals, not about AAC |
| Number of tiles per page stays a choice; tiles never move by themselves | Light 2019 on the design of AAC displays | Mostly other groups than people with aphasia; no best number |

ASHA, RCSLT and Light 2019 were named in the work order and not read again for this entry; the other rows rest on the reviews above.

**Design decisions without a study behind them:** the four new topics and their tiles, the four sets, their names, and hiding the new topics at first. **Hypotheses to test:** fewer, chosen topics make a phrase easier to find; relatives and therapists can set this up together with the person; nothing needed is missed because it was hidden. The sets are editorial suggestions, not clinically validated and not tied to a severity.

Sources: [ASHA](https://www.asha.org/practice-portal/professional-issues/augmentative-and-alternative-communication/), [RCSLT](https://www.rcslt.org/members/clinical-guidance/augmentative-and-alternative-communication/augmentative-and-alternative-communication-guidance/), [Light 2019](https://pmc.ncbi.nlm.nih.gov/articles/PMC6436972/), [Palmer 2017](https://doi.org/10.1371/journal.pone.0174065), [McKelvey 2010](https://doi.org/10.1044/1058-0360(2009/08-0021)), [Worrall 2011](https://doi.org/10.1080/02687038.2010.508530).

## Review for the professional pages (26.12.2026)

The three pages for professionals name no study. Each design decision was checked against what the original can carry. Read as abstracts, except where noted.

| Section in the app | Finding or recommendation | What it does not show |
| --- | --- | --- |
| Manageable choices | Petroi 2014: number of symbols and level significantly affect accuracy and speed (10 people with aphasia, 10 without) | No best number of tiles. Thiessen 2022 found scenes faster than grids with almost equal accuracy (21), which speaks rather against the grid |
| Personal communication | McKelvey 2010: personally relevant photos in context were preferred and matched more accurately (8). Azevedo 2023: users and families name barriers and the need for adaptation. Worrall 2011: goals of people with aphasia go beyond basic needs | Small groups, qualitative data; no test of own tiles |
| Multiple communication modes | Knollman-Porter 2022: speech output with chosen settings, same comprehension in less time (20). Brown 2019, ASHA on AAC | Reading, not speaking for oneself |
| Accessible interaction | W3C Cognitive Accessibility, WCAG 2.2, Apple Human Interface Guidelines | Standards, no findings on aphasia |
| Communication together | Kagan 2001: trained partners communicate better, and people with aphasia benefit (20 pairs per group) | Training of partners, not a card |

- **Findings and recommendations** are the second column. **Design decisions** are everything the app does with them. **Not validated:** that Tap for Words itself is understood, used independently or helps. The app says so under “Evaluation and limitations”.
- Worrall 2011 could only be confirmed by its bibliographic data this time; the abstract was read in an earlier review.
- Azevedo 2023 and Worrall 2011 were missing from the public bibliography and are now listed, together with McKelvey 2010 at the principle on personal content.
- “Research-based design” on the website said more than the sources carry. All languages now say informed by research, as English did.
