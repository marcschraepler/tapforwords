# Android signing

Tap for Words (`app.tapforwords`) uses Google Play App Signing with a separate upload key.

## Two keys

| | Upload key | App signing key |
| --- | --- | --- |
| Signs | the app bundle sent to Play | the APKs installed on devices |
| Held by | Marc | Google; never on this computer |
| If lost or exposed | reset in the Play Console | Google's responsibility |
| Fingerprint from | `scripts/android-signing.sh fingerprint` | Play Console, app signing page |

`assetlinks.json` needs the fingerprints of the **app signing key** (see `native-apps.md`, “Return links”). The upload key fingerprint does not verify app links of an installation from Play. When creating the app, let Google generate the app signing key and do not use the upload key for it.

## Where things are

| What | Where |
| --- | --- |
| Keystore (PKCS12, RSA 4096, alias `upload`) | `~/.tapforwords/signing/upload-keystore.p12` |
| Public certificate | `upload-certificate.pem` next to it |
| Password | macOS Keychain, service `app.tapforwords.upload-key` |

Nothing of this belongs in the repository.

## Create once

Run in Terminal on the Mac itself, not over SSH (the Keychain is locked there):

```bash
scripts/android-signing.sh create
```

## Signed release build

```bash
scripts/android-signing.sh run npm run native:release:android
```

The script sets `TFW_KEYSTORE`, `TFW_KEYSTORE_PASSWORD`, `TFW_KEY_ALIAS` and `TFW_KEY_PASSWORD` for that one command; variables already set take precedence. Nothing is uploaded. The command compares the signer with `upload-certificate.pem`, checks the bundle and keeps a copy in `~/.tapforwords/releases/`; upload that copy. Details: `native-apps.md`, “Releases”.

## Backup

Directly after creating the key, keep two copies outside this Mac and the repository:

1. Password manager: one entry with the password, the alias, the keystore file and the certificate as attachments.
2. An encrypted offline medium with the keystore file and the certificate.

A Time Machine backup made after creating the key contains the keystore file too, but does not replace these two copies.

## Restore

Copy the keystore file back to the path above, then store the password again (it prompts twice):

```bash
security add-generic-password -a "$USER" -s app.tapforwords.upload-key -w
```

`scripts/android-signing.sh fingerprint` must show the same value as the Play Console lists for the upload key.

## Lost or exposed key

The account owner requests an upload key reset in the Play Console (app signing page). Move the old keystore aside, remove the Keychain entry (`security delete-generic-password -s app.tapforwords.upload-key`), run `create` again and upload the new `upload-certificate.pem`. The app signing key and installed apps stay unchanged.
