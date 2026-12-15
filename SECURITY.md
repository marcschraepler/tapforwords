# Security Policy

Tap for Words is a web app. Only the **latest released version** (see [Releases](../../releases)) receives security fixes; the live site always runs the latest version.

## Reporting a vulnerability

Please do **not** open a public issue for security problems.

- Preferred: use GitHub's private vulnerability reporting (**Security** tab → **Report a vulnerability**).
- Alternatively, write to **contact@tapforwords.app** with "Security" in the subject.

Please include what you found, how to reproduce it and which version or page is affected. We aim to confirm receipt within 7 days and to tell you what happens next. Fixes ship as a patch release and are named in the [changelog](CHANGELOG.md) once users are protected.

## Scope

In scope: the app and website at tapforwords.app, the server function behind the contact form (`functions/`) and this repository's build and release workflows.

Good to know: the app has no accounts. Users' own phrases, photos, aphasia card and settings are stored only on their device, not on a server.
