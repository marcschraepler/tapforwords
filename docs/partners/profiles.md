# Partner profiles

Web app only (Marc's decision of 01.01.2027, package P1). An association or institution passes on Tap for Words with a link of its own; the app then says who passed it on. The app itself stays the same: no other tiles, order, colours, navigation or settings.

Status: accepted by Marc on 01.01.2027 (code of commit `308d2b2`; reduced notices of commit `e18b090`, no further design changes needed), not yet released. Since the partner management the profiles come from a database instead of the build; what visitors see is unchanged. Two invented organisations exist for the preview and the tests. There is no real partner yet.

**Design acceptance (Marc, 01.01.2027).** The public co-branding is accepted and stays as it is; changes need Marc's approval. Checked on the preview build of `e18b090`, in the in-app browser of the ChatGPT app for Mac:

- Passed: computer, tablet and phone down to 320 px; the German and the French profile; the reduced notice and the independence note; removing the notice, changing partner and language; the hospital board; the A4 output as a digital file, with the QR code decoded.
- Not checked by hand in this acceptance: the native apps, that personal data of users is kept, and printing on paper.

How profiles are created, checked, published and ended, and how it works technically: [management.md](management.md).

## What a partner can have

| Place | Content |
|---|---|
| Column beside the phone frame (computer) | Logo 56 px high and as wide as it is, up to 176 px, so that lettering can be read (Marc, 01.01.2027); beside it “Passed on by”, below that the name, link “More about this”; on boards also “Print board with logo”, below the PDF link. On the start page all this stands in a box across the column, so that the origin is seen at once (02.01.2027): white or dark surface, neutral border, no colours of the partner, no “recommended by”. Every other screen keeps the line without a box |
| “About the app” (every device) | Logo, name, one sentence of introduction, pages of the organisation, independence note, “Remove this notice” |
| Foot of a public board printed from the browser | One line below Tap for Words and the address: small logo and name; the QR code has the partner |
| QR code and “Copy link” in the column | Lead to the same page with the partner |

Never: on Home, tiles, the bar, the large view, the aphasia card, personal printouts, pictures, backups or “Recommend the app”. The 91 finished PDF files stay neutral. No recommended boards, topics or templates of the partner: profiles are for passing on the app and for trust, not for personalizing it (Marc, 01.01.2027). An invented partner is marked as an example everywhere.

## Pages of the organisation

Optional links to what the organisation offers itself (Marc, 01.01.2027). Without any, everything is as before.

- Website: logo and name beside the phone frame are one link to it. In the box on the start page the logo is a second `a` for the mouse only (no tab stop, hidden from screen readers), so that the space around both is no link. “More about this” stays a link of its own into the app. Under “About the app” the website is the first row of the list.
- Up to five more links with a label of the organisation, in its order. The label is shown in every language; a label for a single language takes its place there (Marc, 02.01.2027). Links from before that have only labels by language: where the language of the app has none, the English one is shown, otherwise the first there is, marked with its language for screen readers. The address is the same in every language. The introduction has no such fallback.
- Legal notice and privacy policy, below the list. The app names them, and the website, itself in 13 languages, always as those “of the organisation”: they never replace those of Tap for Words, which stay where they are.
- Under “About the app” the symbol for external pages tells them from the functions of the app. The compact notice beside the phone frame does without it: the underlined name says that it is a link, and screen readers hear that a new window opens (Marc, 01.01.2027).
- Nowhere else: not in the header, the footer, on Home, on boards or in print.
- They open in a new window, without referrer and without the partner in the address. Nothing is loaded from there before somebody taps. What happens there is under the privacy terms of the organisation.

## The shorter website

Who has a partner already has the app, so the website around it says less (Marc, 01.01.2027). Only leaving out: no other texts, pages, addresses, search engine data or languages, and nothing in the app itself.

| Place | Left out while a partner is shown |
|---|---|
| Header of the website | Link “For professionals” |
| Column beside the phone frame | Link for professionals |
| `/about/` | “A personal beginning”, “Our story and purpose”, the sentence for associations and the link for professionals in the section for families, which is then called “Information for families”. Feedback and source code move out of the story to the end of the page. |

The page for professionals stays complete and opens at its address. Decided by the profile that is shown, never by the address: while a new link is being checked, or after an invalid one, the website is the neutral one. `showPartner()` sets `data-partner` on the root; `data-app-partner-only="neutral"` and `data-app-partner-only="partner"` mark the content, and one rule in `PartnerContext.astro` hides it. Without script the website is neutral. The apps for the stores have none of this.

## Links

`?partner=<id>` on any public page. The parameter is removed from the address once it is stored (`tfw-partner` in the local storage, with name, logo and introduction), so copying the address bar gives the neutral link.

| Address | Result |
|---|---|
| One known id | Shown and remembered; replaces the previous one |
| `partner=none` | Forgotten |
| Empty, unknown, repeated or ended id | Neutral for this visit; what is stored stays, unless it is this very id |
| No answer from the server | Neutral; the parameter stays and is carried out later |
| No parameter | What is stored, also offline; an ended partner is removed at the next check |
| Storage blocked | Shown for this visit, the parameter stays in the address |

“Reset the app completely” also removes it. It is not part of a backup. The id does not reach the statistics (`src/lib/umami-track.ts` only lets listed parameters through), partner links or other services.

**iPhone and iPad.** An app added to the home screen from a partner link takes the partner along. One that was there before does not learn of it. Worked in the iOS simulator, not yet tried on a device ([management.md](management.md)).

## Before publishing a partner

1. Written consent to name, logo, introduction and links; only approved names and logos. No wording that sounds like a recommendation or a clinical claim.
2. Look at the preview: computer, phone and print, in the partner's languages.
3. The partner agrees to what the preview shows. Then publish.

## Open decisions

- Logo on the aphasia card: left out. The card is personal and is shown to strangers and in emergencies; a logo could look like an official document. Possible later: only on a printed card, switched on by the person.
- Logos in dark mode: a dark logo without a background is hard to see; ask partners for one with its own background.
