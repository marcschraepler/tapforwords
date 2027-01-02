# Store readiness

Official pages read on 2026-12-17; microphone, deadlines and D7 on 2026-12-22; D2 on 2026-12-29. No legal or regulatory assessment. Status: Done, In plan, Open, Marc, External. "Account" = needs an active account.

Before the first store release: done on 2027-01-01, the sentence that the app versions are not yet in the stores is gone from the privacy policy (German, English, French). It is live only after the next deployment of the website.

## D1. Apple

| Requirement | Applies | Status and evidence | Remaining | Who / account / decision |
|---|---|---|---|---|
| [Enrolment](https://developer.apple.com/programs/enroll/) 99 USD a year; organisation needs D-U-N-S, website, domain e-mail | yes | Open | Choose the type | Marc / – / yes |
| [5.1.1(ix)](https://developer.apple.com/app-store/review/guidelines/) healthcare apps from a legal entity | unclear; Apple's [health page](https://developer.apple.com/health-fitness/) limits it to collecting sensitive data | External | Question 1 | Marc / no / yes |
| 4.2 more than a repackaged website | yes | Arguments: bundled, offline, speech, camera, print, card | Review notes (D4) | Marc / yes / no |
| 2.5.19 no hidden features | yes | Done | – | – |
| 5.1.1(i) privacy policy in the app and in App Store Connect | yes | Link exists; app section approved by Marc and published on 17.12.2026 | Enter the address in App Store Connect | Marc / yes / yes |
| 5.1.1(ii) purpose texts, localised | yes | Done, microphone and speech recognition included | – | – |
| [2.5.14](https://developer.apple.com/app-store/review/guidelines/) consent and clear sign while recording | yes, own recordings | Starts only with „Aufnehmen“; red text and changed button while recording; the system shows its own indicator | See it on a device | Marc |
| 5.1.2(i) tell people before sending data to third-party AI | treat as yes | The page names ChatGPT and OpenAI and sends only after a tap | Question 2 | Marc / no / no |
| 5.1.3 no personal health data in iCloud | unclear for device backups | Copy is in the device backup (Marc's decision) | Question 3 | Marc |
| 1.4.1 medical apps | only with such claims | None made | Keep it so | Marc |
| [Device status](https://developer.apple.com/help/app-store-connect/manage-app-information/declare-regulated-medical-device-status/) | only for category Medical or Health & Fitness, or frequent medical content | Open | Choose category; legal question separate | Marc / yes / yes |
| [SDK](https://developer.apple.com/app-store/submissions/): iOS 26 now, iOS 27 and minimum target iOS 15 from April 2027 | yes | Done: Xcode 27.3, scene delegate and launch screen present, target iOS 16.4 | – | – |
| [Privacy manifest](https://developer.apple.com/support/third-party-SDK-requirements/) | yes, Capacitor and Cordova are on the list | Done for app and both frameworks | Privacy report on the archive; recheck reasons for the recovery copy | Marc |
| [App privacy](https://developer.apple.com/app-store/app-privacy-details/) | yes | Recommendation: "Data Not Collected"; proof C3 N1 | Enter | Marc / yes / yes |
| [EU trader status](https://developer.apple.com/help/app-store-connect/manage-compliance-information/manage-european-union-digital-services-act-trader-requirements/) | everyone | Open, legal | Declare | Marc / yes / yes |
| [Encryption](https://developer.apple.com/documentation/bundleresources/information-property-list/itsappusesnonexemptencryption) | yes | App contains no own encryption | Answer, or set the key to `NO` once Marc confirms | Marc / yes / yes |
| [Age rating](https://developer.apple.com/help/app-store-connect/reference/app-information/age-ratings-values-and-definitions/) | yes | A phrase board gives no medical guidance (own reading) | Questionnaire | Marc / yes / no |
| [Screenshots](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/) | yes | Drafts from the web build: `node scripts/store-screenshots.mjs` (13 languages, six motifs) | Retake on devices or simulators. iPhone 1320 × 2868 and 1206 × 2622, iPad 2064 × 2752; iPhone Duo from April 2027 | Prepare, Marc |
| [Accessibility labels](https://developer.apple.com/help/app-store-connect/manage-app-accessibility/overview-of-accessibility-nutrition-labels/) | voluntary | Open | Only after A1 to A4 on devices | Marc |

## D2. Google Play

| Requirement | Applies | Status and evidence | Remaining | Who / account / decision |
|---|---|---|---|---|
| [Registration](https://support.google.com/googleplay/android-developer/answer/6112435) 25 USD once | yes | Done: organisation account, identity and website verified | – | – |
| [Organisation account](https://support.google.com/googleplay/android-developer/answer/13634885) for health apps | yes, listed for health apps | Done: the account is one | – | – |
| [12 testers, 14 days](https://support.google.com/googleplay/android-developer/answer/14151465) | no, only personal accounts created after 13 Nov 2023 | Not needed | – | – |
| [Trader status](https://support.google.com/googleplay/android-developer/answer/18100766) | yes, declaration required since November 2026 | Done | – | – |
| [Package name registration](https://developer.android.com/developer-verification/guides/faq) | yes | Normally automatic with Play signing | Look at the status in the Play Console | Marc / yes / no |
| [Health declaration](https://support.google.com/googleplay/android-developer/answer/14738291) | every app, from the closed test on | No category for AAC. Closest: "Physical Therapy and Rehabilitation"; alternative: no health features | Question 5 | Marc / yes / yes |
| [Health policy](https://support.google.com/googleplay/android-developer/answer/16679511): "not a medical device" sentence | if declared as health app | Not added | Decide wording | Marc / no / yes |
| [Data safety](https://support.google.com/googleplay/android-developer/answer/10787469) | yes | Recommendation: nothing collected, nothing shared; proof C3 N1. Auto Backup is not mentioned there | Question 6 | Marc / yes / yes |
| [Privacy policy](https://support.google.com/googleplay/android-developer/answer/10144311) in app and console | yes | Published 17.12.2026 | – | Marc / yes / yes |
| [Target API 36](https://developer.android.com/google/play/requirements/target-sdk); API 37 from [August 2027](https://developer.android.com/blog/posts/prepare-your-app-for-the-resizability-and-orientation-changes-in-android-17) | yes | Done | Plan for 2027 | – |
| [App bundle and Play signing](https://support.google.com/googleplay/android-developer/answer/9842756) | yes | Done: Play signing active, bundle 1.23.3 (1230300) accepted without errors | That draft is outdated: upload the next release instead | Marc / yes / no |
| [16 KB pages](https://developer.android.com/guide/practices/page-sizes) | yes, updates without it are blocked from 1 Feb 2027 | Done: no `.so` in the bundle; every release build checks it | – | – |
| [Memory and DEX](https://support.google.com/googleplay/android-developer/answer/18852573) from 15 Feb 2027 | yes | Done: release DEX 7.4 MB, rules start above 10 MB; every release build checks it | – | – |
| [Large screens](https://developer.android.com/blog/posts/google-play-adaptive-quality-standards) from April 2027 | yes | Not tested | C3 T1, T2; three foldable screenshots | Marc |
| [Photo permissions](https://support.google.com/googleplay/android-developer/answer/16935362) | no, none used | Checked in the manifest | – | – |
| Microphone | yes, own recordings and dictation on the device | `RECORD_AUDIO` asked only on „Aufnehmen“ or „Diktieren“, microphone not required; no declaration form found | Play Console decides | Marc / yes / no |
| [Listing](https://support.google.com/googleplay/android-developer/answer/9866151) | yes | Icon 512 present; phone and tablet drafts as for Apple | Feature graphic 1024 × 500, 4 phone and 4 tablet screenshots per language | Prepare, Marc |
| [App content](https://support.google.com/googleplay/android-developer/answer/9859455) | yes | Suggested: no ads, no login, adults, no finance, no government; rating questionnaire | Enter | Marc / yes / no |

## D3. Licences

| Part | Licence | Status |
|---|---|---|
| Capacitor and plugins, Phosphor, QR code, Astro, Tailwind | MIT | Notices on the in-app licences page |
| Inter | OFL 1.1 | Notice on the in-app licences page |
| AndroidX, Kotlin, Cordova | Apache 2.0 | Notice on the in-app licences page |
| Recordings | CC0, CC BY 3.0/4.0, Apache 2.0, French male voice CC BY-SA 4.0 | Credits in the app. **Open:** whether share-alike covers generated recordings. If Marc wants no risk: ship without that voice |
| eSpeak NG, Piper models | GPL-3.0 and others | Not in the native package; the build check enforces it |
| Tap for Words | none yet | Marc |

## D4. Metadata to prepare

13 languages in the app; check which of them each store offers for its listing. Apple: name 30 characters, subtitle 30, description 4000, keywords 100 bytes, support address `/contact/`, privacy address. Google: name 30, short text 80, full text 4000. Portuguese as Portuguese (Brazil), because the texts are Brazilian. No prices, no other platforms, no therapy claims. Drafts in all 13 languages: `store-listing.md`.

**Draft review note:** "Tap for Words is a communication aid (AAC) for adults with aphasia. All content is bundled and works offline. No account is needed. On the first start one page explains the app; 'Try it now' closes it. Try: tap a tile, write a sentence, add a photo tile, record your own voice for it (recordings are not sent to us), tap 'Dictate' at a text field (shown only if the device recognises the language by itself; audio is neither sent nor stored; these are the only two uses of the microphone), open the aphasia card, print it, save a backup. 'Find a word' opens ChatGPT only after the user taps; the text to be sent is the user's own description."

## D5. Questions for outside

1. Apple: does a local-only AAC app fall under 5.1.1(ix), or may an individual submit it? (Apple offers appointments with App Review.)
2. Apple: is the notice before opening ChatGPT enough for 5.1.2(i)?
3. Apple: does a device backup of the aphasia card or of recorded voices conflict with 5.1.3(ii)? If yes: one constant in `native/web/bridge.ts`.
4. Google: does this app need an organisation account? Settled: the account is one.
5. Google: which health declaration is right, and is the disclaimer needed without one?
6. Google: does Android backup count as collection?
7. Legal: EU trader status, medical-device classification, privacy text, CC BY-SA.

## D6. Activation, later and with authorisation

1. Settle question 1, then create the Apple account. Google: done.
2. Apple: register `app.tapforwords` with Associated Domains, note the Team ID, create the app entry.
3. Google: app, Play signing and upload key exist. Open: back up the key (`android-signing.md`), copy **all** SHA-256 values of the app signing key from the signing page (three with hybrid signing).
4. Deploy the website: privacy text and `/app/*` redirect.
5. Publish the association files.
6. Marc cuts the release (`npm run release`). Then `npm run native:release:ios` and `npm run native:release:android`. For another upload of the same version raise `TFW_BUILD`.
7. Upload with Xcode Organizer to TestFlight (internal group first; builds last 90 days) and to the Play internal test.
8. C2 and C3 with the signed builds, then C4.
9. Closed Google test if it applies, then the production application.
10. Fill in all D1 and D2 answers, metadata and screenshots. Submit. Start with a staged rollout on Google and phased release on Apple.
11. Afterwards: changelog announcement, store links on the website (separate task).

## D7. Medical device boundary (read 2026-12-22 and 2026-12-30, no legal classification)

Settle this **before** choosing categories, health declarations or a disclaimer.

- EU: [MDCG 2019-11 rev. 1](https://health.ec.europa.eu/document/download/b45335c5-1679-4c71-a91c-fc7a4d37f12b_en?filename=mdcg_2019_11_en.pdf) (June 2025, not legally binding), Annex IV, page 36, last example: an app intended to help people with a communication disorder, aphasia among the conditions named, to talk by turning selected symbols into spoken language is medical device software of class I under Rule 11c. That is this app's core function and stated purpose.
- UK: the MHRA lists [communication aids](https://www.gov.uk/government/publications/assistive-technology-definition-and-safe-use/assistive-technology-definition-and-safe-use) among examples of medical devices; the claims made decide.
- USA: [21 CFR 890.3710](https://www.ecfr.gov/current/title-21/chapter-I/subchapter-H/part-890/subpart-D/section-890.3710) covers powered communication systems for *physical* impairment; whether it covers software for aphasia is open.
- Google's sentence "not a medical device" is for unregulated health apps. It must not be used if the app is one.
- The question concerns the website too, not only the store apps.

**Working assumption (2026-12-30, not legal advice):** class I medical device under the EU regulation (MDR 2017/745), for the website and the store apps alike. The purpose decides, not a disclaimer, so rewording the texts does not solve it.

- Class I without sterile or measuring function: the manufacturer assesses conformity without a notified body (Article 52(7)), keeps technical documentation (Annexes II and III), signs the EU declaration of conformity (Article 19) and registers itself and the device in EUDAMED ([factsheet of the Commission](https://health.ec.europa.eu/system/files/2021-07/md_mdcg_2021_factsheet-cl1_en_0.pdf)). Known from search results only; read the articles before relying on it.
- Austria is responsible, because the provider is based there. BASG decides on status and class under section 10 MPG 2021, on a paid application (form F_I235) by a manufacturer based in Austria ([BASG](https://www.basg.gv.at/fuer-unternehmen/medizinprodukte/hersteller)). A tariff of 2023 names 3,244 euros each for status and class; the current amount was not checked.
- EUDAMED: registration of manufacturer and product before placing on the market, mandatory since 2026-05-28 ([BASG](https://www.basg.gv.at/fuer-unternehmen/medizinprodukte/registrierung-als-aktor-in-eudamed)).
- Not checked: whether the regulation applies to an app that is given away free, transition rules, costs.

**Questions for a specialist in medical device law:** drafted as a letter in `medical-device-inquiry.md`, not sent. The answer also decides category, device status (Apple) and health declaration (Google).

## D8. What is still missing (2026-12-29)

In this order within each group. Details in the sections named.

**Accounts and people outside (Marc)**

- [ ] Answer to question 1 (D5): who may publish the app at Apple.
- [ ] Apple membership paid.
- [ ] Trader status declared at Apple.

**Legal questions, before category and declarations**

- [ ] Medical-device classification (D7), for the website as well: get the working assumption (class I) confirmed; the letter is in `medical-device-inquiry.md`.
- [ ] Health declaration and disclaimer (questions 5 and 7).
- [ ] Device backup with the aphasia card and voices (questions 3 and 6).
- [ ] CC BY-SA for the French male voice; rights in the AI-generated tile pictures; licence of the project (D3).

**Technical**

- [ ] Device tests: `device-test-checklist.md`, sections 9 and 10 first.
- [ ] New release, then build and upload the Android bundle from it: steps in D9. Do not upload 1.23.3, 1.24.1 or a bundle from the tag 1.26.0: “Get in touch” leads to a form there that cannot be sent (fixed 2027-01-01).
- [ ] Two backups of the Android upload key outside the Mac.
- [ ] Google's automatic protection with the internal test: does the app still start after days without internet?
- [ ] Android association file (D6); Apple signing and association file.
- [ ] Apple privacy report.
- [ ] Screenshots on devices or simulators, including iPhone 1206 × 2622, Android tablets, foldables; Google graphic 1024 × 500.

**Texts**

- [x] Descriptions in all 13 languages (drafts, 2026-12-30).
- [ ] Native-speaker check of names, short texts and descriptions.
- [x] Marc's approval of the German and English store texts (2026-12-30).

## D9. Google Play: internal test and public release (2027-01-01)

Two separate steps. The internal test only shows whether the signed app installs, updates and works; only people on the tester list get it. It is no approval for the public release.

**Web release only (Marc, 01.01.2027).** The partner administration is done and goes to production with the web app. This does not resume the store preparation: still no upload to a store until Marc says so.

**Before that (Marc, 01.01.2027).** No release, no production deployment and no upload until the internal partner administration, a separate work package, is done and Marc resumes the store preparation. It is on `main` for review and waits for his acceptance (`partners/management.md`). Keep the signed bundles in `~/.tapforwords/releases/`. The steps below apply from then on, with a newly built bundle.

**Ready.** Signed candidate 1.26.0 (1260002) from commit `e18b090`, in `~/.tapforwords/releases/android-1.26.0-1260002/`, not uploaded. Signed with the registered upload key, `app.tapforwords`, minSdk 24, targetSdk 36, no “Read”, no partners, no `.so`, DEX 7.4 MB, 45 MB. Its build 1260001 started without internet on an Android emulator. It is newer than the release 1.26.0 although it has the same version name, so better upload a bundle of the next release.

### Internal test: what Marc does

1. Mac: `npm run release -- minor`, then push commit and tag. Wait for green CI.
2. Mac: `npm run deploy`. Only then are the current privacy policy and the contact page online that the app opens.
3. Mac, not over SSH (keychain): `scripts/android-signing.sh run npm run native:release:android`
4. Play Console, Testing, Internal testing: discard the draft 1230300, create a release, upload `app-release.aab` from the new folder in `~/.tapforwords/releases/`. The version code must be higher than 1230300.
5. Read the warnings of the Play Console and keep them; do not skip an error.
6. Create the tester list with your own address, publish to the internal test, open the invitation link on a real Android phone and install from Google Play.
7. On the phone: `device-test-checklist.md`, sections 9 and 10 first. Also: airplane mode for a few days, then start the app (Google's automatic protection).
8. Play Console, app signing: copy the SHA-256 of the **app signing key** (not of the upload key). `assetlinks.json` needs it.
9. Copy the upload key to two places outside the Mac (`android-signing.md`).

### Public release: needed in addition

- Medical-device classification (D7) and the health declaration that depends on it. Google asks for the declaration from the closed test on.
- Data safety including device backup, app content and rating, address of the privacy policy.
- Screenshots of phone and tablet, feature graphic 1024 × 500, native-speaker check of the store texts.
- Licence of the French male voice (CC BY-SA), rights in the tile pictures.
- Device tests passed, large screens looked at.
- Marc's explicit approval, then a staged rollout.
