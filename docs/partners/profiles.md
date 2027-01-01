# Partner profiles

Web app only (Marc's decision of 01.01.2027, package P1). An association or institution passes on Tap for Words with a link of its own; the app then says who passed it on. The app itself stays the same: no other tiles, order, colours, navigation or settings.

Status: accepted by Marc on 01.01.2027 (code of commit `308d2b2`; reduced notices of commit `e18b090`, no further design changes needed), not yet released. Two invented organisations exist for the preview and the tests. No real partner is entered, so tapforwords.app has no trace of partners.

**Design acceptance (Marc, 01.01.2027).** The public co-branding is accepted and stays as it is; changes need Marc's approval. Checked on the preview build of `e18b090`, in the in-app browser of the ChatGPT app for Mac:

- Passed: computer, tablet and phone down to 320 px; the German and the French profile; the reduced notice and the independence note; removing the notice, changing partner and language; the hospital board; the A4 output as a digital file, with the QR code decoded.
- Not checked by hand in this acceptance: the native apps, that personal data of users is kept, and printing on paper.

The internal administration of partners is a separate work package with its own handover. Nothing of it is built.

## What a partner can have

| Place | Content |
|---|---|
| Column beside the phone frame (computer) | One quiet line: small logo, “Passed on by” with the name, link “More about this”; on boards also “Print board with logo”, below the PDF link |
| “About the app” (every device) | Logo, name, one sentence of introduction, independence note, “Remove this notice” |
| Foot of a public board printed from the browser | One line below Tap for Words and the address: small logo and name; the QR code has the partner |
| QR code and “Copy link” in the column | Lead to the same page with the partner |

Never: on Home, tiles, the bar, the large view, the aphasia card, personal printouts, pictures, backups or “Recommend the app”. The 91 finished PDF files stay neutral. No recommended boards, topics, templates or links of the partner: profiles are for passing on the app and for trust, not for personalizing it (Marc, 01.01.2027). An invented partner is marked as an example everywhere.

## Links

`?partner=<id>` on any public page. The parameter is removed from the address once it is stored (`tfw-partner` in the local storage), so copying the address bar gives the neutral link.

| Address | Result |
|---|---|
| One known id | Shown and remembered; replaces the previous one |
| `partner=none` | Forgotten |
| Empty, unknown, repeated or ended id | Neutral for this visit; what is stored stays |
| No parameter | What is stored; an id that no longer exists is removed |
| Storage blocked | Shown for this visit, the parameter stays in the address |

“Reset the app completely” also removes it. It is not part of a backup. The id does not reach the statistics (`src/lib/umami-track.ts` only lets listed parameters through), partner links or other services.

**Known limit on iPhone and iPad.** An app added to the home screen has its own storage, separate from Safari. It does not know a partner opened in Safari before, and the parameter is already gone from the address. The notice is then missing there; tiles, boards and everything else work. Opening the partner link again helps only in Safari. Tell partners before they hand out links; not tested on a device.

## Architecture

- `src/data/partners/approved.ts`, `demo.ts` and the logos: the list. `src/lib/partners.ts` checks it at build time and stops the build on an error.
- `PARTNERS` is empty in the apps for the stores and has the invented ones only with `PUBLIC_TFW_DEMO_PARTNERS=1` (`npm run build:preview`, folder `dist-preview`). `dist` stays exactly what tapforwords.app gets.
- Every page carries the notices of all partners, hidden and translated at build time. `src/lib/partner-context.ts` picks one before the first paint; `src/lib/client/partner.ts` keeps link, codes, page changes and other windows in step. No server, no request, and a logo is only loaded when it is shown.
- With many partners the hidden markup grows with each of them. Up to about ten that does not matter; beyond that, load the notice on demand.
- Guards: `partnersInBuild` in `scripts/lib/deploy-ready.mjs` stops a production upload with an invented partner and a store build with any partner. Tests: `partners.test.ts`, `npm run test:e2e:partners`.

## Adding a partner

1. Written consent to name, logo and introduction; only approved names, logos and public addresses. No wording that sounds like a recommendation or a clinical claim.
2. Entry in `approved.ts` with `status: 'active'`, logo as SVG or PNG without script or outside sources. Ids are permanent once passed on.
3. `npm run test`, `npm run build`, then look at “About the app”, a board and a printed board in the partner's languages.
4. The partner checks the real address. Marc releases it; only then does it go live.
5. `npm run partners:kit -- <id>` writes links, QR codes, a page to print and a text in German, French and English to `dist-partner-kits/<id>/`. Every code is read back before it is saved.
6. Changelog entry with the first real partner. The privacy page then also names the stored id by itself.

## Ending a partnership

Set `status: 'inactive'`, or delete entry and logo, and publish. Old links and printed codes open the neutral app, and devices forget the id on the next visit.

## Open decisions

- Logo on the aphasia card: left out. The card is personal and is shown to strangers and in emergencies; a logo could look like an official document. Possible later: only on a printed card, switched on by the person.
- Logos in dark mode: a dark logo without a background is hard to see; ask partners for one with its own background.
