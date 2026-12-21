# Wallet evaluation (discovery, 17.12.2026)

Status: discovery only. Nothing is integrated into the app. Prototype with fictitious data: `experiments/wallet/prototype.mjs` (unsigned payloads; no accounts, keys or services).

## Findings

**Apple generic pass issued by the app**
- Needs a Pass Type ID, certificate and PKCS#7 signature over `manifest.json`; Apple Developer Program 99 USD per year. The private key cannot ship in a static PWA, so a signing endpoint is required. ([Building a pass](https://developer.apple.com/documentation/walletpasses/building-a-pass))
- Inference, not a documented Apple pattern: the manifest holds only file hashes, so a server could sign without receiving the text. It would then sign anything blindly under our certificate (abuse and revocation risk).
- No web service needed unless updates are pushed. An expired certificate leaves installed passes working; revocation breaks them.
- Access on a locked iPhone depends on the user's setting for Wallet. App Review 3.2.1(iv) restricts Wallet use cases; it is written for apps.

**Google generic pass**
- Health data is sensitive and needs Google's explicit permission and the Generic Private Pass, with identity checks ([policy](https://payments.developers.google.com/terms/aup), [private pass](https://developers.google.com/wallet/generic-private-pass)).
- Signed with a service account key (server required); the content travels to Google and is stored in the user's Google account. The issuer account starts in demo mode.

**Cards the user creates themselves**
- Current iPhone guides describe creating a card manually in Wallet ([Apple](https://support.apple.com/de-de/guide/iphone/el8l5r9jnhyv/ios)); Google Wallet offers a generic photo pass ([Google](https://support.google.com/wallet/answer/12060038?hl=de)). No developer account or backend. Untested on our side.

Not verified for either platform: an official offline guarantee, and lock-screen behaviour of Google generic passes.

## Decision matrix

| | Apple, issued by app | Google, issued by app | Created by the user |
|---|---|---|---|
| Feasibility | Possible, policy uncertain | Needs Google approval | iPhone documented, Google to test |
| Benefit over lock-screen image | Small | Smaller, may require authentication | Small |
| Implementation | Medium | High | Low (instructions only) |
| Operation | Certificate renewal, endpoint | Key, endpoint, policy | Keep instructions current |
| Cost | 99 USD per year plus endpoint | No fee found, endpoint | None |
| Privacy | Acceptable only with hash-only signing | Data goes to Google | No app server; platform sync terms apply |
| Dependencies | Apple certificate and rules | Google approval | OS version and vendor UI |

## Recommendation

Do not build app-issued passes: they need a signing service and add policy risk for little gain. Keep the lock-screen image and the emergency-information text. A short guide for creating the card yourself in Wallet is worth considering after a test on a real iPhone and Android phone (including locked and offline).

## Emergency information

- iPhone Medical ID: showing it when locked is documented ([Apple](https://support.apple.com/de-de/105072)). The free-text field for notes was not named on the official pages read; check on a device.
- Google Pixel: no free-text note field is documented ([Google](https://support.google.com/android/answer/9319337?hl=de)); lock-screen text is the documented alternative.
- Samsung: medical information can be shown from the lock screen ([Samsung](https://www.samsung.com/de/support/mobile-devices/wie-zeige-ich-informationen-auf-meinem-sperrbildschirm-an/)); individual fields are not listed.
