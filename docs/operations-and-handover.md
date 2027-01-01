# Operations and handover

What keeps Tap for Words running, what stops it, and what somebody needs to take over. No passwords or account names belong in this file.

## What happens when nobody does anything

The app is a set of static files. It has no database, no accounts and no server that has to be looked after. Installed apps and pages that were opened before keep working without internet, including the recordings; own phrases, photos and recordings are only on the device.

| Runs out or can fail | Effect | Who can act |
|---|---|---|
| Domain `tapforwords.app` (registered at Cloudflare, paid until 09.12.2027) | New visitors find nothing. Installed apps go on working offline, but the browser ties stored data to this address: **a new domain cannot read it**, only a backup file carries it over | Owner of the Cloudflare account |
| Cloudflare account (domain, DNS and hosting in one) | As above. The largest single point of failure | Owner of the account |
| GitHub account (only complete copy of the history besides local clones) | The app goes on running, changes become impossible | Owner of the account |
| Contact form (Turnstile, e-mail token, recipient) | Only the form fails; the app does not need it | Owner of the Cloudflare account |
| Hand-over to ChatGPT in “Find a word” | Only this detour fails | – |
| Piper voices on Hugging Face | Published voices stay; a **new** deployment needs the models in `~/.cache` or from there | Whoever deploys |

## Precautions only the owner can take

1. Switch on automatic renewal of the domain and check that the payment method is valid beyond the renewal date.
2. Give a second trusted person access to Cloudflare and GitHub, or leave the recovery codes where that person finds them.
3. Keep a second copy of the repository (`git clone --mirror`) and of `~/.cache/sprechhilfe-stimmen` outside GitHub and this computer.
4. Decide on a licence. Without one nobody else may legally continue the project.

## Monthly check

`.github/workflows/maintenance.yml` runs `npm run maintenance` on the third of each month: do all nine start pages show the board, are service worker, voices and one recording per voice there, how long is the domain paid for, are there serious advisories in shipped packages. It changes nothing and needs no secret. If it fails, GitHub notifies the person who last changed the schedule.

GitHub switches schedules off after 60 days without activity in a public repository and announces this by e-mail; the workflow can be switched on again under “Actions”.

## Taking over

1. Node from `.nvmrc`, then `npm ci`. The lock file pins every package.
2. `npx playwright install chromium` and `npm run verify`. If everything passes, the working copy is complete.
3. Publishing: section “Deployment” in `README.md`; releases: `docs/release-management.md`.
4. Ready-made boards and their PDF files: `docs/boards.md`.
5. Recordings: `docs/speech-audio.md`. Without changed sentences nothing has to be generated.
6. Names of the settings on Cloudflare Pages: `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_EMAIL_TOKEN`, `CONTACT_RECIPIENT` (production still has it under its former name `KONTAKT_EMPFAENGER`, which works too), `TURNSTILE_SECRET`. The values are only there. For the partner management also the D1 database `PARTNERS_DB` and the settings `ACCESS_TEAM_DOMAIN` and `ACCESS_AUD`, which are not secret and stand in `wrangler.jsonc` (`partners/management.md`, “Production” and “Backup”).

**Never change** the domain, the published paths or the storage keys without a migration: people would lose their phrases.

## If an update breaks something

In Cloudflare Pages, “Rollback” puts an earlier deployment back in place without a build. Installed apps follow after being closed and opened once or twice.

## Open

- The tile pictures were made with ChatGPT. OpenAI’s terms assign the output to the user, but whether such pictures are protected at all, and against whom, has not been checked by a lawyer. The website, the printed boards and the licence page name the origin.
- The build was reproduced on macOS and on GitHub's Ubuntu machines, not on Windows.
