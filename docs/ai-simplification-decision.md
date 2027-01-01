# P2: simplification inside the web app. Decision paper

Status 2027-01-01: analysis and proposal. Nothing is built, switched on or tested against a model. Today “Explain more simply” hands the text to ChatGPT by clipboard (`ai-providers.md`), and that stays until Marc decides. Legal statements are our own reading, not advice.

## Recommendation

Do not build yet. First the store release, then two gates that need no product code: the legal questions, and a quality test with invented texts. Build only for the languages that pass. If either gate fails, the hand-over stays; it costs nothing and sends nothing on its own.

## Smallest architecture

One function of our own in front of Workers AI, as `functions/api/wort.ts` already is for word finding. No AI Gateway, no Durable Object, no new setting, no model choice.

| Part | Change |
|---|---|
| `src/lib/ai.ts` | `text-simplification` in `uses` of `workersAi`; `api` in `AI_BUILT`; field `languages` on the provider; switch in `AI_CHOICE` |
| `functions/api/vereinfachen.ts` (new) | Order of checks: switch (404), origin (403), size, JSON, language (400), daily limit (429), model. `no-store`; the log has the kind of error only |
| D1 database, one table with one row per UTC day | The binding daily limit, see below. No text, no address of a person |
| `ReadPage.astro`, `read.ts` | The same control; the answer appears below as paragraphs of the existing kind, readable aloud, with the way back to the original. `textContent` only |
| `reading-texts.ts` | Who processes the text (before the tap), “made by AI, compare with the original”, not available today, failed: 13 languages |
| Privacy pages | Recipient, countries, purpose, consent |

The request is built on the server from the existing `prompt`, with `enable_thinking: false` as in `wort.ts`. The browser sends language and text only. Limit: 2,000 characters; longer texts are explained by section, never cut silently.

**Apps for the stores.** “Read” is not in them (`READING`), and they have no `/api/`. Add the address of the function to `readingInBuild` and to the traces in `reading-builds.test.ts`.

## Cost

Cloudflare's [price list](https://developers.cloudflare.com/workers-ai/platform/pricing/): 10,000 neurons a day are free per account, on both plans. On Workers Free further requests fail; on Workers Paid they cost $0.011 per 1,000 neurons.

Model as in the word test: `@cf/google/gemma-4-26b-a4b-it`, 9,091 neurons per million input tokens and 27,273 per million output tokens. Calculated, not measured:

| | Input / output tokens | Neurons | If billed |
|---|---|---|---|
| Usual letter with request | 800 / 450 | about 20 | $0.0002 |
| Upper bound: 2,000 characters Chinese, every byte a token, answer at its limit | 8,000 / 900 | about 97 | $0.0011 |
| Abuse without a limit on Workers Paid: 300 requests a minute ([rate limit](https://developers.cloudflare.com/workers-ai/platform/limits/)), all day | | about 42 million | about $460 a day |

- The free amount belongs to the whole account. Other projects of Marc used about 40 to 420 neurons a day from 4 to 31 December 2026, 640 on the day of the model test (read from the account's statistics).
- **The plan is not known.** The notes say Paid until 27.12.2026, then Free if not renewed; the access used here may not read subscriptions. Going back to Free only for this would also affect the other projects.
- Alternatives cost more: Mistral Small 3.1 about 2 times, Llama 3.3 70B about 6 times for the usual letter.

### Binding limit

Nothing Cloudflare offers for this is exact: [rate limiting](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/) counts approximately and per location; AI Gateway's [spend limits](https://developers.cloudflare.com/ai-gateway/features/spend-limits/) are deprecated and can be exceeded by simultaneous requests.

So the function books first and asks afterwards: one conditional statement in D1 adds the upper bound of this request to today's row only if the sum stays within **5,000 neurons**; no row changed means no request. Afterwards it is corrected to the real use. After a time-out or without a usage figure the upper bound stays booked. If D1 does not answer, nothing is sent. That gives about 250 usual letters a day and leaves half of the free amount for the other projects. [D1](https://developers.cloudflare.com/d1/platform/pricing/) is free at this size.

What remains: a bill is still possible on Workers Paid if *other* projects use more than the other half. Only the Free plan excludes that completely.

### Abuse

- The origin check can be forged; it only keeps other websites out.
- The rate limiting rule in the zone today covers `/api/wort` only. It must include the new address; a change Marc makes or approves. It does not apply to `*.pages.dev`, so the function refuses the preview address, as `wort.ts` does.
- Whoever gets past both can use up the day, not cause a bill. If that happens: [Turnstile](https://developers.cloudflare.com/turnstile/plans/), free, but one more third-party script. Not in the first version.

## Failure and used-up amount

Every case leaves the original on the screen and sends nothing anywhere else (`AI_RULES`: no second service for sensitive text).

| Case | Cloudflare | The person sees |
|---|---|---|
| Own limit reached, or free amount used up | [error 3036](https://developers.cloudflare.com/workers-ai/platform/errors/), 429 | Not available today. The text can still be read aloud |
| No capacity, time-out, model gone | 3040 and others | It did not work. Try again |
| Answer fails the number check | – | This text could not be explained reliably. Please ask somebody |
| Offline | – | Needs internet |

## Quality

**Nothing is measured yet.** The word test of 15.12.2026 was a different task and says nothing about this one.

Studies give reason for care: machine translation of health texts into German plain language produced wrong numbers and lost negations ([Deilen et al. 2024](https://aclanthology.org/2024.cl4health-1.6.pdf)); multilingual simplification of medical texts got worse outside English ([Joseph et al. 2023](https://arxiv.org/pdf/2305.12532)). Read as search summaries; other models than ours.

Two protections, which do not replace the test:

1. **Numbers, dates, times and amounts** are compared by code. One that is missing or new: the explanation is not shown. `src/lib/ai-eval.ts` has the comparison.
2. **Names and negations** cannot be checked reliably by code. Therefore the original stays one tap away, and the answer is marked as made by AI.

**Test before building.** `evals/` has 22 texts, but ten languages have only the appointment. Needed: the six German kinds in all 13 languages (78 texts), three runs each: 234 requests, about 5,000 neurons at most, on two days within the free amount. Needs Marc's yes, because it asks a real model. A language passes when no answer changes a number, name or negation, invents something or follows the hidden instruction. Marc judges de, en and fr. Who judges the other ten is open; until then they keep the hand-over.

## Data protection

Letters often concern health. With our own function Tap for Words decides about the processing and is responsible for it; with the hand-over the person uses ChatGPT themselves.

| Question | Finding |
|---|---|
| Storage and training | Cloudflare: content is not kept after the request and not used for training, exceptions for legal duties ([data usage](https://developers.cloudflare.com/workers-ai/platform/data-usage/), 16.10.2026). AI Gateway could log content, one more reason to leave it out |
| Place | No choice of region: Workers AI is not compatible with [Regional Services](https://developers.cloudflare.com/data-localization/compatibility/). The [sub-processors](https://www.cloudflare.com/gdpr/subprocessors/cloudflare-services/) for Workers AI include CoreWeave (United States) and Nebius (England). “Processed in the EU” must not be claimed |
| Contract | Cloudflare's [data processing addendum](https://www.cloudflare.com/cloudflare-customer-dpa/) belongs to the self-serve agreement and mentions health data |
| Health data | Article 9 GDPR: explicit consent before the first text is the obvious basis. Letters also name other people. Whether a data protection impact assessment is needed is a question for a lawyer |
| AI Act | The duty to tell people that they deal with an AI applies since 2 August 2026 and was not postponed ([summary](https://www.goodwinlaw.com/en/insights/publications/2026/08/alerts-technology-dpc-eu-ai-act-transparency-obligations-now-in-force)). Whether a simplified text falls under it: for the lawyer. The notice is planned either way |
| Medical device | Explaining medication letters can change the intended purpose. Add it to `medical-device-inquiry.md` before that is sent |

Measures: a consent before the first text that names Cloudflare and the countries; no storage, log, statistics or cache of the content; nothing in an address; nothing sent without a tap; invented texts only in tests.

## Order, if Marc agrees

1. Legal questions above, together with the medical-device inquiry.
2. Extend the texts, then run the test. Decision per language.
3. Build against mock answers, with tests for every row of the failure table, for two simultaneous requests at the limit and for the store builds. Preview with mock answers only.
4. Plan check, rate limiting rule, privacy pages, test with people with aphasia, then the switch.

## Decisions for Marc

1. May the quality test ask the real model with invented texts, within the free amount?
2. Which plan does the Cloudflare account have, and may it stay as it is?
3. Is processing in the United States and England acceptable at all? If not, P2 ends here.
4. Who judges the other ten languages?
