# Release-Management

Tap for Words wird wie eine Store-App veröffentlicht: Eine Version ist ein bewusst geschnürtes, nutzerverständliches Paket. Einzelne Commits sind keine Releases.

## Ebenen

| Ebene | Wer | Sichtbar |
|---|---|---|
| Commit | Agent oder Marc | intern |
| Eintrag unter `[Unreleased]` in `CHANGELOG.md` | Agent, pro nutzersichtbarer Änderung | intern bis zum Release |
| Release (`v1.2.0`) | nur Marc | öffentlich (GitHub Release) |

Faustregel: Findet sich kein Satz, den eine Nutzerin oder ein Angehöriger versteht und der sie interessiert, ist es kein Release. Rein Technisches (Refactoring, Tests, Abhängigkeiten) läuft ohne eigenen Eintrag mit.

## Versionsschema (SemVer)

- **MAJOR (`2.0.0`):** Umbau, der lokal gespeicherte Nutzerdaten (Sätze, Fotos, Aphasiekarte, Sicherungen) betreffen könnte, oder eine Neuausrichtung.
- **MINOR (`1.1.0`):** neue Funktion oder neue Sprache.
- **PATCH (`1.0.1`):** Fehlerbehebung, Textkorrektur, Übersetzung.
- **Vorabversion (`1.1.0-rc.1`):** Release Candidate; erscheint als GitHub Pre-Release.

Takt: Minor-Releases alle 1 bis 3 Wochen, Patch-Releases bei Bedarf.

## Changelog schreiben

`CHANGELOG.md` folgt *Keep a Changelog*. Jede Version steht auf Deutsch (`### Deutsch`) und Englisch (`### English`). Einträge sind kurze Aufzählungspunkte im Nutzerton, mit fettem Präfix:

- Deutsch: **Neu**, **Verbessert**, **Behoben**, **Daten** (Migration oder Sicherung betroffen)
- English: **New**, **Improved**, **Fixed**, **Data**

Keine Dateinamen, keine Testzahlen, keine Entwicklerbegriffe. Entwicklungsdetails gehören in Commit und Pull Request.

## Release schneiden (nur Marc)

1. `main` ist aktuell, sauber und grün; `[Unreleased]` ist gefüllt und gegengelesen.
2. Probelauf: `npm run release -- minor --dry-run`
3. Release: `npm run release -- minor` (oder `patch`, `major`, `1.1.0-rc.1`)
   - erhöht die Version in `package.json` und `package-lock.json`,
   - verschiebt `[Unreleased]` in den neuen Versionsabschnitt mit Datum und Vergleichslinks,
   - führt auf diesem Stand check, lint, build und test aus (`--skip-checks` überspringt das); schlägt ein Gate fehl, werden Version und Changelog zurückgesetzt,
   - committet „Release vX.Y.Z“ und setzt den Tag `vX.Y.Z`.
4. Veröffentlichen: `git push origin main vX.Y.Z`
5. Der Workflow `.github/workflows/release.yml` prüft Tag gegen `package.json`, führt die Qualitäts-Gates aus und erstellt das GitHub Release mit den Notizen aus dem Changelog.

Vorabversionen verändern das Changelog nicht; ihre Notizen stammen aus `[Unreleased]`.

## Erstes Release

`package.json` steht bereits auf `1.0.0`, `[Unreleased]` enthält die Notizen der Erstveröffentlichung. Einmalig: `npm run release -- 1.0.0`. Vorher klären: Lizenz (siehe unten).

## Prüfung vor dem Release

`.github/workflows/ci.yml` führt check, lint, build und test für jeden Pull Request und jeden Push auf `main` aus. Ein Release soll nur von einem `main` mit grüner CI geschnitten werden. Empfohlen: in den Repository-Einstellungen den Merge in `main` an diese Prüfung („Gates“) binden.

## Offen

- **Lizenz:** Ohne Lizenzdatei gilt „alle Rechte vorbehalten“. Die Wahl ist offen (GPL-3.0 wurde erwogen; Abhängigkeiten wie espeak-ng sind zu prüfen). Vor dem ersten öffentlichen Release entscheiden.
- **Produktion nur aus Tags:** Cloudflare Pages deployt derzeit unabhängig von Releases. Eine Kopplung (Produktion erst bei Release-Tag, `main` nur als Vorschau) ist als zweiter Schritt vorgesehen.
