# Checking the languages

## Status (25.12.2026)

| Level | Languages |
|---|---|
| Technically checked: complete, own script, questions stay questions, no sentence twice, length fits (`language-review.test.ts` and the layout tests) | all 13 |
| Checked with an AI | all 13 |
| Checked by a native speaker | German (Marc). No record exists for any other language |
| Checked by an aphasia professional | none |
| Tried with people with aphasia | none on record |

Change a row only when it has happened, with date, app version and the role of the reviewer, without names.

## How a review works

1. `npm run build && npm run partners` writes one table per language to `dist-partners/language-review/`. Nothing is sent.
2. Marc passes on the table of one language. It opens in Excel, Numbers or Google Sheets.
3. The reviewer reads the column “Text to check” and fills in “Your suggestion” only where they would say it differently. Part 1 (phrases) is the important one and takes well under an hour; parts 2 to 4 are optional.
4. The column “ID” finds the text in the code again. `phrase.durst.spoken` is the spoken sentence of the phrase `durst` in `src/lib/texts/<language>.ts`.
5. After changing a spoken sentence: `npm run voices:audio` and the rule for former wordings in [speech-audio.md](speech-audio.md).

## What to look at

- Would an adult say it like this, to a nurse, a doctor or family? Short, everyday, polite, not childish?
- Pain, toilet and personal care, medication and prescriptions; the word for aphasia and its explanation.
- Form of address (Turkish `siz`/`sen`, Ukrainian `Ви`/`ти`, Russian `вы`/`ты`, Chinese `您`/`你`). The first person should fit women and men alike.
- Sentences an AI check found stiff (25.12.2026) and only a native speaker should change: Spanish “Me siento en soledad”, “Me siento con inseguridad”; Portuguese “Estou me sentindo em solidão”, “… com insegurança”, “Preciso descansar.” for peace and quiet; French “Je ne veux pas rester sans personne.”; Italian “Mi sento in solitudine.” They avoid forms that fit only men or only women.
- The therapy phrase asks for a new prescription in German, French, Spanish, Dutch, Polish and Portuguese, and to continue therapy in the other languages. Which one is useful in your country?
- Aphasia card (26.12.2026): the texts in `src/lib/card-texts.ts` are new in all languages. The open questions per language, such as Italian “tessera” or “scheda” and Dutch “afasiekaartje”, are in [aphasia-card-product-strategy.md](aphasia-card-product-strategy.md).
- Does the picture fit the word in this culture?
- Listen to the recordings: stress, and questions that sound like questions.

[language-review-tr-uk.md](language-review-tr-uk.md) and [language-review-ru-zh.md](language-review-ru-zh.md) are the tables of 24.12.2026. The generated ones replace them.
