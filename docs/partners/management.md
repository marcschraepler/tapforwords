# Partner management

Internal tool with which Marc creates, checks, publishes and ends partner profiles without a code change, a build or a deployment. What visitors see of a partner, and the rules for it, stand in [profiles.md](profiles.md).

Status (01.01.2027): released for production by Marc. Preview and production each have a database and an Access application of their own; production started empty.

## Decision: one D1 table, nothing else

| | D1 (chosen) | D1 and R2 | KV |
|---|---|---|---|
| Publishing | One statement on one row: completely or not at all | Row and file separately; needs an order and cleaning up | Several keys, no transaction |
| Consistency | The next question gets the new state | The same | Up to a minute or more until every location has it |
| Unique ids, two windows | Unique index, version number in the condition | The same | Not possible reliably |
| Logos | PNG of at most 64 KB and 512 × 512 px in the row | Needed only for larger files | Possible |
| Cost and operation | Free tier, one export | Free allowance too, but a second store to secure, export and restore | Free tier |

The logo is part of the profile as text (`data:image/png;base64,…`). So name and logo always belong together, there are no old files to keep or clean up, no public bucket, and the browser has the logo offline as soon as it has the profile.

## Parts

| Part | Place |
|---|---|
| Rules, checks, public form of a profile | `src/lib/partners.ts` |
| Table | `migrations/` |
| Database access, logo check, sign-in check, preview page | `src/lib/server/` |
| Gate in front of `/intern` | `functions/intern/_middleware.ts` |
| Data of the administration | `functions/intern/api/[[path]].ts` |
| Preview with the real pages | `functions/intern/partner/preview/[key]/[[path]].ts` |
| Administration | `src/admin/`, added to web builds only by `scripts/lib/partner-admin.mjs` |
| Sharing kit: texts in 13 languages, files | `src/lib/partner-kit.ts`, `src/admin/kit.ts` |
| How a link was passed on | `src/lib/campaign.ts` |
| Public profile, manifest for the iPhone | `functions/api/partner/[id].ts`, `functions/api/partner-manifest.ts` |
| Browser of the visitor | `src/lib/partner-context.ts`, `src/lib/client/partner.ts` |

## Life of a profile

`draft` → publish → `active` → deactivate → `inactive` → publish → `active`.

- `draft` and `published` are two columns. Saving changes the draft only; the published profile stays until the next publication.
- Publishing copies the draft, in one statement and only if its `version` is the one that was looked at. Otherwise the answer is 409 and nothing changes.
- `revision` counts publications and goes to the public as the version of the cache. `version` counts every change and stays internal.
- English comes first (Marc, 01.01.2027): the initiative is a global one. The administration itself is in English too, error messages included. A new partner starts with the international link. The introduction can be written in any language, none is the source of the others: all languages of the app stand side by side as tabs, a dot marks those with a text, and the language of the partner's link is open first. A language without a text shows none; there is no fallback.
- The international link is the English one, `/?partner=<id>`. “/” leads a first visit on to the language of the browser and keeps the partner (`functions/_middleware.ts`); without a matching language it stays English. So one link and one QR code serve every country. Boards and the aphasia card have no such redirect; their links belong to one language.
- Links of the organisation (`links` in the profile) are part of draft and published profile like everything else, so saving, publishing, backup and the copy on the device needed no change, and no migration: a row holds the profile as JSON. A profile without links has no `links` at all and is the same to the letter as before. The limit of five stands once, in `PARTNER_LIMITS`. The form lists them in short, and one dialog changes one link (`linkManager()` in `src/admin/client.ts`; Marc, 01.01.2027): with five links open at once, 65 language tabs stood on the page. The dialog works on a copy. “Apply” checks it with the rules of the server and brings it into the form, “Cancel” drops it; only “Save draft” stores anything. One label (`label`) counts for every language; labels by language (`labels`) are optional, fold out below and use the same tabs as the introduction (`translated()`).
- All views share one header, and all of it stays in sight while scrolling (Marc, 01.01.2027): brand and way back in the first line; title, status and actions in the second. A view only says what goes into it (`View` and `show()` in `src/admin/client.ts`). On screens lower than 480 px it scrolls away, because it would take a third of them.
- The editor has “Save draft” and “Open preview” there, with one status: what is not saved comes before what is not published. Saving leaves the page as it is.
- “Open preview” checks the form, saves what is not saved yet and shows the saved draft in one tab beside the editor (`PREVIEW_TAB` in `src/admin/client.ts`). It uses that tab again and keeps view, language and page. The tab is opened within the click and filled afterwards, because browsers block it otherwise; where it is blocked all the same, a link appears. Editor and preview tell each other what was saved or published (`BroadcastChannel`), so the editor can go on after a publication, and a preview says so when the latest changes could not be saved. Publishing stays in the preview, as an action of its own.
- A partner of one country can have a fixed language instead. Its link then stands first when passing on.
- The id is free until the first publication and fixed afterwards, because links and printed codes are then in circulation.
- The first publication needs a tick that the organisation agreed in writing to name, logo, introduction and links. The server refuses it otherwise and keeps the time (`consent_at`). The agreement itself is kept elsewhere; invented organisations need none.
- Deleting is possible at the end of the editor, for a draft or an inactive partner, and is final (Marc, 02.01.2027). An active one is deactivated first. The row goes, with the time of the consent; only a backup or D1 Time Travel brings it back. The id is free again: links and codes that were passed on earlier then lead to the new partner, which the dialog says. The `ETag` of the public profile holds the key of the row, so a browser that knew the earlier partner does not keep it.
- Ids with `demo-` are refused unless `TFW_DEMO_PARTNERS` is `1`, which only the preview and the tests have.

## Sharing kit

One choice of language and one of channel decide link, QR code and text. “International” is the English link.

| Channel | `utm_medium` |
|---|---|
| Website | `referral` |
| Newsletter | `email` |
| Printed materials | `print` |
| Social media | `social` |
| Personal sharing | `direct_share` |

- `utm_source` is always `partner`, `utm_campaign` always `distribution`. They are the same for every partner and have no effect on what is shown. What the statistics do with them: `docs/product-analytics.md`.
- The sharing sheet always has the code for print, the website link always the one for websites, whatever is chosen. “Open” leads to the page without a channel, because opening it here is not passing it on. The address in words on the sheet is the short one, for typing.
- The website link is a plain `<a>` without script, frame or picture from elsewhere. Its `referrerpolicy` keeps the address of the organisation's page from being sent.
- The ZIP is made in the browser, for the chosen language: links, QR codes, texts, sharing sheet as one HTML file, website link.
- Every QR code is read back before it is offered. With the channel a code is denser than before: print it at least 3 cm wide.
- Logo in print: 12 mm on the sheet, 7 mm on boards. The editor cuts off an empty margin (transparent, or white when nothing is transparent). Below 142 pixels (300 dpi on the sheet) the editor warns.
- Anywhere but at `tapforwords.app`, link, code, sheet and files are marked as a preview.

## What a visitor's browser does

No partner, no request. With one, the profile is kept in `tfw-partner` with the time of the last check and shows before the first paint. It is asked for again in the background after an hour.

| Situation | Result |
|---|---|
| Known id | Shown and stored; the parameter leaves the address |
| Unknown, never published or deactivated id | Neutral for this visit. If it is the stored one, it is forgotten |
| Invalid or repeated parameter | Neutral for this visit, no request; what is stored stays |
| No network, server fault, no answer within 8 seconds, sign-in page of a Wi-Fi | Neutral, the app works; the parameter stays and is carried out when the network returns or on the next page |
| The same with a partner on the device | It stays, with its logo |
| Link of another partner | Replaces the stored one once it is confirmed |
| Start without network | The stored partner with its logo |
| Preview and production | Different addresses, so different storage and different databases |

Only our own answer `404 {"error":"unknown-partner"}` ends a partner. Any other failure changes nothing.

**Limit.** A deactivated partner disappears at the next contact with the server, at the latest about an hour later when the app is used online. A device that stays offline keeps the notice; that cannot be avoided.

## iPhone and iPad: app on the home screen

Its storage is separate from Safari's ([WebKit bug 181849](https://bugs.webkit.org/show_bug.cgi?id=181849)), so it does not know what Safari stored. Since this change the partner is carried over in the start address:

- In Safari on iPhone and iPad only, a small script in the head puts a manifest with `partner-install=<id>` in front of the neutral one. Name, icon and `id` stay the same: no build, no app and no identity per partner.
- The installed app takes the partner over at its first start and never again, so a removed notice does not return, not even after “Reset the app completely”.
- Tried in the iOS 27.3 simulator on 01.01.2027: Safari loads the first manifest it meets while reading the page and ignores later changes. The app added from a partner link showed the partner under “About the app”.
- Tried again with 1.27.0 in the iOS 27.2 simulator: on an iPhone the added app showed the partner; on an iPad it also started with the server switched off, with notice and logo.
- iOS adds a second icon when somebody adds the app again. It does so without partners too.
- An app that is already on the home screen does not learn of a partner link opened later in Safari. That stays as it is.
- Somebody who removes the notice and adds the app without reloading the page gets the notice once more in the app and can remove it there.
- Android and computers: the installed app shares the storage of the browser, nothing was needed.

Choosing a logo was also checked in Safari of the simulator: its PNG passes the server's check.

**Still to be tested on a real iPhone and iPad**, also with Chrome for iOS, and on a real Android phone.

## Security

- Cloudflare Access signs in; `_middleware.ts` checks its signed note (`Cf-Access-Jwt-Assertion`: signature, issuer, audience, expiry) again on every request below `/intern`, on every address, `*.pages.dev` and previews included. Other spellings such as `/%69ntern/` get 404 from `functions/_middleware.ts`. Without `ACCESS_TEAM_DOMAIN` and `ACCESS_AUD` nobody gets in. There is no exception for local work: `npm run partners:dev` has its own stand-in for Access.
- Changes need the own `Origin` and JSON, so no other website can trigger them.
- Everything is checked on the server: lengths, languages, boards, no `<`, `>` or control characters. Values are bound, never written into SQL. In the browser, text goes in as text.
- Logos: the administration draws PNG, JPEG, WebP or SVG anew as PNG, so no SVG is ever sent or stored. The server checks bytes, parts and size again and accepts PNG only. No addresses of other websites.
- Links: only complete `https://` addresses of at most 300 characters, without sign-in details, spaces, quotes or control characters (`isPartnerUrl`). The server decides; the browser checks the scheme again before it makes a link, also for what it has stored. Labels go in as text. Nobody ever requests the address, not even to check whether it exists.
- The public functions know `active` and `published` only. To them, a draft is as unknown as an invented id.
- Internal answers: `no-store`, `noindex`, no framing, a strict content policy. The preview page has storage in memory only, sends no statistics and registers no service worker.
- No secret is needed, in the browser or on the server: the two settings are not secret.
- Not built in: a limit on the number of requests. The public function answers only ids of valid form and costs one read by index. If it is ever abused, a rate limiting rule for `/api/partner*` in the Cloudflare zone is the right place.

## Cost

Account of 01.01.2027: three of ten free D1 databases used before this; the preview made it four, production five. The tariff itself could not be read.

- D1, free: 5 million rows read and 100,000 written a day, 5 GB. One visit with a partner reads one row an hour at most. Above the limit D1 answers with an error and the app is neutral; on the free plan nothing is charged.
- Pages Functions, free: 100,000 requests a day, shared with the contact form and the other functions. Visitors without a partner cause none.
- Access: free for up to 50 people.

See [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/) and [Access](https://developers.cloudflare.com/cloudflare-one/policies/access/).

## Working on it

- `npm run build:web`, then `npm run partners:dev`: everything on this computer, with a temporary database and a stand-in for Access. It prints the address.
- Tests: `partners.test.ts`, `partner-api.test.ts` (functions with SQLite), `npm run test:e2e:partners` (real functions with a local D1).
- A store build with any trace of partners or of `/intern` is refused (`partnersInBuild` in `scripts/lib/deploy-ready.mjs`).

## Preview

“Open in new tab” in the preview shows the page alone in the full window, behind the same sign-in. Reloading keeps the draft; the address works only for whoever is signed in.

`env.preview` in `wrangler.jsonc` has the database `tapforwords-partners-preview` with the two invented organisations. Public part: `https://vorschau.tapforwords.pages.dev/de/?partner=demo-bruecke`. The administration is at `https://vorschau.tapforwords.pages.dev/intern/partner/`, behind the Access application “Tap for Words intern (Vorschau)”: it covers only `vorschau.tapforwords.pages.dev/intern`, lets in only Marc's own address, and a sign-in lasts 24 hours. The addresses of single uploads (`<hash>.tapforwords.pages.dev`) have no Access in front and answer 403. Deleting the application closes the administration again.

Fill a new preview database:

```bash
npx wrangler d1 migrations apply PARTNERS_DB --env preview --remote
```

```bash
node scripts/partner-seed.mjs > seed.sql && npx wrangler d1 execute PARTNERS_DB --env preview --remote --file seed.sql
```

## Production

`https://tapforwords.app/intern/partner/`, behind the Access application “Tap for Words intern”: it covers only `tapforwords.app/intern`, lets in only Marc's own address, and a sign-in lasts 24 hours. Database `tapforwords-partners`. `www` leads to the main address first; `tapforwords.pages.dev` and the addresses of single uploads have no Access in front and answer 403.

What it took, also for anyone who runs an installation of their own on Cloudflare Pages:

1. A database: `npx wrangler d1 create tapforwords-partners --location weur`.
2. In Cloudflare Zero Trust, a self-hosted Access application for `<domain>/intern` with one rule: allow the addresses of those who may publish.
3. In `wrangler.jsonc`, at the top level: `d1_databases` with the binding `PARTNERS_DB`, and the variables `ACCESS_TEAM_DOMAIN` and `ACCESS_AUD` (from the application). Not `TFW_DEMO_PARTNERS`.
4. `npx wrangler d1 migrations apply PARTNERS_DB --remote`. Also for every later migration, before the upload that needs it.
5. Release and upload as in `release-management.md`.
6. Check: `/intern/partner/` asks for the sign-in; `*.pages.dev/intern/partner/` answers 403; `/api/partner/none-such` and `/api/partner/demo-bruecke` answer 404; the start page without a partner sends no request to `/api/partner`.

If the daily allowance of Pages Functions is used up, Pages serves files without functions (`fail_open`). The page of the administration could then be seen on `*.pages.dev`, but it holds no data, and its interface does not answer.

A real partner only with written consent to name, logo, introduction and links.

**Going back.** A single partner: deactivate it. The function: upload the previous release again. It does not know `tfw-partner`, ignores it and is neutral; the database stays as it is. The administration alone: delete the Access application or empty `ACCESS_AUD`, and it is closed.

## Backup

- “Download backup” in the administration saves all profiles with logos, drafts and states as one JSON file. Do it after every change that matters.
- `npx wrangler d1 export tapforwords-partners --remote --output partners.sql` saves the whole table; `npx wrangler d1 execute … --file` reads it back into an empty database.
- The JSON file goes back the same way: `node scripts/partner-restore.mjs backup.json > restore.sql`, then `npx wrangler d1 execute tapforwords-partners --remote --file restore.sql`. Only into an empty database with the migrations applied; an id that exists stops the import. A test does this round with every change.
- D1 Time Travel goes back to any minute of the last 7 days on the free plan: `npx wrangler d1 time-travel restore tapforwords-partners --timestamp=…`.
