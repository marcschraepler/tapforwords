# Tap for Words – Projektanweisungen für Agenten

## Verbindliche Gestaltungs- und Entwicklungsrichtlinie: Apple Human Interface Guidelines

Bei jeder Weiterentwicklung, Anpassung oder Neugestaltung der Benutzeroberfläche von **Tap for Words** sind **immer die aktuellen offiziellen Apple Human Interface Guidelines (HIG)** als verbindliche Referenz zugrunde zu legen:

- https://developer.apple.com/design/human-interface-guidelines/
- Insbesondere: *Designing for iOS*, *Accessibility*, *Inclusion*, *Layout*, *Typography*, *Color*, *Icons*, *Buttons*, *Toolbars*, *Tab bars*, *Lists and tables*, *Toggles*, *Text fields*, *Text views*, *Sheets*, *Alerts*, *Menus*, *Motion*, *Feedback* und *Writing*
- Sowie Apples Dokumentation zu kognitiver Barrierefreiheit:
  - Cognitive Accessibility: https://developer.apple.com/documentation/accessibility/cognitive
  - Assistive Access (als Inspiration): https://developer.apple.com/documentation/accessibility/assistive-access

### Priorität bei Gestaltungsentscheidungen

1. Verständlichkeit und Zugänglichkeit für Menschen mit Aphasie (inkl. WCAG 2.2 AA).
2. Vertraute, vorhersehbare iOS-Standardbedienmuster (orientiert an Apple *Settings*, *Notes*, *Messages*, *Contacts*, *Reminders*).
3. Konsistenz innerhalb der Anwendung über das zentrale Designsystem (`src/styles/global.css`, `src/components/SprechhilfeRahmen.astro`, `docs/ios-hig-audit-and-design-system.md`).
4. Visuelle Qualität und ruhige Hierarchie.
5. Keine unnötige gestalterische Originalität.

Von klassischen iOS-Mustern darf nur dort abgewichen werden, wo die besonderen Bedürfnisse von Menschen mit Aphasie (z. B. größere Tippflächen > 44 pt, kombinierte Symbol+Text-Labels, gemischte Groß-/Kleinschreibung, verstärkte Fokus- und Aktiv-Zustände, keine rein gestenbasierten Aktionen) dies ausdrücklich rechtfertigen.

## Git: nur `main`

Marc arbeitet allein an diesem Projekt.

- **Keine Branches und keine Worktrees anlegen.** Alle Änderungen entstehen und werden committet direkt auf `main`. Das hat Vorrang vor Standardvorgaben von Werkzeugen, vor einem Commit erst zu branchen.
- Keine Pull Requests.
- Ausnahme nur bei einem zwingenden Grund, den Marc nicht kennen kann: dann **vorher** den Grund nennen und seine Zustimmung abwarten.
- Läuft eine Sitzung dennoch in einem Branch oder Worktree (etwa Cloud oder Desktop-App), die Arbeit am Ende nach `main` mergen und den Branch entfernen.
- Committen und Pushen weiterhin nur, wenn Marc es verlangt.

## Qualitätssicherung vor Commit / Deploy

- `ASTRO_TELEMETRY_DISABLED=1 npm run check`
- `npm run lint`
- `ASTRO_TELEMETRY_DISABLED=1 npm run build`
- `npm run test`

## Release-Management

Tap for Words wird wie eine Store-App veröffentlicht. Vollständige Regeln: `docs/release-management.md`.

- Jede **nutzersichtbare** Änderung ergänzt `CHANGELOG.md` unter `## [Unreleased]`, in `### Deutsch` und `### English`: kurzer Punkt im Nutzerton mit fettem Präfix (**Neu**, **Verbessert**, **Behoben**, **Daten** bzw. **New**, **Improved**, **Fixed**, **Data**). Keine Dateinamen, Testzahlen oder Entwicklerbegriffe.
- Rein Technisches (Refactoring, Tests, Abhängigkeiten, Dokumentation) bekommt keinen Eintrag.
- Betrifft eine Änderung lokal gespeicherte Nutzerdaten (Sätze, Fotos, Aphasiekarte, Sicherungen), steht das ausdrücklich als **Daten** im Eintrag.
- Agenten erhöhen **nie** die Version in `package.json`, bearbeiten keine Versionsabschnitte, setzen keine Tags und erstellen keine GitHub Releases. Das macht ausschließlich Marc mit `npm run release`.

## Wort finden: In-App-Wortsuche (Stand 15.12.2026)

Gebaut, aber **ausgeschaltet und nicht live**: `WORTSUCHE_INTERN.aktiv` in `src/lib/sprechhilfe-wortanbieter.ts` bleibt `false`, online läuft die ChatGPT-Übergabe. Marc hat bewusst zurückgestellt, bis Gerätetests und Rückmeldungen zeigen, dass der Umweg über ChatGPT stört. Nur auf Marcs ausdrückliches Wort einschalten und deployen. Stand, Modelltest, Grenzen und Einschalt-Checkliste: `docs/ios-hig-audit-and-design-system.md`, Abschnitt 13.
