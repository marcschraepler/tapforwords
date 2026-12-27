# Production and approval checklist

## Current baseline

Initial editorial kit based on repository version 1.20.3, reviewed on 27 December 2026. Recheck current product sources for each derivative. Do not represent a source version as independently tested or deployed merely because it exists in the repository.

## Workflow

1. **Facts:** Compare proposed text with current product copy, README, partner information, scope statements and research evidence. Check actual availability and limits before mentioning a feature.
2. **Capture:** Build the approved revision. Reuse existing tooling: `npm run build`, then `npm run partners` for current partner documents and screenshots; existing scripts also generate board PDFs and brand/store assets.
3. **Produce:** Derive flyer, fact sheet, social graphics and video from shared, localized editorial sources. Prefer existing Playwright tooling; add a separate media generation script only after a technical brief is approved. Do not change the app for marketing.
4. **Inspect:** Verify actual renders, QR destinations, spelling, accessibility, mobile legibility, print output and video captions. Review native-language copy with speakers of the target language.
5. **Approve:** Marc approves copy and finished exports before public campaign use or any new website surface. Do not create a release for documentation.
6. **Track:** Record source commit/version, language, format, output filename, generation date, source asset and applicable permissions. Keep transient output and large masters out of Git unless there is a specific approved reason.

## Acceptance checklist for the first production batch

- [ ] English fact sheet reviewed and rendered as an accessible PDF.
- [ ] English A4 and A5 flyers rendered, inspected and QR-tested.
- [ ] Six actual current product screenshots captured and verified.
- [ ] English demonstration video rendered, captioned and inspected on a phone.
- [ ] General product social graphics produced and matched to captions.
- [ ] Reuse permissions and attribution clarified for exported visual assets.
- [ ] German and French derivatives reviewed and validated.
- [ ] Public distribution location and maintenance responsibility agreed.

These items are open; source briefs are not finished exports. Current partner resources and existing aphasia-card campaign graphics remain available in their existing locations.
