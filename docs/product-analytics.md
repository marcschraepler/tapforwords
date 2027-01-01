# Product Analytics

As of 15 December 2026. Tool: Umami at `stats.msvg.eu`, website "Tap for Words".

Guiding principle: as much insight as makes sense, as little information about people and their communication as possible. The app works fully without statistics.

## Technology and rules

The only browser interface is `src/lib/umami-track.ts`. Alongside it there is only the anonymous tile count (section "Tile count").

- **Never collected:** sentence texts (predefined or custom), written messages, tile IDs, answers, needs or complaints (in the page statistics; the exception is the tile count below), photos and file names, names, contact details, phone numbers, aphasia card, form input, keystrokes, contents of LocalStorage or IndexedDB, click positions, screen recordings, custom user identifiers.
- **Allowlist:** event name, key and value must be listed in `EREIGNISSE`. Anything else is not sent.
- **Addresses:** known app pages only; the `#` part and page title are never sent; of the parameters only `von`, `utm_source`, `utm_medium`, `utm_campaign` with fixed values; for external referrers only the domain. Place and conversation pages are merged into `situation` and `conversation`, the ready-made boards into `boards`: which situation someone opened is never sent.
- **Partner links** (`src/lib/campaign.ts`): only how the link was passed on, `utm_source=partner`, `utm_medium=referral|email|print|social|direct_share`, `utm_campaign=distribution`, with the first page view. If anything else stands in it, nothing of it is sent. The `utm_` part leaves the address at once, also for people who object to the statistics. The id of the partner is never sent, and neither is the website somebody came from while a partner is shown: it would name the partner.
- **At most once:** each event with the same values is sent only once per loaded app.
- **Opt-out:** with Global Privacy Control or Do Not Track the tracker is not loaded.
- **Failure:** errors in the filter or when sending are swallowed; without the tracker nothing happens. Events recorded offline are lost.

A new event needs: an entry in `EREIGNISSE`, a call, a test in `src/lib/__tests__/analytics.test.ts`, a row in this catalog and a check whether the privacy policy is still accurate. New pages must be listed in `SEITEN`, otherwise they are not counted (a test checks this against the build).

## A. Event catalog

All names begin with `sprechhilfe-`. Each number means "in this many app loads the event occurred at least once", not "this many times".

| Event | Trigger | Properties | Purpose | Limits of interpretation |
| --- | --- | --- | --- | --- |
| `gross` | Sentence shown large | `quelle`: kacheln, gespraech, satzanfang, geschrieben, orte, eigene, verlauf, karte, sonst; `app`: installed yes/no | Is the core function used, and via which areas | Display does not equal successful communication; trying it out also counts |
| `stopp` | Announcement aborted | `quelle`: gross, probe | Hint at announcements that are too long or unwanted | Aborting has many reasons |
| `stimme-fehlt` | Announcement not possible; without a voice only counted once something is shown large (since 28.12.2026, earlier numbers include mere page views) | `grund`: keine-stimme, nicht-unterstuetzt, ansage-fehlgeschlagen | Technical reliability of speech output | Muted devices are not detected |
| `stimme` | Voice type chosen | `art`: sprechhilfe, geraet | Is the bundled voice worthwhile | Only those who change the setting |
| `sprache` | Language switched | `ziel`: one of the 13 languages | Which language versions are in demand | The distribution of all users is shown by the page paths |
| `satz-neu` | Custom sentence created | – | Is personalization used | Says nothing about quantity or content |
| `foto-neu` | Custom photo created | – | As above | As above |
| `karte-angepasst` | Aphasia card changed | – | Is the card used personally | As above |
| `karte-pdf` | Card saved or shared as PDF | – | Is the PDF needed next to printing | Not whether it was printed; format, language and content are not recorded |
| `drucken` | Card or sheet printed | – | Demand for paper | Print dialog, not printout |
| `link-kopieren` | App link copied | – | Sharing | No proof that it arrives |
| `install-knopf` | Install button used | `ergebnis`: accepted, dismissed, unbekannt | Does the installation path work | Only browsers with an install dialog |
| `installiert` | Browser reports installation | – | Installations | iOS never reports this |
| `app-start` | Launch from home screen or shortcut | `weg`: startbildschirm, kurzbefehl | Use of the installed app, also on iOS | A window that was merely reopened does not count |
| `rueckmeldung` | Feedback submitted | `art`: gefaellt, problem, idee, ohne | Sentiment overview | Content is in the email, not in Umami |
| `kontakt-formular` | Contact form submitted | – | Interest from professionals | – |
| `navigator` | Nothing at present: allowed by the filter, but no element triggers it | – | – | – |

The `navigator` event is reserved for a `data-umami-event` attribute in the markup; no page sets it at the moment.

### First use, audio and errors

Enabled on 14.12.2026 on Marc's decision, although the first open privacy question has not been resolved.

| Event | Trigger | Properties | Purpose | Limits of interpretation |
| --- | --- | --- | --- | --- |
| `audio-start` | Something is audible in the large display | – | Does speech output happen | Muted devices count too |
| `audio-wiederholt` | „Nochmal“ (Again) | – | Is hearing it once enough | Reasons unknown |
| `speicher-fehler` | Saving in the browser fails | `grund`: quota, unknown | Detect data loss | LocalStorage only |
| `sicherung-fehler` | Backup file not created | `grund`: unknown | Reliability of the backup | – |
| `wiederherstellung-fehler` | Backup not read in | `grund`: format, quota, unknown | Reliability of the restore | Wrong file counts as format |

### Wort finden (Find a word) (since 15.12.2026)

Dedicated properties, so that it becomes visible whether the function is needed and whether the detour via the external service loses people. The description and the word found never go to the statistics, nor does their length or language.

| Event | Trigger | Properties | Purpose | Limits of interpretation |
| --- | --- | --- | --- | --- |
| `wort-offen` | „Wort finden“ view opened | `weg`: schreiben (button inside „Text schreiben“ (Write text)), saetze (former entry under „Worte“ (Words); value kept for comparability), link (address with `#wort-finden`, e.g. as a bookmark); `app` | Is the entry point found, does the help page work | Reloading the page counts as link |
| `wort-suche` | Search started (handover to the service triggered) | `anzahl`: 1, 2, 3plus (searches per loaded app); `ziel`: anbieter, intern; `app` | Who uses it, how often per visit | Not counted further from the third search; whether the window actually opened is unknown |
| `wort-zurueck` | Return with a word from the service | `ergebnis`: gueltig, ungueltig; `app` | Does the detour come back | The return often opens a new tab, on iPhone sometimes in Safari instead of the installed app |
| `wort-genutzt` | Word found read aloud or saved | `art`: vorgelesen, gespeichert; `app` | Does the result help | Reading aloud without sound does not count |
| `wort-fehler` | Something did not work | `grund`: leer, offline, fenster, voll, gesperrt | Where people get stuck | Errors of the own service (word search in the app) are not recorded |

What the numbers answer:

| Question | Answer in Umami | Limit |
| --- | --- | --- |
| Who uses the function? | Visits with `wort-suche`, split by country, device, browser, language version (page path) and `app` | Whether someone is affected, a relative or a professional is not recognizable |
| How often? | Share of visits with `wort-suche`; `anzahl` shows the first, second or further search per loaded app | A return from the service reloads the app and resets the counter |
| Does it work? | Funnel `wort-offen`, `wort-suche`, `wort-zurueck`, `wort-genutzt` | Because of the new tab, look at ratios only, not individual paths |

### Removed or coarsened (since 14.12.2026)

| Before | Now | Reason |
| --- | --- | --- |
| One event per tapped sentence | Once per load | Together with timestamps this yielded a communication history |
| `quelle` with place and tile type (arzt, antwort …) | Coarse group | Suggests location or conversation content |
| `seite`, `lang`, `ort` | removed | Already in the page address |
| `karte-anruf` | removed | Making contact is communication behavior |
| `bitten`, `schwer` on the card | removed | Describes the person's impairments |
| `anzahl` for photos | removed | No decision depends on it |
| `problem` in feedback | `art` only | The problem category belongs in the message |
| Full addresses, titles, referrer URLs | see rules above | Could contain typed input and third-party identifiers |

Numbers from 14.12.2026 onward are therefore not comparable with earlier ones. Old data in Umami was not deleted.

## Tile count

Built in on 14.12.2026 on Marc's decision, to see whether the start tiles and „Ja“, „Nein“, „Weiß nicht“ (Yes, No, Don't know) are used.

- **Path:** app → `POST /api/kachel` (name only) → `functions/api/kachel.ts` → separate Umami website "Tap for Words – Kacheln" (`ad0e735d-ba08-46fa-b75e-579624bc11a7`).
- **Anonymous:** The function forwards neither IP nor browser identifier nor headers, but sets fixed values. In Umami everything comes from one collective entry; "visitors", "visits", device and browser are meaningless there.
- **Scope:** only the identifiers in `src/lib/tile-count.ts`; never custom sentences and photos. At most once per tile per loaded app; nothing with Global Privacy Control or Do Not Track, nothing outside `tapforwords.app`.
- **Reading:** website "Tap for Words – Kacheln" → Events. The number means "tapped in this many app loads".
- **Limits:** No proof of benefit. Anyone who knows the address could generate reports. With very few users, the time of day could suggest a link to a visit in the page statistics.

An entry `test` from 14.12.2026 stems from the setup.

## B. Dashboard concept

Look only at shares and trends; no statement about the number of affected people or therapeutic effect.

| Area | View | Decision it supports |
| --- | --- | --- |
| Reach | Pages, referrers, countries, devices | Which languages, channels and screen sizes take priority |
| First use | Share of visits with `gross` and its `quelle`, before and after 21.12.2026 (first-use note above the tiles with a brief halo, no own event; switched off again with the release after 1.11.0) | Whether the entry is understandable enough; a trend only, since referrer mix (social media) changes at the same time. Not available: first visits apart from returning ones, time to the first tap, what was tapped before, later taps (each event counts once per load) |
| Core function | `gross` by `quelle`, `stopp` | Which areas get maintained or simplified |
| Personalization | `satz-neu`, `foto-neu`, `karte-angepasst` | Whether effort on these functions pays off |
| Installation | `install-knopf`, `installiert`, `app-start` | Whether the installation help is sufficient |
| Technical reliability | `stimme-fehlt` by `grund`, per browser and system | Where speech output needs improvement |
| Feedback | `rueckmeldung` by `art` | Whether problems are increasing |
| Wort finden | `wort-offen`, `wort-suche` by `anzahl` and `app`, `wort-zurueck`, `wort-genutzt`, `wort-fehler` | Whether the function is needed and whether the detour via ChatGPT loses people |

## C. Setting up Umami

The board "Tap for Words – Produkt" is set up (Boards, https://stats.msvg.eu/boards/ef6454f5-8da4-4e04-9b6f-dde8f66a3cb8) with: pages and language versions, referrers, feature usage and errors, events over time, devices, countries. Set the time range at the top right to at least 30 days; draw no conclusions from small numbers.

If needed in the website view:

- **Events** → Properties: distribution of `quelle`, `grund`, `weg`, `ergebnis`, `art`.
- **Breakdown:** `stimme-fehlt` by browser and operating system; `wort-suche` by country, device and browser.
- **Goals:** `sprechhilfe-gross` as a goal gives the share of visits with the core function; `sprechhilfe-wort-suche` the share of visits with word search.

Session Replay and Heatmaps stay switched off.

## D. Limits of interpretation

- A visitor is not the same as an affected person; relatives, professionals, the curious and developers all count.
- Installation does not mean lasting use.
- Spoken or shown large does not mean understood.
- Rare functions can be decisive for individual people; low shares alone do not justify removal.
- Offline use, content blockers and Do Not Track are missing from the numbers.
- Session identifiers are not people.
- Qualitative tests with people with aphasia remain necessary.

## Open privacy questions

None of these is resolved; nothing here is legal clearance.

1. **Consent.** § 165 para. 3 TKG 2021 requires informed consent for the collection of personal data by information society services, unless this is strictly necessary for the requested service ([RIS](https://www.ris.bka.gv.at/NormDokument.wxe?Abfrage=Bundesnormen&Gesetzesnummer=20011678&Paragraf=165)). The data protection authority does not consider services that analyze user behavior to be technically necessary ([DSB-FAQ](https://www.dsb.gv.at/faqs/datenschutz-cookies); on analytics without cookies it says nothing explicit). According to the [EDPB Guidelines 2/2023](https://www.edpb.europa.eu/system/files/documents/2024-10/edpb_guidelines_202302_technical_scope_art_53_eprivacydirective_v2_en_0.pdf) (paras. 53–55), a script that sends information back from the device also falls under Art. 5(3) ePrivacy Directive; they say nothing about exceptions. This affects the statistics that were already running as much as the events added on 14.12.2026.
2. **Health data.** Whether using an aphasia aid allows conclusions about health (Art. 9 GDPR) has not been clarified.
3. **Retention period.** Automatic deletion in Umami is not known to be set up; the privacy policy states no period.
4. **Server side.** Location and operator of `stats.msvg.eu` (behind Cloudflare), logs of server and proxy with IP addresses and the actual rotation rhythm of the session identifier (`SALT_ROTATION`, default monthly) have not been checked.

Possible paths for 1: obtain consent, switch statistics off entirely, or, after legal advice, stay with legitimate interest.
