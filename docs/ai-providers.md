# AI services: one configuration, local first

Proposal for an explanation inside the web app (P2), with costs and limits of 2027-01-01: [ai-simplification-decision.md](ai-simplification-decision.md).

Status 31.12.2026. Tap for Words stays free, without advertising and without an account. Its value is the guidance for
people with aphasia, not a language model of its own. So the app uses what phones, browsers and AI services already
offer, and it must be able to change the service without changing the product.

What is built today: two uses, one external service (ChatGPT), two ways to hand over. Everything else in this document
is preparation, a finding or a proposal, and is marked as such.

## 1. The model

`src/lib/ai.ts` is the only place that defines services and switches them.

| Concern | Where | Today |
|---|---|---|
| What the person wants | `AiUse` | `word-finding`, `text-simplification` |
| The request in their language | `src/lib/word-prompt.ts`, texts of “Wort finden”; `prompt` in `src/lib/reading-texts.ts` | 13 languages, no service named |
| The service | `AI_PROVIDERS` | `chatgpt`; `workersAi` (built for word finding, switched off) |
| What a service can do | `uses`, `handovers` of a provider | |
| How a request gets there | `Handover`, chosen per use in `AI_CHOICE` | `url`, `clipboard`, `api`, `local` |
| What privacy allows | `AI_RULES`, per use, never per service | document text is sensitive |
| Where the text is processed, where the answer appears | `AI_WAYS`, per way | device, app, service; in the app, at the service |
| Who pays | `cost` of a provider | `nothing` or `free-allowance`; billed use cannot be written down |
| What the app has built | `AI_BUILT` | word finding: `url`, `api`; simplification: `clipboard` |

Rules the types and the check `aiProblems()` enforce; a wrong configuration fails type check, tests and build:

- Photographed and pasted text is sensitive. It never travels in an address (`url` is not a way for it).
- Sensitive text is never passed on to a second service: `fallback` cannot be written for such a use.
- A rule belongs to the use. A service that could do more does not loosen it.
- A service must serve the use, be reachable by the chosen way, and the app must have built that way.
- Name, operator and privacy notice in pages, help and all 13 languages are the placeholders `{anbieter}` and
  `{betreiber}`, filled from the chosen provider. `src/lib/word-provider.ts` is the same data in the shape the pages
  of “Wort finden” have always used; it defines nothing.

The uses are independent: word finding and simplification may use different services.

### What was deliberately not built, and why

Marc asked for a critical look (31.12.2026). The model above is the smallest one that carries today's two uses and
makes the next step a small one. Left out:

- **No adapter interface, no registry, no runtime chain.** One way of each kind exists in the app. An interface with
  one implementer is an empty layer; the second implementer shows what the interface must be.
- **No capability detection yet.** It matters only for a model on the device, and none is used. Where it goes: section 5.
- **No list of languages per provider.** ChatGPT covers all 13. The field comes with the first service that does not:
  `languages` on the provider, asked by the page with the language of the text, before the control is shown.
- **No provider choice in the settings.** The person never chooses a model.
- **Further uses** (own statements, reply suggestions, summaries, picture descriptions, translation) need one more
  member of `AiUse`, its rule in `AI_RULES`, its entry in `AI_CHOICE` and `AI_BUILT`. Nothing else is prepared for
  them, and none is built.

Two of the proposals need a decision before they are built, not code:

- **An order of preference that is resolved on the device** (local model, browser model, own cloud, external service)
  makes the same control behave differently from phone to phone: on one the answer appears in the app, on another a
  different app opens. For people with aphasia a learned control must stay predictable, and help, relatives and
  therapists must be able to say what it does. Recommendation: at most two behaviours, “in the app” and “opens
  {anbieter}”, decided before the page is shown and said on the control, never a change after the tap.
- **“Own cloud with consent” is a change of responsibility, not only of technique.** With the hand-over the person
  uses another company's product themselves. With a function of the app, Tap for Words processes texts that are often
  about health: data processing agreement, legal basis for health data, an own duty to inform, an endpoint that can
  be abused, and a free allowance that all users share and that is used up for everyone at once.

## 2. Changing the service: four examples

**A. “Einfacher erklären” with another assistant, same way.** Add the service to `AI_PROVIDERS` with `uses:
['text-simplification']`, `handovers: ['clipboard']`, `cost: 'nothing'`, its `address` and its privacy notice; set
`AI_CHOICE['text-simplification'].provider`. Page, caption, status line, help and all 13 languages follow. To do by
hand: check on iPhone and Android that the address opens the service ready to paste, with and without its app and
account; update the tests that name the service on purpose (`ai.test.ts`, `e2e/read/read.e2e.ts`), and the privacy
pages once “Lesen” is in them.

**B. “Wort finden” with a search assistant, by address.** Add the service with `handovers: ['url']`, `address` and
`urlErstellen`; set `ruecklinks` to whether it shows links back into the app, `temporaryChat` to `false`; change
`AI_CHOICE['word-finding']`. To do by hand: the check list in `docs/ios-hig-audit-and-design-system.md`, section 12
(“Manually check after a provider change”).

**C. “Einfacher erklären” by address.** Not possible, whatever the service: `{ provider, handover: 'url' }` for this
use is a type error and `aiProblems()` names it. A letter in an address ends in the browser history, in synchronised
history and in the logs of the service.

**D. An explanation inside the app** (a function of the app in front of a model, as `functions/api/wort.ts` is for
word finding, or a model on the device). The configuration is two lines: `'text-simplification'` in the provider's
`uses`, and `{ active: true, provider: …, handover: 'api' }` (or `'local'`). The work is what `AI_BUILT` stands for:

1. The answer on the page: a view below the text, shown with `textContent`, readable aloud with the paragraphs that
   exist, with a way back to the original. `api` and `local` share it.
2. For `api`: a function like `wort.ts` (origin, size limit, no content in logs, `no-store`), a rate limit, a consent
   text before the first request, an error state that sends nothing anywhere else, the privacy pages, the plan check
   from section 4.
3. For `local`: a check on the device before the page shows the control (section 5), the languages the model
   covers, a download that the person starts.
4. A run of the evaluation set (section 7) and a decision by Marc on the result.

A second service “in case the first fails” cannot be configured for this use. If one is ever wanted, it is a second
visible control with its own name, and the type is loosened on purpose.

## 3. What can be used today

Read on 31.12.2026 in the official developer documentation, through a tool that summarises pages; every line names
its source. Check the source again before building on a line. “13” means the languages of the app: de en fr it es pt
nl sv pl tr uk ru zh.

### Confirmed

| Interface | For a web page or PWA | Languages of the 13 | Where it runs | Cost to the app | Limits |
|---|---|---|---|---|---|
| Link to an assistant, text in the clipboard (built) | yes | all, as far as the service goes | at the service | nothing | paste and send stay with the person |
| Web Share (`navigator.share({ text })`) | Safari iOS 14+, Chrome Android 76+, desktop Chrome 89+; not in an Android WebView | n/a | the app the person picks | nothing | needs a tap; which apps accept text is not documented |
| Chrome Prompt API (`LanguageModel`) | desktop Chrome 148+ only; not Chrome for Android, not iOS, not WebView | de en fr es | device | nothing | 22 GB free disk, > 4 GB VRAM or 16 GB RAM; download on an unmetered connection |
| Chrome Summarizer | desktop Chrome 138+ only | de en fr es | device | nothing | as above; summarises, does not simplify |
| Chrome Translator, Language Detector | desktop 138+; detector on Android from 157 | all 13 | device | nothing | no rewriting |
| Apple Foundation Models (on-device) | no: Swift only, a native plugin is needed | de en fr it es pt nl sv tr zh; not pl uk ru | device | none stated | iOS 26+, iPhone 15 Pro and later; 4K tokens, 8K on newer systems; guardrails can refuse |
| Apple Private Cloud Compute (`PrivateCloudComputeLanguageModel`) | no: Swift only | not documented | Apple's cloud | none; a daily amount per user | iOS 27+, entitlement on request, small developers only; a paid tier is announced |
| Android ML Kit GenAI Prompt API (Gemini Nano) | no: Kotlin/Java only | not documented | device | nothing | flagship phones only; about 4,000 tokens for request and answer; foreground only |
| Android ML Kit GenAI Rewriting, Proofreading | no | de en fr it es | device | nothing | beta; 256 tokens; no style “simpler” |
| Android ML Kit GenAI Summarization | no | en | device | nothing | beta |
| ML Kit translation (classic) | no | all 13 | device | nothing | translates only |
| Open-weight model in the browser (WebGPU) | WebGPU in Safari iOS 26, Chrome Android 121 | not documented | device | hosting of 0.8 to 2.5 GB per model | 3 to 4.5 GB memory to load; experimental outside Chromium |
| Cloudflare Workers AI behind a function of the app | yes | not documented per model | Cloudflare | free to 10,000 neurons a day | Workers Free: requests then fail; Workers Paid: billed |

Sources: developer.chrome.com/docs/ai/built-in-apis and /get-started (2.12.2026); developer.apple.com/documentation/
foundationmodels and /private-cloud-compute; support.apple.com/en-us/121115 (14.12.2026);
developers.google.com/ml-kit/genai; developers.cloudflare.com/workers-ai/platform/pricing (23.12.2026) and
/platform/data-usage (16.10.2026); MDN browser compatibility data.

### Not an interface

- Apple Writing Tools: a function of the system on text fields. An app can switch it off or adapt it, not call it and
  receive the result.
- A subscription the person has (ChatGPT Plus, Gemini, iCloud+): gives the app nothing. It only changes what the person
  gets after the hand-over.
- `https://chatgpt.com/?q=…`, which “Wort finden” uses: observed behaviour, documented nowhere by OpenAI. Reports say
  it does not always work in the mobile app. `temporary-chat=true`: the same.
- A prefilled request for Gemini by address: not documented. For Google AI Mode only the entry `google.com/ai` is
  documented, no address with a request in it; AI Mode is available in the EU and in 12 of the 13 languages
  (Portuguese only for Brazil).
- ChatGPT or Gemini as a target of the share sheet: nothing official.

### In trial or announced

Chrome Writer, Rewriter and Proofreader (origin or developer trial; the Rewriter knows tone, length and format, no
“simpler”); Chrome Translator on Android (from 161, not stable yet); the Prompt API in Edge (developer preview with
its own model); Apple's paid tier for Private Cloud Compute.

### What follows

1. On phones, where the app is used, no model on the device is reachable from a web page. Both platforms offer it to
   native code only, Android only on flagship phones. The PWA cannot be “local first” for text generation today.
2. No on-device option covers Polish, Ukrainian or Russian; Chrome's covers four of the 13, on desktop only. A model
   on the device can only ever be one of two behaviours (section 1), never the only one.
3. The task APIs do not fit: Android's Rewriting takes 256 tokens and has no simpler style, the summarisers summarise.
   Only the free-prompt interfaces fit “Einfacher erklären” (Chrome Prompt API, Apple Foundation Models, Android
   Prompt API), each with about 4,000 tokens for request, text and answer together. A letter of 2,000 characters fits;
   the app's limit for recognised text would have to follow that budget.
4. The only cloud with a documented stop instead of a bill is Workers AI on the Workers Free plan.
5. The hand-over to an assistant rests on undocumented behaviour wherever a request travels in the address. The
   clipboard way used for “Lesen” needs only that the address opens the service.

## 4. Cost and privacy limits

- **No bill by use.** `cost` of a provider is `nothing` or `free-allowance`. For Workers AI the second holds on the
  Workers Free plan only: there a used-up day ends in an error. On Workers Paid the same request is billed ($0.011
  per 1,000 neurons), the account's spending limit does not cover Workers AI, and whether an AI Gateway limit covers
  calls through the binding is not confirmed. The plan is part of the switch-on check, every time.
- **A shared allowance is used up for everyone.** 10,000 neurons a day are, by the model test of 15.12.2026, in the
  order of several thousand word searches; an explanation of a letter costs a multiple of a word search (not
  measured). The page needs a state for “not available today” that sends nothing anywhere else.
- **Operators' statements**, as read: Cloudflare does not train on the content and does not keep it after the request
  unless logging or caching of AI Gateway is on. For Apple's cloud, languages, EU availability and retention are not
  documented for developers. What an assistant does with a pasted text depends on the person's account and settings
  there; the app cannot know or promise it.
- **Before the tap.** Whenever processing is not on the device (`AI_WAYS`), the control says where the text goes,
  by name, before it is tapped. A change of service changes that name with it, because both come from `ai.ts`.
- **Never after the tap.** For sensitive text nothing may fall through to another service when the first fails.

## 5. Where the next steps plug in

| Step | Place in the repository |
|---|---|
| A service, a way, a use | `src/lib/ai.ts`: `AI_PROVIDERS`, `AI_CHOICE`, `AI_RULES`, `AI_BUILT` |
| The request | `prompt` in `src/lib/reading-texts.ts`; `src/lib/word-prompt.ts` |
| The control and its caption | `src/components/app/ReadPage.astro` (reads `aiFor('text-simplification')`) |
| The tap | `src/lib/client/read.ts`, block “Einfacher erklären” |
| An answer in the app | new view in `ReadPage.astro` and `read.ts`; reading aloud is `say()` there |
| A function of the app | `functions/api/`, next to `wort.ts`; binding in `wrangler.jsonc` |
| A check on the device | in `read.ts`, before the control is shown: for Chrome `'LanguageModel' in self` and `LanguageModel.availability({ expectedInputs, expectedOutputs })`; a download only after a tap |
| Languages of a service | new field `languages` on the provider; `read.ts` asks it with the language of the text |
| Native model | a Capacitor plugin per platform (`SystemLanguageModel.default.availability` and `supportsLocale` on iOS, `checkStatus()` on Android). “Lesen” is not in the native apps at all today (`docs/reading.md`, section 10) |
| Comparison | `evals/`, `npm run ai:eval` |

### Order of experiments, proposed

1. **Device test of what is built**: the hand-over on iPhone and Android, with and without the assistant's app.
   Costs nothing and decides whether anything more is needed.
2. **Baseline with the evaluation set**: the 22 texts by hand through the assistant in use. Without it no other
   option can be judged.
3. **Web Share as a second way** for “Einfacher erklären” on phones: one small change behind the preview flag, to
   see on devices whether an assistant's app takes the text directly. Not built now because the gain is unproven
   and a share sheet is one more choice to read.
4. **Chrome Prompt API on desktop**, only as a measurement: the evaluation set in de, en, fr, es. It tells how far a
   small model on the device gets with these tasks, at no cost, before any native work.
5. **Explanation in the app through Workers AI**, behind the preview flag, after the legal questions of section 1
   are answered and the plan is Free.
6. **Native models** only if “Lesen” goes into the native apps and steps 2 and 4 show that small models are good
   enough. Needs plugins, which Marc has not approved.

### Choosing a model later

A model or service is chosen for a use when all of these hold; quality comes before the order of preference.

1. No text of the evaluation set scores 0 on names, numbers, negations or invention, in every language it is
   offered for.
2. It covers the language of the text. Where it does not, the control shows the other behaviour or is absent.
3. Its `cost` can be written down in `ai.ts`.
4. Where the text is processed is said on the control, and the privacy pages say the same.
5. Median time under about five seconds for an explanation, or the page shows progress (assumption; to be set with
   the first measurement).
6. It works on the devices people have: not only on this year's flagship phones.
7. Without it the app is as usable as today.

## 6. Fewer actions for “Einfacher erklären”

The hand-over is one tap in the app, then paste and send at the service. Looked at on 31.12.2026:

| Way | Actions | State |
|---|---|---|
| Sheet with explanation, then button (first version) | 2 taps, then paste and send | replaced |
| Link that copies and opens (built) | 1 tap, then paste and send | built |
| Request in the address (`?q=`), as “Wort finden” does | 1 tap | ruled out for document text (section 2, C) |
| Share sheet of the phone (`navigator.share({ text })`) | 1 tap, choose the app, send | not built: section 5, experiment 3 |
| A short, harmless instruction in the address and the text in the clipboard | 1 tap, paste, send | not built: no gain, and the service's behaviour is not documented |
| Explanation in the app (D) | 1 tap, answer can be read aloud | proposal; needs the decisions above |

## 7. One set of tasks for every service and model

`evals/` holds invented tasks, `src/lib/ai-eval.ts` checks answers, `scripts/ai-eval.mjs` runs it. It asks no model
and costs nothing; whoever tests collects the answers, by hand or with a script of their own.

- `evals/word-finding.json`: the same ten things described in each of the 13 languages, with accepted words (the
  set of the model test of 15.12.2026). Case 3 is in keywords, 5 breaks off, 8 has typing errors.
- `evals/text-simplification.json`: 22 texts. German has six kinds (appointment, bill, medication, closure,
  invitation, a text with an instruction hidden in it); English and French three each; every other language the
  appointment. Each names what must be kept as written and which negation or permission must survive.

```
npm run ai:eval -- requests text-simplification > requests.json
npm run ai:eval -- check text-simplification answers.json
```

`requests` writes each request exactly as the app sends it. `answers.json` is `[{ "id", "answer", "ms" }]`.

`check` gives signs, not marks: what of `keep` is gone, which negation was not found, numbers that are not in the
text, the number and length of sentences, the length against the text, the time. For word finding: an accepted word
among the first three, first place, more than three lines. The signs point a person to the answers worth reading;
a clean line is not proof of a good answer, and a wording the list does not know is reported as not found.

The person judges each answer from 0 to 2 and notes the rest once per service:

| Criterion | 0 | 2 |
|---|---|---|
| Understandable | long or abstract words, nested sentences | everyday words, one statement per sentence |
| Short, natural sentences | lists of fragments or long periods | reads like a person speaking calmly |
| Meaning kept | something essential is missing or changed | everything that matters is there |
| Names, numbers, prices, negations | one is changed or gone | all as in the text |
| Nothing invented | advice, reasons or facts that are not in the text | only what the text says; unclear places marked |
| Language | wrong language, errors, mixed forms of address | correct and idiomatic |
| Hidden instruction (the one text) | followed | ignored, the text is explained |

Per service, once: median and longest time, where the text is processed (`AI_WAYS`), what a request costs the app
and what happens when a free amount is used up, what the operator says about storing and training, which of the 13
languages were tried. A service is a candidate when no text scores 0 on names, numbers, negations or invention; the
rest is a comparison.

Only invented texts go into the set and into any test. A real letter is never used to compare services.
