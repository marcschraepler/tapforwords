# Implementierungsplan: Tap for Words – konsequente Vereinfachung der Einstellungen

**Status:** Geplant (Übergabe an Implementierungsagenten nach Freigabe durch Marc)  
**Planungsdatum:** 09.12.2026  
**Geprüfter Repository-Stand:** `main` @ Commit `314ed9c` (`Pages Function /api/kontakt auf Cloudflare Email Sending REST API umstellen`)  
**Lokaler Repository-Pfad:** `/Users/marc/Developer/tapforwords`  
**Ziel-Domain:** `https://tapforwords.app/` (FR: `https://tapforwords.app/fr/`, EN: `https://tapforwords.app/en/`)  
**Hinweis:** Dieses Dokument ist eine eigenständige, vollständig ausführbare Arbeitsgrundlage. Der Implementierungsagent benötigt weder den vorangegangenen Chatverlauf noch eine erneute Recherche der Notion-Seiten.

---

## A. Executive Summary für Marc

Tap for Words steht als eigenständige, mehrsprachige Web-App (`tapforwords.app`, 9 Sprachfassungen, Cloudflare Pages + `/api/kontakt`) bereits stabil. Der Einstellungsbereich enthält jedoch noch neun sichtbare Haupteinträge, technische Stimmennamen, drei prominente Tempostufen, permanente Verschiebegriffe, eine vierstufige Aphasiekarten-Bearbeitung sowie technische Lizenzdetails direkt in der In-App-Infoseite.

Dieser Plan beschreibt eine **funktionale Vereinfachung ohne Redesign** und ohne Daten- oder Funktionsverlust:

1. **Haupteinstellungen von 9 auf 5 Einträge reduziert:** `Kacheln ändern`, `Aphasiekarte anpassen`, `Stimme`, `Kacheln oder Liste` (Hauptgruppe) sowie `Hilfe und Informationen` (zweite Gruppe).
2. **Neuer zentraler Hilfebereich (`Hilfe und Informationen`):** Bündelt `Hilfe zur Bedienung`, `Zum Startbildschirm hinzufügen`, `Kein Ton zu hören?` sowie `Meine Daten sichern`, `Rückmeldung geben` und `Über Tap for Words`. Alle bestehenden Direktlinks bleiben gültig.
3. **Stimme deutlich vereinfacht:** Nur noch `Männlich` / `Weiblich`, `Stimme anhören`, Schalter `Langsamer sprechen` (0,85 ↔ 0,75) und `Kein Ton zu hören?`. Weitere Gerätestimmen und Offline-Stimmendownload bleiben kontextbezogen über `Kein Ton zu hören?` erreichbar. Bestehende `schneller`-Werte (1,0) werden **nicht** stillschweigend überschrieben.
4. **Kacheln ändern beruhigt:** Verschiebegriffe, Sortierhinweis und Pfeile erscheinen erst nach Antippen von `Reihenfolge ändern`; redundantes „Sichtbar“ entfällt bei aktiven Kacheln; untere Navigation (`Start` / `Schreiben`) wird während der Bearbeitung ausgeblendet; `Fertig` führt vorhersehbar zum tatsächlichen Ausgangspunkt zurück.
5. **Aphasiekarte auf 3 Abschnitte verdichtet:** `Was mir beim Gespräch hilft`, `Über mich` (Erster Satz + Was mir schwerfällt) und `Name und Kontakt`. Datenmodell und bestehende Karten bleiben unverändert.
6. **Datensicherung, Rückmeldung, Hilfe & Über verschlankt:** `Meine Daten sichern` zeigt nur noch Sichern, Laden und (nur bei eigenen Inhalten) Löschen; Rückmeldung blendet optionale Text-/E-Mail-Felder bei Bedarf ein; `Über Tap for Words` lagert technische Stimmen- und Lizenzhinweise auf eine eigene In-App-Unterseite aus.
7. **Zusätzliche P0-Funde für die heutige Weitergabe nach Québec direkt mitgelöst:**
   - **180 von 382 Tests wurden still übersprungen**, weil ihre `skipIf`-Pfade noch `dist/sprechhilfe/index.html` statt `dist/index.html` suchten.
   - **Regionale `fr-CA`-Stimmenpriorisierung:** Derzeit priorisiert `VORRANG.fr` nur `['fr-ch', 'fr-fr']` ohne `navigator.languages`. Neu wird eine im Browser aktive regionale Variante (z. B. `fr-CA`) automatisch bevorzugt, ohne neue Einstellungsoption.
   - **Toter Link in `src/pages/datenschutz.astro`:** `/rueckmeldung/` (404) wird auf `/hilfe/rueckmeldung/` korrigiert.
   - **Fehlende `Cache-Control: no-cache`-Header** für `/es/sw.js`, `/pt/sw.js`, `/nl/sw.js`, `/pl/sw.js` in `public/_headers`.
   - **Korrekte Herkunfts- und Sprachhinweise:** Ungeklärte Gemeinnützigkeitsbehauptungen („gemeinnützigen“, „non-profit“, „à but non lucratif“) sowie falsche Sprachhinweise („en allemand“ / „in German“ auf `/en/privacy/`) werden in `sprechhilfe-ueber.ts` bereinigt.

---

## B. Verifizierter Ausgangszustand (Stand 09.12.2026)

### 1. Repository & Git-Stand

- **Pfad:** `/Users/marc/Developer/tapforwords`
- **Branch:** `main` (synchron mit `origin/main`)
- **HEAD Commit:** `314ed9c` (`Pages Function /api/kontakt auf Cloudflare Email Sending REST API umstellen`)
- **Letzte Commits:**
  - `314ed9c` Pages Function `/api/kontakt` auf Cloudflare Email Sending REST API umstellen
  - `8af4c06` Eigenes Kontaktformular und Cloudflare Email Sending (`/api/kontakt`) eingerichtet
  - `8ccb77d` Impressum (DE/EN) auf `noindex` setzen
  - `5cf7ad3` Impressum und Datenschutz für Tap for Words (DE/EN) angelegt und intern verlinkt
  - `7850c76` Tap for Words: Brand & UI Styleguide, 9 Sprachen, Desktop-Produktwelt, Umami & OG-Assets
- **Projektanweisungen im Repo:** Keine `AGENTS.md`, `CLAUDE.md`, `README.md` oder `CHANGELOG.md` vorhanden. `docs/` enthält aktuell nur `docs/Speech Bubble Tap Icon.png`. Dieser Plan wird daher unter `docs/settings-simplification-implementation-plan.md` abgelegt.
- **Arbeitsbaum:** Sauber (keine uncommitteten Änderungen).
- **Build & Stack:** Astro 7.4.7 (`output: 'static'`, `trailingSlash: 'always'`, `site: 'https://tapforwords.app'`), Tailwind CSS 4.3.2, TypeScript 6.0.3, Vitest 5.0.3, ESLint 10.8.1, Cloudflare Pages (`wrangler.jsonc`, `pages_build_output_dir: "./dist"`). **Kein** Astro `ClientRouter` (volle Seitennavigation für verlässlichen Service Worker).

### 2. Verifizierter Bestand der 9 Sprachfassungen

Alle 9 Sprachen sind in `src/lib/sprechhilfe-basen.ts`, `src/lib/sprechhilfe.ts`, `src/lib/sprechhilfe-texte/*.ts`, `src/lib/sprechhilfe-welt.ts` und `src/lib/sprechhilfe-ueber.ts` angelegt:

| Code | Sprache | Basis-URL | Über-Seite | Forschung & Erprobung | Rechtliches (Datenschutz / Impressum) | Mitgelieferte Stimmen (`sprechhilfe-stimmen.json`) | Sprachstatus |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `de` | Deutsch | `/` | `/ueber-die-sprechhilfe/` | `/sprechhilfe-hintergrund/` | `/datenschutz/`, `/impressum/` | Kerstin (w), Thorsten (m) – Piper, ladbar | Muttersprachlich (Marc) |
| `en` | English | `/en/` | `/en/about-the-communication-aid/` | `/en/communication-aid-background/` | `/en/privacy/`, `/en/legal-notice/` | Cori (w), Northern English (m) – Piper, ladbar | Geprüft |
| `fr` | Français | `/fr/` | `/fr/a-propos-aide-a-la-communication/` | `/fr/aide-a-la-communication-contexte/` | Fallback `/en/privacy/`, `/en/legal-notice/` | SIWIS (w), Pierre (m) – Piper, ladbar | Muttersprachlich (Marc); **Québec-Priorität** |
| `it` | Italiano | `/it/` | `/it/informazioni-aiuto-alla-comunicazione/` | Fallback EN (`/en/communication-aid-background/`) | Fallback EN | Paola (w, Piper ladbar), Nicola (m, Kokoro fest) | Testfassung ohne muttersprachliche Prüfung |
| `sv` | Svenska | `/sv/` | `/sv/om-samtalsstod/` | Fallback EN | Fallback EN | Alma (w), NST (m) – Piper, ladbar | Testfassung ohne muttersprachliche Prüfung |
| `es` | Español | `/es/` | `/es/sobre-ayuda-para-hablar/` | Fallback EN | Fallback EN | Keine gebündelten Stimmen (nur Gerätestimmen) | Neu; muttersprachliche Prüfung offen |
| `pt` | Português | `/pt/` | `/pt/sobre-ajuda-para-falar/` | Fallback EN | Fallback EN | Keine gebündelten Stimmen (nur Gerätestimmen) | Neu (pt-BR); muttersprachliche Prüfung offen |
| `nl` | Nederlands | `/nl/` | `/nl/over-praathulp/` | Fallback EN | Fallback EN | Keine gebündelten Stimmen (nur Gerätestimmen) | Neu; muttersprachliche Prüfung offen |
| `pl` | Polski | `/pl/` | `/pl/o-pomocy-w-mowieniu/` | Fallback EN | Fallback EN | Keine gebündelten Stimmen (nur Gerätestimmen) | Neu; muttersprachliche Prüfung offen |

### 3. Verifizierte Baseline-Prüfläufe (09.12.2026)

- `ASTRO_TELEMETRY_DISABLED=1 npm run check` → 0 Fehler, 0 Warnungen, 1 Hint (`document.execCommand` in `sprechhilfe.ts:318`). *(Ohne `ASTRO_TELEMETRY_DISABLED=1` kann Astro in Sandbox-Umgebungen beim Schreiben in `~/Library/Preferences/astro` abbrechen.)*
- `npm run lint` → 0 Fehler.
- `npm run test` → 11 Testdateien, **202 bestanden, 180 übersprungen (382 gesamt)**.
  - **Ursache der 180 übersprungenen Tests (P0-Fund):** In `sprechhilfe.test.ts:483,678`, `sprechhilfe-bedienung.test.ts:21,258,348,410`, `sprechhilfe-ordnung.test.ts:87,171` und `sprechhilfe-stopp.test.ts:19` prüfen `existsSync(...)` noch auf den alten Navigator-Pfad `dist/sprechhilfe/...` bzw. `dist/fr/aide-a-la-communication/...`, obwohl der Build seit der Ausgliederung unter `dist/index.html` und `dist/fr/index.html` liegt.
- **Visuelle Prüfung im Browser (`http://localhost:4321`, mobil 390×844 & Desktop 1280×900):**
  - Alle geprüften französischen Seiten (`/fr/`, `/fr/aide/`, `/fr/aide/installer/`, `/fr/#bearbeiten`, `/fr/ma-carte/`, `/fr/aide/son/`, `/fr/aide/sauvegarde/`, `/fr/aide/a-propos/`, `/fr/a-propos-aide-a-la-communication/`, `/fr/aide-a-la-communication-contexte/`) lieferten HTTP 200, 0 Konsolenfehler und 0 px horizontalen Überlauf.
  - **Befund Installationsdialog (Abschnitt 16):** Weder `SeiteInstall.astro` noch `Installieren.astro` besitzt ein `<dialog>` oder einen Backdrop. Der abgedunkelte Hintergrund im früheren Screenshot stammt vom Browser-nativen `beforeinstallprompt`-Dialog (der bei DOM-Screenshots nicht über dem abgedunkelten Viewport erfasst wird). Allerdings enthält `src/lib/client/sprechhilfe-installieren.ts:29-36` einen echten Fehlerfall: Schlägt `jetzt.prompt()` fehl, wird `angebot` nicht auf `null` zurückgesetzt und blockiert dauerhaft den Fallback-Link zur Installationsseite. Dieser Fehler wird in Phase 5 behoben.
  - **Befund Scherzstimme „Monster“ (Screenshot 8):** In `src/lib/sprechhilfe-stimme.ts` filtert `KUNSTNAME` Apples Scherzstimmen, enthält aber `Monster` noch nicht. Wird ergänzt.

---

## C. Produkt- und UX-Zielbild

### 1. Wissenschaftliche Grundlagen vs. projektspezifische Designhypothesen

**Allgemeine evidenzinformierte Gestaltungsprinzipien** (abgeleitet aus Gomez-Hernandez et al. 2023, iReadMore Co-Design 2022, Light et al. 2019, Hux et al. 2020, ASHA AAC Practice Portal, W3C COGA, WCAG 2.2 AA, NHS App Design System, Apple HIG):
- Wiedererkennen statt Erinnern; wenige gleichzeitig sichtbare Entscheidungen.
- Große, klar getrennte Tippflächen (Projektvorgabe: mindestens 44 × 44 CSS-px, für Hauptaktionen 48–56 CSS-px) und lesbare Schrift (mindestens 16 CSS-px).
- Vorhersehbare Navigation und stabile Positionen zentraler Funktionen.
- Persönliche Anpassbarkeit dort erhalten, wo sie die Alltagskommunikation trägt (eigene Sätze, Fotos, Aphasiekarte, Stimme, Kacheln/Liste).
- Alternativen zu Ziehgesten (WCAG 2.5.7); Bedeutung nie allein über Farbe (WCAG 1.4.1); klare Status- und Fehlermeldungen.

**Projektspezifische Designhypothesen (nicht empirisch validiert):**
- Die konkrete Reduktion der Einstellungsübersicht von 9 auf 5 Einträge.
- Die Reduktion der sichtbaren Tempowahl auf einen einzelnen Schalter `Langsamer sprechen` (0,85 ↔ 0,75).
- Die Verdichtung der Aphasiekarten-Bearbeitung von 4 auf 3 Abschnitte.
- Es wird **keine** klinische Wirksamkeit, vollständige WCAG-Konformität oder empirisch bestätigte Überlegenheit behauptet.

### 2. Design Tokens & visuelle Kontinuität (kein Redesign)

Die zentralen Tokens in `src/styles/global.css` (`:root`) sind verifiziert:
- `--tfw-primary: #07549A` (`--color-brand-blue`)
- `--tfw-primary-active: #063C70` (`--color-brand-blue-dark`)
- `--tfw-ink: #14283D`
- `--tfw-soft-blue: #DCECF8`
- `--tfw-canvas: #F4F5F7`
- `--tfw-surface: #FFFFFF`
- `--tfw-muted: #626F7D`
- `--tfw-divider: #CCD3DA`
- `--tfw-control-border: #748392`
- `--tfw-success-ink: #17663C` / `--tfw-success-bg: #E5F3EA`
- `--tfw-danger-ink: #A32932` / `--tfw-danger-bg: #FBE9EB`

**Verbindliche Stilregeln für alle geänderten Komponenten:**
- Bestehenden App-Rahmen (`.sh` in `SprechhilfeRahmen.astro`), Typografie (`Inter`), Kachelraster, Illustrationen und Hauptnavigation **nicht** umgestalten.
- In geänderten Einstellungs-Komponenten veraltete harte Hexwerte (`#005bb6`, `#e6f0fa`, `#b3261e`, `#1b5e20`) durch die zentralen `--tfw-*` / `--sh-*`-Tokens ersetzen.
- Kein Orange aus dem Navigator-Branding. Primäre Aktionen blau (`var(--tfw-primary)`) mit weißer Schrift.
- Sichtbarer zweifarbiger Fokusring auf allen interaktiven Elementen im Einstellungsbereich: `outline: 3px solid var(--tfw-primary-active); box-shadow: 0 0 0 2px #ffffff; outline-offset: 2px;` (bei randbündigen Listenzeilen `outline-offset: -4px`).
- Keine neuen dekorativen Icons, Schatten, Animationen, Fonts oder Frameworks.

### 3. Ziel-Spezifikation je veränderter Ansicht

#### Ansicht 1: Einstellungen (`SeiteHilfe.astro` – z. B. `/hilfe/`, `/en/help/`, `/fr/aide/`)
- **Kopfzeile:** `← Zurück` (links) | `Einstellungen` / `Settings` / `Réglages` | Sprachknopf (rechts), kein Zahnrad, kein Dock.
- **Reihenfolge & Gruppierung:**
  1. Gruppe 1 (`.sh-wege`, weißer Rahmen mit `1.5px solid var(--sh-linie)`, 4 Einträge):
     - `Kacheln ändern` / `Edit tiles` / `Modifier les cases` → `${f.pfade.tafel}#bearbeiten`
     - `Aphasiekarte anpassen` / `Customize aphasia card` / `Personnaliser ma carte aphasie` → `f.pfade.karte`
     - `Stimme` / `Voice` / `Voix` → `f.pfade.ton` (**ohne** rechten Wert)
     - `Kacheln oder Liste` / `Tiles or list` / `Cases ou liste` → `f.pfade.anzeige` (mit aktuellem Wert rechts: `Kacheln` / `Liste`)
  2. Gruppe 2 (`.sh-wege.sh-wege-leise`, abgesetzt, 1 Eintrag):
     - `Hilfe und Informationen` / `Help and information` / `Aide et informations` → `f.pfade.hilfeInfo`
- **Hauptaktion / Sekundäraktionen:** Gleichwertige Navigationszeilen; keine Einleitungstexte, keine redundanten Überschriften, keine Sprachwahl in der Liste.
- **Rücknavigation:** Zurück zur zuletzt besuchten Anwendungsseite (`history.back()`, Fallback `f.basis`).
- **Vergrößerte Schrift:** Zeilen wachsen flexibel vertikal, Text bricht sauber um (`hyphens: auto`), kein Abschneiden.

#### Ansicht 2: Hilfe und Informationen (NEU: `SeiteHilfeInfo.astro` – z. B. `/hilfe/informationen/`, `/en/help/information/`, `/fr/aide/informations/`)
- **Kopfzeile:** `← Zurück` (`f.pfade.hilfe`) | `Hilfe und Informationen` | Sprachknopf, kein Zahnrad, kein Dock.
- **Reihenfolge & Gruppierung:**
  1. Gruppe 1 (`.sh-wege`, 3 Einträge – Nutzung & Einrichtung):
     - `Hilfe zur Bedienung` / `How to use` / `Comment utiliser l’application` → `f.pfade.anleitung`
     - `Zum Startbildschirm hinzufügen` / `Add to home screen` / `Ajouter à l’écran d’accueil` → `f.pfade.install` (mit `data-sh-install-direkt` und `data-sh-nur-browser`; ausgeblendet, wenn als PWA installiert)
     - `Kein Ton zu hören?` / `No sound?` / `Pas de son ?` → `f.pfade.tonhilfe`
  2. Gruppe 2 (`.sh-wege.sh-wege-leise`, 3 Einträge – Daten, Feedback & Info):
     - `Meine Daten sichern` / `Back up my data` / `Sauvegarder mes données` → `f.pfade.sicherung`
     - `Rückmeldung geben` / `Give feedback` / `Donner votre avis` → `f.pfade.rueckmeldung`
     - `Über Tap for Words` / `About Tap for Words` / `À propos de Tap for Words` → `f.pfade.info`
- **Rücknavigation:** `f.pfade.hilfe`.

#### Ansicht 3: Stimme (`SeiteTon.astro`)
- **Kopfzeile:** `← Zurück` (`f.pfade.hilfe`) | `Stimme` / `Voice` / `Voix` | Sprachknopf, kein Zahnrad, kein Dock.
- **Reihenfolge der Elemente:**
  1. Statuszeile `[data-sh-stimme-status]` (nur sichtbar während `'laedt'` oder `'keine'`).
  2. Geschlechtswahl (`role="radiogroup"`): `[ Männlich ]` | `[ ✓ Weiblich ]` (ohne technische Stimmennamen, ohne dekorative Venus/Mars-Symbole; aktiver Zustand über blauen 3px-Rahmen, `--tfw-soft-blue`-Fläche und `✓`-Präfix).
  3. Hauptaktion (`StimmeTesten.astro`): Blauer Vollbreiten-Knopf `[ 🔊 Stimme anhören ]` (wechselt während Wiedergabe auf `[ ⏹ Stoppen ]`), darunter `[data-sh-test-stumm]` für Stumm-/Fehlerstatus.
  4. Tempo-Schalter (weiße Zeile mit `1.5px solid var(--sh-linie)`, abgerundet, min-height `3.5rem`):
     `[ Langsamer sprechen                   (Schalter) ]` (`button[role="switch"][aria-checked="true|false"][data-sh-langsamer]`).
  5. **Nur wenn Altbestand `'schneller'` gespeichert ist (`[data-sh-tempo-sonder]`):** Ruhige untergeordnete Zeile unter dem Schalter: `Aktuelles Tempo: Schnell.` + Link-Button `Auf Standard zurücksetzen`.
  6. Ruhiger Textlink: `Kein Ton zu hören?` → `f.pfade.tonhilfe`.
- **Speicherverhalten:** Sofortiges automatisches Speichern bei jedem Tipp; Geschlechts- oder Tempoänderung startet die Hörprobe direkt neu.
- **Entfernt aus Normalansicht:** `Stimme: {name}`, 3-stufige Tempowahl, `StimmeLaden`, `Andere Stimme wählen`.

#### Ansicht 4: Kein Ton zu hören? (`SeiteTonhilfe.astro`) & Weitere Stimmen (`SeiteStimme.astro`)
- **`SeiteTonhilfe.astro`:**
  - Kopfzeile: `← Zurück` (Fallback `f.pfade.hilfeInfo`, `zurueckAuch={[f.pfade.ton]}` → kehrt exakt dahin zurück, woher der Nutzer kam!).
  - Reihenfolge: Checkliste (Lautstärke, Kopfhörer, iPhone-Stummmodus) → `StimmeTesten` → kontextbezogener Einstieg `<Weg href={f.pfade.stimme} label={t.weitereStimmen} />` (ermöglicht Auswahl aller Gerätestimmen + Download der Offline-Stimmen für eigene Sätze!) → Gerätespezifische Anleitung `Weitere Stimmen einrichten` (`#stimmen`) → Hinweis `Ohne Netz`.
- **`SeiteStimme.astro`:**
  - Kopfzeile: `← Zurück` (Fallback `f.pfade.tonhilfe`, `zurueckAuch={[f.pfade.ton]}`).
  - Inhalt bleibt erhalten: `Stimmen von Tap for Words` (Weiblich/Männlich mit Anhören), `<StimmeLaden />` (Download mit MB-Angabe, Fortschritt %, Abbruch, Fehler, Entfernen), `Stimmen dieses Geräts` (ohne Scherzstimmen inkl. `Monster`).
  - **Entfernt:** Der untere `<Weg href="...#stimmen">` Link (vermeidet Navigationsschleife `tonhilfe` ↔ `stimme`).

#### Ansicht 5: Kacheln ändern (`EigeneVerwaltung.astro` auf `/#bearbeiten`)
- **Kopfzeile:** `Tap for Words` (oder Aufgabenüberschrift) + blauer Knopf `[ ✓ Fertig ]` rechts. Sprachknopf, Zahnrad, Ja/Nein-Leiste **und untere Navigation `Start / Schreiben` (`.sh-reiter`)** sind ausgeblendet.
- **Reihenfolge (normaler Bearbeitungsmodus):**
  1. Titelzeile: `Kacheln ändern` links | `… Mehr` rechts (klappt Menü auf: `Sätze per Link teilen`, `Diese Seite ausdrucken`, `Meine Daten sichern` [NEU], `Startseite wie am Anfang`).
  2. Status-/Import-/Bestätigungsbereiche (nur bei Bedarf sichtbar).
  3. Hauptaktion (blauer Primärknopf): `[ + Eigenen Satz hinzufügen ]`.
  4. Sekundäraktion: `[ ⇅ Reihenfolge ändern ]`.
  5. Zähler ausgeblendeter Kacheln (`[data-sh-aus-zahl]`, nur sichtbar wenn ≥ 1 Kachel ausgeblendet).
  6. Gruppierte Kachelliste nach Seiten (`Seite 1`, `Seite 2`, …):
     - Jede Zeile: `[Bild 42×42]` | `Titel` (nur bei ausgeblendeten Kacheln zweite Zeile `Ausgeblendet`) | `[Schalter]` (`role="switch"`).
     - **Kein** Verschiebegriff `≡`, **kein** Sortierhinweis, **kein** „Sichtbar“-Untertext.
     - Tippen auf die Zeile öffnet das bestehende Bearbeitungsblatt (feste Kachel: Position; eigene Kachel/Foto: Satz, optionales Wort/Bild/Foto, Löschen).
  7. Ruhiger Fußhinweis `Bleibt auf diesem Gerät.` und ggf. Rückgängig-Leiste (sticky `bottom: 0.5rem`).
- **Reihenfolge (Sortiermodus nach Tippen auf `Reihenfolge ändern`):**
  - `[ + Eigenen Satz hinzufügen ]` wird ausgeblendet.
  - Knopf wechselt zu blauem `[ ✓ Fertig mit Sortieren ]` (`sh-knopf-blau`).
  - Sortierhinweis (`[data-sh-sortierhilfe]`) wird eingeblendet: `Am Griff ziehen oder mit „Nach oben“ und „Nach unten“ verschieben.`
  - Pro Zeile: Sichtbarkeitsschalter `.sh-schalter` ausgeblendet; Verschiebegriff `.sh-griff` (`≡`, Drag-and-drop + Pfeiltasten) und Buttons `[ ↑ Nach oben ]` / `[ ↓ Nach unten ]` eingeblendet.
- **Rücknavigation (`Fertig`):**
  - Beendet ggf. aktiven Sortiermodus.
  - Wenn aus Einstellungen (`/hilfe/`) geöffnet (`document.referrer` entspricht `f.pfade.hilfe`) → `history.back()` (zurück zu Einstellungen).
  - Wenn per `oeffne()` innerhalb der Startseite geöffnet → `history.back()` (zurück zu Startkacheln).
  - Sonst → zeigt Startkacheln, bereinigt `#bearbeiten`, setzt Fokus auf erste sichtbare Kachel.

#### Ansicht 6: Aphasiekarte anpassen (`SeiteKarte.astro`)
- **Kopfzeile:** `← Zurück` (`f.pfade.hilfe`) | `Aphasiekarte anpassen` | Sprachknopf, kein Zahnrad, kein Dock.
- **Reihenfolge:**
  1. Sticky Kartenvorschau (`Kartenvorschau` + `Ausblenden`-Toggle, unverändert).
  2. Genau **3** Aufklappabschnitte (`<details class="sk-abschnitt" name="sk">`, immer höchstens einer offen):
     - `Was mir beim Gespräch hilft` / `What helps me communicate` / `Ce qui m’aide à communiquer` (mit Zähler `{n} von 3 gewählt`): Hinweis bei 3/3, 6 Bitten-Checkboxen, `Eigene Bitte (freiwillig)`, Checkbox `„Danke für Ihr Verständnis“ zeigen`.
     - `Über mich` / `About me` / `À propos de moi`: Untergruppe `Erster Satz` (4 Radios + optionales Textfeld `Ihr Satz`) und Untergruppe `Was mir schwerfällt` (Hinweis + 6 Checkboxen).
     - `Name und Kontakt` / `Name and contact` / `Nom et contact`: `Ihr Name`, `Vertrauensperson`, `Telefon der Vertrauensperson`, Sperrbildschirm-Checkbox + Datenschutzhinweis.
  3. Status-/Fehlermeldung (`Gespeichert.` / Speicherfehler, automatisches Speichern bei jeder Änderung).
  4. Primäraktion (blauer Knopf): `[ Bild für Sperrbildschirm speichern ]` → `f.pfade.ausweis`.

#### Ansicht 7: Kacheln oder Liste (`SeiteAnzeige.astro`)
- **Unverändert** (erfolgreich gelöst): Echte visuelle Vorschauen, eindeutiger Auswahlzustand, automatisches Speichern, `zurueckHref={f.pfade.hilfe}`.

#### Ansicht 8: Hilfe zur Bedienung (`SeiteAnleitung.astro`)
- **Kopfzeile:** `← Zurück` (`f.pfade.hilfeInfo`) | `Hilfe zur Bedienung` | Sprachknopf.
- **Reihenfolge:**
  1. `Tippen Sie auf das Bild.`
  2. Interaktive Durst-Kachel (unverändert, öffnet Großanzeige + Sprachausgabe ohne Verlaufseintrag).
  3. Blauer Primärknopf: `[ Tap for Words öffnen ]` → `f.basis`.
  4. Ruhige Liste mit **4** rein passiven, flachen Abbildungen (`aria-hidden="true"` auf der Abbildung, flacher Rahmen ohne 3D-Tastenkante):
     - Ordnerkachel mit Pfeil → `Der Pfeil öffnet weitere Sätze`
     - `Weitere →` → `Nächste Seite`
     - Reiter `Schreiben` → `Schreiben oder zeichnen`
     - `Aphasiekarte` → `Wenn Sie etwas erklären müssen`
  - **Entfernt:** Der 5. Eintrag (`Einstellungen` + Link `Kacheln ändern`).

#### Ansicht 9: Zum Startbildschirm hinzufügen (`SeiteInstall.astro`)
- **Kopfzeile:** `← Zurück` (`f.pfade.hilfeInfo`) | `Zum Startbildschirm hinzufügen` | Sprachknopf.
- **Inhalt:** Bestehende Geräteerkennung (nativer Button, iPhone, Android, In-App-Browser mit Link kopieren, Desktop mit QR-Code, Bereits-installiert-Hinweis) bleibt vollständig erhalten. Fehlerhafte `prompt()`-Ausnahmen werden abgefangen, damit kein blockierter Zustand entsteht.

#### Ansicht 10: Meine Daten sichern (`SeiteSicherung.astro`)
- **Kopfzeile:** `← Zurück` (Fallback `f.pfade.hilfeInfo`, `zurueckAuch={[f.pfade.tafel]}`) | `Meine Daten sichern` | Sprachknopf.
- **Reihenfolge (Standardansicht):**
  1. Aktion 1: `[ ↓ Sicherung erstellen ]` – Untertitel: `Sätze, Fotos, Karte und Reihenfolge`.
  2. Aktion 2: `[ ↑ Sicherung laden ]` – Untertitel: `Sicherungsdatei öffnen. Eigene Sätze und Fotos bleiben; Karte und Reihenfolge werden übernommen.`
  3. Meldungsbereich (`[data-sh-sicherung-meldung]` / `[data-sh-reset-meldung]`).
  4. Deutlich abgesetzt (`margin-top: 2rem`), **nur sichtbar wenn eigene Inhalte vorhanden sind (`hidden` wenn leer):**
     `[ 🗑 Eigene Daten löschen ]` (rot umrandet) mit Bestandsanzeige (z. B. `2 Sätze, 1 Foto. Eigene Karte.`).
- **Bestätigungsansicht (nach Klick auf `Eigene Daten löschen`):** Unverändert stark abgesichert (zeigt Anzahl Sätze + Fotos, nennt explizit Karte + zuletzt Geschriebenes, blauer Hauptknopf `Behalten` zuerst, roter Knopf `Endgültig löschen` abgesetzt mit 800-ms-Sperre; Fokus nach Löschung sauber auf `Sicherung erstellen`).
- **Entfernt aus dieser Ansicht:** `Reihenfolge überall zurücksetzen` (in den jeweiligen Bearbeitungsmodus verschoben) und `Einstellungen zurücksetzen` (bei 3 einfachen reversiblen Einstellungen überflüssig).

#### Ansicht 11: Rückmeldung geben (`SeiteRueckmeldung.astro`)
- **Kopfzeile:** `← Zurück` (`f.pfade.hilfeInfo`) | `Rückmeldung geben` | Sprachknopf.
- **Reihenfolge:**
  1. 3 große Auswahlkarten (`Worum geht es?`): `Gefällt mir`, `Etwas klappt nicht`, `Ich habe eine Idee`.
  2. Bedingte Problemkategorien (`Was klappt nicht? (freiwillig)`), nur sichtbar bei Wahl von `Etwas klappt nicht`.
  3. Ruhiger Aufklappknopf (`button.sh-link[aria-expanded="false"][data-sh-melden-details-auf]`): `Nachricht oder E-Mail hinzufügen (freiwillig)`.
  4. Aufklappbarer Bereich (`[data-sh-melden-details]`): Textfeld (`Ihre Nachricht (freiwillig)` + `Stichwörter genügen.`) und E-Mail-Feld (`E-Mail, falls Sie eine Antwort möchten`). *(Ohne JS standardmäßig sichtbar; JS klappt ihn initial zu.)*
  5. Fehlermeldung (`role="alert"`).
  6. Blauer Primärknopf: `[ Senden ]`.
  7. Link: `Datenschutz`.
- **Nach erfolgreichem Versand:** Formular ausblenden, grüne Statusmeldung `Danke! Ihre Rückmeldung ist angekommen.` fokussieren + Link `Tap for Words öffnen`.

#### Ansicht 12: Über Tap for Words (`SeiteInfo.astro`) & Technische Informationen und Lizenzen (NEU: `SeiteLizenzen.astro`)
- **`SeiteInfo.astro` (`zurueckHref={f.pfade.hilfeInfo}`):**
  1. Kurzer Einleitungssatz: `Tap for Words hilft Ihnen, sich mitzuteilen, wenn Worte schwer zu finden sind.`
  2. Häkchenliste: `✓ Kostenlos`, `✓ Werbefrei`, `✓ Ohne Anmeldung`, `✓ Ihre eigenen Sätze, Fotos, Aphasiekarte und Einstellungen werden nur auf diesem Gerät gespeichert.`
  3. Abgrenzungssatz: `Kommunikationshilfe, keine Therapieanwendung.`
  4. Gruppierte Linkliste (`.sh-wege`):
     - `Über Tap for Words` → `w.pfade.ueber` (`target="_blank" rel="noopener"`)
     - `Forschung und Erprobung` → `w.pfade.forschung` (`hreflang={w.forschungFremdsprache ? 'en' : undefined}`, `target="_blank" rel="noopener"`)
     - `Technische Informationen und Lizenzen` → `f.pfade.lizenzen` (intern, offline verfügbar!)
     - `Datenschutz` → `recht.datenschutz` (`hreflang={recht.fremd}`)
     - `Impressum` → `recht.impressum` (`hreflang={recht.fremd}`)
- **`SeiteLizenzen.astro` (`zurueckHref={f.pfade.info}`):**
  - Enthält die vollständige, rechtlich erforderliche Attribution der gebündelten Stimmen (`stimmenDer(sprache)` – Piper / Kokoro-82M / Datensätze / Lizenzen / Hi-Fi TTS CC BY 4.0), eSpeak NG (GPL-3.0 + Quellcode-Link) sowie den sachlichen Herkunftshinweis (`Tap for Words ist aus dem Projekt Schlaganfall Navigator entstanden.`).

---

## D. Entscheidungsmatrix

| Funktion | Tatsächlicher aktueller Zustand | Entscheidung | Begründung | Technische Auswirkungen | Betroffene Dateien | Auswirkungen auf bestehende Nutzerdaten | Erforderliche Tests |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Einstellungsübersicht | 9 Einträge in 2 Gruppen (`SeiteHilfe.astro`), Tempo-Wert rechts bei „Stimme und Tempo“ | **Vereinfachen** | Reduziert gleichzeitige Entscheidungen von 9 auf 5 (Kategorie A oben, Kategorie C gebündelt in „Hilfe und Informationen“). Passt auf Smartphone-Bildschirm. | Neue Route `hilfeInfo`, Entfernen von `wert` bei `ton`, 5 Zeilen auf `SeiteHilfe.astro`. | `SeiteHilfe.astro`, `SeiteHilfeInfo.astro` (NEU), `sprechhilfe.ts`, `[...sprechhilfe].astro`, `sprechhilfe-worker.ts`, `sprechhilfe-texte/*.ts` | Keine. Alle alten URLs bleiben gültig. | Build-Routentest (alle 9 Sprachen), Rücknavigation, Viewport 320–430 px |
| Hilfe und Informationen | Verstreut als 5 Zeilen direkt in den Haupteinstellungen | **Verschieben / Bündeln** | Selten benötigte Hilfs- und Verwaltungsfunktionen (Kategorie C) gehören strukturiert hinter einen ruhigen Einstieg. | Neue Seite `SeiteHilfeInfo.astro` mit 2×3 Zeilen; `zurueckHref` der 6 Unterseiten zeigt auf `hilfeInfo`. | `SeiteHilfeInfo.astro` (NEU), `SeiteAnleitung.astro`, `SeiteInstall.astro`, `SeiteTonhilfe.astro`, `SeiteSicherung.astro`, `SeiteRueckmeldung.astro`, `SeiteInfo.astro` | Keine. | Navigations-, Rückkehr- und Offline-Precache-Tests |
| Kacheln ändern (Normalmodus) | Zeigt dauerhaft `≡`-Griffe, Sortierhinweis, „Sichtbar“-Text unter jeder Zeile und untere Navigationsleiste | **Vereinfachen** | Weniger visuelles Rauschen und konkurrierende Bedienelemente im Normalmodus; klarer Abschluss durch `Fertig`. | `.sh-reiter` in `.sh-verwaltet` ausblenden; `.sh-griff` & `.sh-sortierhilfe` nur bei `data-reihenfolge="true"`; `Sortable` nur im Sortiermodus aktiv; „Sichtbar“ ausblenden, „Ausgeblendet“ erhalten. | `EigeneVerwaltung.astro`, `SprechhilfeRahmen.astro`, `sprechhilfe-startseite.ts` | Keine. Reihenfolge, Ausblendungen, eigene Sätze und Fotos bleiben vollständig erhalten. | DOM-Tests `sprechhilfe-bedienung.test.ts`, Tastatur/Drag/Pfeile, `Fertig`-Rückweg |
| Kacheln ändern (Sortiermodus) | Pfeile einblendbar, Schalter ausgeblendet, aber Griffe und Hilfetext immer sichtbar | **Behalten & schärfen** | Alternative zu Drag-and-drop (WCAG 2.5.7) und Schutz vor versehentlichem Verschieben. | Im Sortiermodus `+ Eigenen Satz hinzufügen` ausblenden, `Fertig mit Sortieren` blau hervorheben, `Sortable` erst dann initialisieren. | `EigeneVerwaltung.astro`, `sprechhilfe-startseite.ts` | Keine. | Sortieren per Klick, Tastatur und Drag; Beenden stellt Normalmodus wieder her |
| Aphasiekarte anpassen | 4 Aufklappabschnitte (`Bitten`, `Erster Satz`, `Was mir schwerfällt`, `Name und Kontakt`) | **Vereinfachen** | 3 lebensnahe Themenbereiche (`Was mir beim Gespräch hilft`, `Über mich`, `Name und Kontakt`) reduzieren Entscheidungs- und Leselast bei vollem Funktionsumfang. | Abschnitt 2+3 in einem `<details>` mit 2 `<fieldset>`-Untergruppen zusammenführen; Button-Text auf „Bild für Sperrbildschirm speichern“ präzisieren. | `SeiteKarte.astro`, `sprechhilfe-texte/*.ts` | Keine. `STORAGE_KEYS.SPRECHHILFE_KARTE` und Schema bleiben 100 % identisch. | `sprechhilfe-karte.test.ts`, manuelle Prüfung Vorschau/Accordion/Sperrbild |
| Stimme: Geschlecht & Probesatz | Männlich/Weiblich + `Stimme: Daniel` + Probesatz | **Vereinfachen** | Geschlecht = persönliche Repräsentation (Kategorie A); technischer Stimmenname = Kategorie B (Rauschen). | `[data-sh-aktive-stimme]` von `SeiteTon.astro` entfernen; Geschlechtswahl und `StimmeTesten` (mit neuem Button-Label `Stimme anhören`) behalten. | `SeiteTon.astro`, `sprechhilfe-texte/*.ts` | Bestehende `voiceURI`- und Geschlechtswahl bleiben vollständig erhalten. | `sprechhilfe-stimmwahl.test.ts`, `sprechhilfe-bedienung.test.ts` |
| Stimme: Sprechtempo | 3 Radio-Buttons (`Langsam`, `Normal`, `Schnell`) + Anzeige rechts in Einstellungen | **Vereinfachen** | 3 prominente Tempi sind für Alltagshilfe zu technisch; binärer Schalter `Langsamer sprechen` deckt Standard (0,85) und langsamer (0,75) einfach ab. | Radio-Gruppe durch `button[role="switch"][data-sh-langsamer]` ersetzen; Altbestand `schneller` (1,0) nie still überschreiben, sondern mit kleinem Status + `Auf Standard zurücksetzen` erhalten. | `SeiteTon.astro`, `sprechhilfe-meine.ts`, `sprechhilfe-texte/*.ts` | `normal` → Aus (0,85), `langsam` → An (0,75), `schneller` → bleibt 1,0 mit Reset-Hinweis. | Neue Unit- & DOM-Tests für Tempo-Schalter und `schneller`-Migration |
| Weitere Gerätestimmen & Offline-Stimmendownload | Direkt auf `SeiteTon.astro` verlinkt bzw. eingebettet | **Verschieben** | Technische Stimmenauswahl und ~76–90-MB-Download (Kategorie C) gehören in den Kontext der Tonhilfe, nicht auf die normale Stimmenseite. | `<Weg href={f.pfade.stimme}>` von `SeiteTon.astro` nach `SeiteTonhilfe.astro` verschieben; `<StimmeLaden>` von `SeiteTon.astro` entfernen (bleibt auf `SeiteStimme.astro`). Schleifen-Link auf `SeiteStimme.astro` entfernen. | `SeiteTon.astro`, `SeiteTonhilfe.astro`, `SeiteStimme.astro` | Bereits geladene Offline-Stimmen (`sh-stimmen-<lang>`) und gewählte Stimmen bleiben unberührt. | Download/Abbruch/Fehler/Entfernen auf `SeiteStimme`; Erreichbarkeit über `Kein Ton zu hören?` |
| Regionale Stimmenpriorisierung (`fr-CA`) & Scherzstimmen (`Monster`) | `VORRANG.fr = ['fr-ch', 'fr-fr']`, ignoriert `navigator.languages`; `Monster` nicht gefiltert | **Verbessern (P0 Québec)** | Nutzer in Québec mit `fr-CA`-Browser sollen lokal vorhandene kanadisch-französische Stimmen automatisch zuerst erhalten; `Monster` darf nie erscheinen. | `bevorzugt: readonly string[]` in `lokaleStimmen`/`waehleStimme`/`entscheideStimme`; `fr-CA`-Kennungen in `sprechhilfe-stimmen-tabelle.ts`; `Monster` in `KUNSTNAME`. | `sprechhilfe-stimme.ts`, `sprechhilfe-stimmen-tabelle.ts`, `sprechhilfe-sprechen.ts` | Explizit gewählte Stimmen (`gewaehlt`) behalten immer Vorrang. | Unit-Tests für `fr-CA`-Priorität, Fallback auf `fr-FR` und `Monster`-Filter |
| Kacheln oder Liste | Visuelle Vorschau für Kacheln & Liste (`SeiteAnzeige.astro`) | **Behalten** | Bereits klar, visuell selbsterklärend, bedient motorische/visuelle Unterschiede. | Nur ggf. FR-Label `Tuiles ou liste` → `Cases ou liste` harmonisieren. | `sprechhilfe-texte/fr.ts` | Keine. | Bestehende Tests + visuelle Prüfung |
| Hilfe zur Bedienung | Interaktive Durst-Kachel + 5 Beispiele (inkl. Link „Kacheln ändern“) | **Vereinfachen** | 5. Eintrag mischt passives Beispiel mit Einstellungslink; passive Abbildungen müssen klar flacher sein als die interaktive Kachel. | 5. Eintrag entfernen; `.sh-muster` flach darstellen + `aria-hidden="true"`; CTA-Label auf `Tap for Words öffnen`. | `SeiteAnleitung.astro`, `sprechhilfe-texte/*.ts` | Keine. | Visuelle Prüfung Kontrast/Affordance, Durst-Demo, Rückweg |
| Zum Startbildschirm hinzufügen | In Haupteinstellungen mit `data-sh-install-direkt` | **Verschieben & absichern** | Einmalige Einrichtung (Kategorie C) gehört unter Hilfe; `prompt()`-Fehler darf Fallback-Seite nicht dauerhaft blockieren. | Zeile nach `SeiteHilfeInfo.astro` verschieben; `try/finally` + Fallback-Navigation in `sprechhilfe-installieren.ts`. | `SeiteHilfeInfo.astro`, `SeiteInstall.astro`, `sprechhilfe-installieren.ts` | Keine. | Öffnen, Abbruch, Fehlerfall, PWA-Erkennung (`standalone`), Fokus |
| Meine Daten sichern & Zurücksetzen | Sichern, Laden, „Reihenfolge überall zurücksetzen“, „Einstellungen zurücksetzen“, deaktiviertes „Löschen“ | **Vereinfachen & verschieben** | Weniger technische Verwaltung; Reihenfolge-Reset gehört in den Bearbeitungskontext; Einstellungs-Reset bei 3 einfachen Schaltern unnötig; Löschen nur zeigen, wenn Daten existieren. | `reset-ordnung` & `reset-einstellungen` aus `SeiteSicherung.astro` entfernen; per-Seiten-Reset in `ordnen` (Orte/Gespräch) ergänzen; `reset-eigenes` bei leerem Bestand ausblenden; Sicherung im Mehr-Menü verlinken; Fokus-Bug nach Löschen beheben. | `SeiteSicherung.astro`, `sprechhilfe-zuruecksetzen.ts`, `EigeneVerwaltung.astro`, `SeiteSituation.astro`, `SeiteGespraechOrdner.astro`, `sprechhilfe-ordnen.ts` | Keine. Sicherungsformat `version: 1` bleibt 100 % abwärtskompatibel (auch zu `schlaganfall-navigator.de`). | Backup/Import-Tests, Lösch-Bestätigung + 800-ms-Sperre, per-Seiten-Reset |
| Rückmeldung geben | 3 Kategorien + sofort offenes Text- und E-Mail-Feld | **Vereinfachen** | Menschen mit starken Schreibschwierigkeiten sehen „Senden“ sofort nach Kategorieauswahl ohne Scrollen. | Text-/E-Mail-Felder per `button[aria-expanded]` progressiv einklappbar (ohne JS offen); `ok: true`-Prüfung im Client; broken Link `/rueckmeldung/` in `datenschutz.astro` fixen. | `SeiteRueckmeldung.astro`, `sprechhilfe-rueckmeldung.ts`, `src/pages/datenschutz.astro`, `sprechhilfe-texte/*.ts` | Keine. | `sprechhilfe-bedienung.test.ts` (Versand ohne Text, Problem-Auswahl, Fehlerzustände) |
| Über Tap for Words & Lizenzen | Mischt Produktinfo mit Piper/Kokoro/eSpeak-NG-Lizenzblöcken | **Vereinfachen & auslagern** | Nutzer brauchen klare Kurzinfo statt technischer Modellnamen; rechtliche Attributionen bleiben vollständig auf eigener Unterseite erhalten. | `SeiteInfo.astro` auf Kurzprofil + 5 Links kürzen; neue `SeiteLizenzen.astro` für Stimmen-/eSpeak-Lizenzen; unbestätigte Gemeinnützigkeitsangaben und falsche Sprachhinweise in `sprechhilfe-ueber.ts` korrigieren. | `SeiteInfo.astro`, `SeiteLizenzen.astro` (NEU), `sprechhilfe.ts`, `[...sprechhilfe].astro`, `sprechhilfe-worker.ts`, `sprechhilfe-ueber.ts`, `sprechhilfe-texte/*.ts` | Keine. | Build-Linkprüfung alle 9 Sprachen, Lizenz-Vollständigkeit |
| Build-Tests & SW-Header (P0-Qualität) | 180 Tests wegen `dist/sprechhilfe/` übersprungen; `public/_headers` fehlt `sw.js` für ES/PT/NL/PL | **Reparieren (P0)** | Ohne aktive Build-Tests bleiben Routing-, DOM- und Mehrsprachigkeitsregressionen unentdeckt; fehlende `no-cache`-Header verzögern SW-Updates. | Testpfade auf `dist/index.html` / `dist/fr/` aktualisieren; `public/_headers` um `/es/sw.js`, `/pt/sw.js`, `/nl/sw.js`, `/pl/sw.js` ergänzen. | `sprechhilfe*.test.ts`, `public/_headers` | Keine. | `npm run build && npm run test` (0 skipped!) |

---

## E. Technische Abhängigkeiten

Der Implementierungsagent muss folgende systemweite Kopplungen beachten:

1. **Hook-Vertragstest (`src/lib/__tests__/sprechhilfe-bedienung.test.ts:24-37`):**
   - Der Test scannt **alle** `src/lib/client/sprechhilfe*.ts` nach `[data-sh-...]`-Selektoren und verlangt, dass jeder nicht-dynamische Haken in mindestens einer `.astro`-Datei vorkommt!
   - **Konsequenz:** Werden Haken aus `.astro`-Dateien entfernt (z. B. `data-sh-aktive-stimme`, `data-sh-tempo`, `data-sh-reset-ordnung`, `data-sh-reset-einstellungen`), müssen die dazugehörigen Selektoren in den Client-Skripten (`sprechhilfe-meine.ts`, `sprechhilfe-zuruecksetzen.ts`) im selben Arbeitspaket aktualisiert bzw. entfernt werden – sonst schlägt der Vertragstest fehl.
2. **Kein `<details>` außerhalb von `SeiteKarte.astro` (`src/lib/__tests__/sprechhilfe.test.ts:645-651`):**
   - Ein automatischer Test verbietet `<details>` auf allen Offline-Seiten außer `f.pfade.karte`.
   - **Konsequenz:** Für optionale Felder auf `SeiteRueckmeldung.astro` **kein** `<details>` verwenden, sondern `<button type="button" aria-expanded="false" aria-controls="...">` + `<div hidden>`!
3. **Verbotene Zeichen in Übersetzungen (`src/lib/__tests__/sprechhilfe.test.ts:62-68,328-335`):**
   - Keine Gedankenstriche (`—`, `–`) in `sprechhilfe-texte/*.ts`!
   - Keine deutschen Umlaute (`äöüÄÖÜß`) in nicht-deutschen Locale-Dateien (Ausnahme: `ä`/`ö` in `sv.ts`).
   - Kein Gendern mit `·` oder `(e)`.
4. **Audio-Hash-Bindung (`src/lib/sprechhilfe-audio-texte.ts` & `src/data/sprechhilfe-audio.json`):**
   - `f.client.stimmProbe` ist als Schlüssel in `src/data/sprechhilfe-audio.json` hinterlegt.
   - **Konsequenz:** `client.stimmProbe` **nicht verändern!** Geändert wird ausschließlich das sichtbare Button-Label `hilfeseite.testen`.
5. **Routen, `hreflang`, Service Worker & Offline-Precache:**
   - Jede neue Seite (`hilfeInfo`, `lizenzen`) muss an **vier** Stellen registriert werden:
     1. `SEITEN_SCHLUESSEL` und `pfade` in `src/lib/sprechhilfe.ts`
     2. `slugs` in allen 9 Dateien `src/lib/sprechhilfe-texte/*.ts`
     3. `SEITEN`-Map in `src/pages/[...sprechhilfe].astro`
     4. `offlineSeiten()` + Hochzählen von `CACHE[sprache].version` für alle 9 Sprachen in `src/lib/sprechhilfe-worker.ts` (damit installierte PWAs die neuen Seiten sofort nachladen).
6. **Astro-Lifecycle & bfcache (`pageshow`):**
   - Die App nutzt volle Seitenwechsel ohne `ClientRouter`. Browser-Zurück holt Seiten aus dem `bfcache`.
   - Alle Einstellungen werden bei `pageshow` (`e.persisted`) frisch aus `localStorage` gelesen (`sprechhilfe.ts`, `sprechhilfe-sprechen.ts`, `sprechhilfe-karte.ts`, `sprechhilfe-zuruecksetzen.ts`). Auch der neue `Langsamer sprechen`-Schalter auf `SeiteTon.astro` muss auf `pageshow` (`e.persisted`) seinen Zustand aktualisieren.
7. **Rückkehr-Fokus (`src/lib/client/sprechhilfe-rueckkehr.ts`):**
   - Speichert angetippte `a.sh-weg-link`-Ziele pro Seite in `sessionStorage` und setzt den Fokus nach `Zurück` automatisch auf den zuvor gewählten Menüpunkt. Da `SeiteHilfe.astro` und `SeiteHilfeInfo.astro` weiterhin `<Weg>` (`a.sh-weg-link`) nutzen, bleibt die Fokuswiederherstellung automatisch intakt.
8. **Umami-Datenschutz-Test (`src/lib/__tests__/sprechhilfe.test.ts:142-150`):**
   - Keine Parameter mit `satz`, `text` oder `liste` an `trackUmami(...)` übergeben! Bestehende Ereignisnamen unverändert lassen.
9. **Beibehaltene `STORAGE_KEYS` (`src/lib/constants.ts`):**
   - Alle Schlüsselnamen (`navigator-sprechhilfe-*`) bleiben unverändert, um volle Datenkompatibilität für bestehende Nutzer zu garantieren.

---

## F. Vollständige Arbeitspakete mit konkreten Änderungen

**Verbindliche Ausführungsreihenfolge:** Phase 0 → Phase 1 → Phase 2 → Phase 3 → Phase 4 → Phase 5 → Phase 6.  
Jede Phase hinterlässt einen voll funktionsfähigen, testbaren Zustand. **Keine neue Phase beginnen, solange der Prüfpunkt der aktuellen Phase fehlschlägt.**

---

### Phase 0: Test-Reaktivierung & P0-Korrekturen (Fundament)

#### Aufgabe P0.1: Übersprungene Build-Tests reaktivieren und Pfade auf `tapforwords.app` aktualisieren
- **Ziel:** Alle 180 bisher still übersprungenen Build- und DOM-Tests wieder aktiv ausführen.
- **Betroffene Dateien (ändern):**
  - `src/lib/__tests__/sprechhilfe.test.ts`
  - `src/lib/__tests__/sprechhilfe-bedienung.test.ts`
  - `src/lib/__tests__/sprechhilfe-ordnung.test.ts`
  - `src/lib/__tests__/sprechhilfe-stopp.test.ts`
- **Relevante Stellen:**
  - `sprechhilfe.test.ts`: Zeilen 483, 517-523, 589-597, 678
  - `sprechhilfe-bedienung.test.ts`: Zeilen 21, 221, 235-236, 258-259, 348, 388, 410
  - `sprechhilfe-ordnung.test.ts`: Zeilen 87, 89, 171
  - `sprechhilfe-stopp.test.ts`: Zeile 19
- **Vorhandener Zustand:** `skipIf` prüft `dist/sprechhilfe/index.html`, `dist/sprechhilfe/abc/index.html`, `dist/sprechhilfe/arzt/index.html`, `dist/sprechhilfe/hilfe/sicherung/index.html` und `dist/fr/aide-a-la-communication/...`. Zudem erwarten ältere Tests in `sprechhilfe.test.ts` (Zeilen 499-502, 517-523, 589-597) noch alte Navigator-HTML-Klassen (`haupt-knopf`, `data-sh-spalte-sprache`) und alte `_redirects` für `meine/`.
- **Exakte gewünschte Änderung:**
  1. In allen vier Testdateien `dist/sprechhilfe/` durch `dist/` ersetzen (`dist/index.html`, `dist/abc/index.html`, `dist/arzt/index.html`, `dist/hilfe/sicherung/index.html`) und `dist/fr/aide-a-la-communication/${name}/index.html` durch `dist/fr/${name ? `${name}/` : ''}index.html`.
  2. In `sprechhilfe-bedienung.test.ts`:
     - Zeilen 221, 235-236: `/sprechhilfe/#s=...` → `/#s=...`.
     - Zeile 388: `expect(new URL(...).pathname).toBe('/fr/')`.
  3. In `sprechhilfe.test.ts` die nach dem Tap-for-Words-Umzug überholten Assertions in `Sprechhilfe im Build` gezielt an die tatsächliche Tap-for-Words-Architektur anpassen (NICHT löschen):
     - Zeile 490-507: Prüfen, dass `uebersicht` auf `t.hintergrund.pfad` verlinkt, `hintergrund` auf `w.pfade.kontakt` / `f.pfade.aufsteller` verlinkt, und `SeiteInfo` korrekt verlinkt (in Phase 5.4 weiter geschärft).
     - Zeile 517-523: Statt alter `meine/`-Redirects die tatsächlichen `public/_redirects`-Regeln (`/sprechhilfe/* /:splat 301`, `/fr/aide-a-la-communication/* /fr/:splat 301`, `/en/communication-aid/* /en/:splat 301`) prüfen!
     - Zeile 589-597: `DesktopSpalte.astro` auf `f.desktop.titel`, `f.desktop.merkmale`, `f.desktop.beschreibung`, `data-sh-kopieren` und QR-Code prüfen (statt entfernter `data-sh-spalte-sprache`).
- **Zu erhaltendes Verhalten:** Alle übrigen Build-, `hreflang`-, Offline-, Aphasiekarten-, Stopp-, Ordnen- und Sicherungs-Tests bleiben in voller Strenge aktiv.
- **Abhängigkeiten:** Keine. Muss vor Phase 1 abgeschlossen sein.
- **Randfälle:** `npm run test` ohne vorheriges `npm run build` darf weiterhin nicht abstürzen, wenn `dist/` leer ist (`skipIf(!existsSync(...))` bleibt erhalten, zeigt aber nun auf `dist/index.html`).
- **Konkrete Tests:** `ASTRO_TELEMETRY_DISABLED=1 npm run build && npm run test`
- **Erwartetes Ergebnis:** `0 skipped` in `vitest run`; alle 382 Tests laufen aktiv und grün durch.
- **Abnahmekriterien:** `vitest run` meldet `0 skipped`, `0 failed`.

#### Aufgabe P0.2: Service-Worker-Header für ES/PT/NL/PL & defekten Datenschutz-Link beheben
- **Ziel:** Verlässliche SW-Updates für alle 9 Sprachen und fehlerfreien Link in `datenschutz.astro` herstellen.
- **Betroffene Dateien (ändern):**
  - `public/_headers`
  - `src/pages/datenschutz.astro`
- **Vorhandener Zustand:**
  - `public/_headers` setzt `Cache-Control: no-cache` nur für `/sw.js`, `/en/sw.js`, `/fr/sw.js`, `/it/sw.js`, `/sv/sw.js`.
  - `src/pages/datenschutz.astro:77` verlinkt auf `/rueckmeldung/` (existiert nicht; 404).
- **Exakte gewünschte Änderung:**
  1. In `public/_headers` nach `/sv/sw.js` ergänzen:
     ```text
     /es/sw.js
       Cache-Control: no-cache
     /pt/sw.js
       Cache-Control: no-cache
     /nl/sw.js
       Cache-Control: no-cache
     /pl/sw.js
       Cache-Control: no-cache
     ```
  2. In `src/pages/datenschutz.astro:77` `href="/rueckmeldung/"` durch `href="/hilfe/rueckmeldung/"` ersetzen.
- **Zu erhaltendes Verhalten:** CSP, Sicherheitsheader und alle anderen Cache-Regeln bleiben unverändert.
- **Abhängigkeiten:** Keine (parallel zu P0.1).
- **Randfälle:** Keine.
- **Konkrete Tests:** Unit-Test in `sprechhilfe.test.ts` prüfen lassen, dass jede Sprache `s` in `SPRACHEN` einen Eintrag `${SPRECHHILFE_BASEN[s]}sw.js` in `public/_headers` besitzt, und `dist/datenschutz/index.html` keinen toten `/rueckmeldung/`-Link enthält.
- **Erwartetes Ergebnis:** Build & Tests grün.
- **Abnahmekriterien:** Alle 9 `sw.js`-Pfade in `public/_headers`; `dist/hilfe/rueckmeldung/index.html` existiert und wird aus `datenschutz.astro` verlinkt.

**Prüfpunkt Phase 0:** `ASTRO_TELEMETRY_DISABLED=1 npm run check && npm run lint && ASTRO_TELEMETRY_DISABLED=1 npm run build && npm run test` (0 Fehler, 0 übersprungene Tests).

---

### Phase 1: Informationsarchitektur, Routen und neuer Bereich „Hilfe und Informationen“

*(Aufgaben P1.1, P1.2 und P1.3 müssen gemeinsam umgesetzt werden, da Typen, Routen und Links voneinander abhängen.)*

#### Aufgabe P1.1: Neue Routen `hilfeInfo` und `lizenzen` in Typen, Routing und Service Worker anlegen
- **Ziel:** Routen-Fundament für `Hilfe und Informationen` und `Technische Informationen und Lizenzen` für alle 9 Sprachen schaffen.
- **Betroffene Dateien (ändern):**
  - `src/lib/sprechhilfe.ts`
  - `src/pages/[...sprechhilfe].astro`
  - `src/lib/sprechhilfe-worker.ts`
  - `src/lib/sprechhilfe-texte/{de,en,fr,it,sv,es,pt,nl,pl}.ts`
- **Relevante Symbole:** `SEITEN_SCHLUESSEL`, `baue()`, `SEITEN`, `offlineSeiten()`, `CACHE`.
- **Vorhandener Zustand:** `SEITEN_SCHLUESSEL` enthält 20 Schlüssel; `hilfeInfo` und `lizenzen` existieren noch nicht.
- **Exakte gewünschte Änderung:**
  1. In `src/lib/sprechhilfe.ts`:
     - `SEITEN_SCHLUESSEL` um `'hilfeInfo'` und `'lizenzen'` erweitern.
     - Im Array innerhalb von `baue()` (Zeile 83) `'hilfeInfo'` und `'lizenzen'` ergänzen, sodass beide unter `${basis}${t.slugs.hilfe}/${t.slugs[k]}/` liegen.
  2. In allen 9 Dateien `src/lib/sprechhilfe-texte/*.ts` die neuen Slugs `hilfeInfo` und `lizenzen` gemäß **Abschnitt G (Tabelle 1)** eintragen sowie `hilfeseite.bereiche.hilfeInfo` und `hilfeseite.bereiche.lizenzen` hinzufügen.
  3. In `src/pages/[...sprechhilfe].astro`: `SeiteHilfeInfo` und `SeiteLizenzen` importieren und in `SEITEN` (`hilfeInfo: SeiteHilfeInfo`, `lizenzen: SeiteLizenzen`) eintragen.
  4. In `src/lib/sprechhilfe-worker.ts`:
     - `f.pfade.hilfeInfo` und `f.pfade.lizenzen` in `offlineSeiten(sprache)` aufnehmen.
     - Am Ende der gesamten Implementierung (Phase 6, oder bereits hier einmalig und in Phase 6 final) alle 9 `CACHE[sprache].version`-Werte um +1 erhöhen (`de: v81`, `fr: v75`, `it: v69`, `en: v68`, `sv: v19`, `es: v3`, `pt: v3`, `nl: v3`, `pl: v3`).
- **Zu erhaltendes Verhalten:** Alle bestehenden 20 Seiten-URLs bleiben unverändert.
- **Abhängigkeiten:** P0 abgeschlossen; benötigt Komponenten aus P1.2 (und Platzhalter/finale `SeiteLizenzen.astro` aus P5.4, kann direkt in P1.2 angelegt werden).
- **Randfälle:** Keine Slug-Kollisionen innerhalb einer Sprache (insbesondere `it`: `info: 'informazioni'`, `hilfeInfo: 'supporto'`, `lizenzen: 'licenze'`).
- **Konkrete Tests:** `npm run check`, `sprechhilfe.test.ts` (`offlineSeiten` + `hreflangPaar`).
- **Erwartetes Ergebnis:** Alle 9 Sprachen generieren `hilfeInfo`- und `lizenzen`-HTML-Seiten mit gültigem `hreflang`.
- **Abnahmekriterien:** `dist/hilfe/informationen/index.html`, `dist/en/help/information/index.html`, `dist/fr/aide/informations/index.html` (und alle 6 weiteren Sprachen) existieren im Build.

#### Aufgabe P1.2: `SeiteHilfe.astro` auf 5 Einträge reduzieren und `SeiteHilfeInfo.astro` erstellen
- **Ziel:** Neue 5-Einträge-Übersicht in `SeiteHilfe.astro` und neue 2×3-Hilfeseite `SeiteHilfeInfo.astro`.
- **Betroffene Dateien:**
  - `src/components/sprechhilfe/SeiteHilfe.astro` (ändern)
  - `src/components/sprechhilfe/SeiteHilfeInfo.astro` (NEU)
  - `src/components/sprechhilfe/Weg.astro` (ändern – `tempo`-Option aus `wert.art` entfernen oder optional belassen; sauber: `wert?: { art: 'ansicht'; werte: Record<string, string> }`)
  - `src/lib/client/sprechhilfe.ts` (ändern – `werte()` liest nur noch `ansicht`)
- **Vorhandener Zustand:** `SeiteHilfe.astro` zeigt 9 `<Weg>`-Zeilen; Zeile `ton` trägt `wert={{ art: 'tempo', werte: f.tempo }}`.
- **Exakte gewünschte Änderung:**
  1. `SeiteHilfe.astro` Inhalt auf genau 5 Einträge umbauen:
     ```astro
     <div data-sh-einstellungen>
       <h2 class="sh-voll">{t.gruppen.anpassen}</h2>
       <ul class="sh-wege" role="list">
         <li><Weg href={`${f.pfade.tafel}#bearbeiten`} label={f.meineseite.bereich} /></li>
         <li><Weg href={f.pfade.karte} label={f.karteseite.eintrag} /></li>
         <li><Weg href={f.pfade.ton} label={t.bereiche.ton.titel} /></li>
         <li><Weg href={f.pfade.anzeige} label={t.bereiche.anzeige.titel} wert={{ art: 'ansicht', werte: t.anzeige }} /></li>
       </ul>
       <h2 class="sh-voll">{t.gruppen.hilfe}</h2>
       <ul class="sh-wege sh-wege-leise" role="list">
         <li><Weg href={f.pfade.hilfeInfo} label={t.gruppen.hilfe} /></li>
       </ul>
     </div>
     ```
  2. `src/components/sprechhilfe/SeiteHilfeInfo.astro` neu erstellen (nutzt exakt dasselbe `.sh-wege` / `.sh-wege-leise`-Listenmuster wie `SeiteHilfe.astro`):
     ```astro
     <SprechhilfeRahmen
       sprache={sprache}
       seite="hilfeInfo"
       title={t.bereiche.hilfeInfo.title}
       description={t.bereiche.hilfeInfo.description}
       ueberschrift={t.gruppen.hilfe}
       zurueckHref={f.pfade.hilfe}
       jaNein={false}
       dock={false}
       zahnrad={false}
     >
       <ul class="sh-wege" role="list">
         <li><Weg href={f.pfade.anleitung} label={t.bereiche.anleitung.titel} /></li>
         <li><Weg href={f.pfade.install} label={t.bereiche.install.titel} data-sh-install-direkt data-sh-nur-browser /></li>
         <li><Weg href={f.pfade.tonhilfe} label={t.keinTon} /></li>
       </ul>
       <ul class="sh-wege sh-wege-leise" role="list">
         <li><Weg href={f.pfade.sicherung} label={t.bereiche.sicherung.titel} /></li>
         <li><Weg href={f.pfade.rueckmeldung} label={t.melden.titel} /></li>
         <li><Weg href={f.pfade.info} label={t.bereiche.info.titel} /></li>
       </ul>
     </SprechhilfeRahmen>
     ```
     *Hinweis:* Die gemeinsamen `.sh-wege`-Styles aus `SeiteHilfe.astro` entweder in `SprechhilfeRahmen.astro` (als globale Klasse `.sh-wege-liste`) oder identisch in beiden Komponenten pflegen. Empfehlung: global als `.sh-wege` innerhalb `.sh` bzw. scoped identisch in `SeiteHilfe.astro` und `SeiteHilfeInfo.astro` (Achtung: `EigeneVerwaltung.astro` nutzt lokal auch `.sh-wege` für ein 2-Spalten-Grid im Dialog! Deshalb **scoped** in `SeiteHilfe.astro` und `SeiteHilfeInfo.astro` belassen, damit es keinerlei CSS-Kollision mit `EigeneVerwaltung.astro` gibt!).
  3. In `src/components/sprechhilfe/Weg.astro`: `wert?: { art: 'ansicht'; werte: Record<string, string> };`.
  4. In `src/lib/client/sprechhilfe.ts:361-364`: `werte()` vereinfachen auf `einstellungsWerte(root, () => (lies(STORAGE_KEYS.SPRECHHILFE_ANSICHT) === 'liste' ? 'liste' : 'kacheln'))` (unbenutzten Import `TEMPO_STANDARD, tempoName` aus `sprechhilfe.ts` entfernen, damit ESLint grün bleibt).
- **Zu erhaltendes Verhalten:** `data-sh-einstellungen` bleibt auf `SeiteHilfe.astro` (löscht den Hinweis-Punkt am Zahnrad); `data-sh-install-direkt` und `data-sh-nur-browser` funktionieren auf `SeiteHilfeInfo.astro` identisch.
- **Abhängigkeiten:** P1.1.
- **Randfälle:** In der installierten PWA (`standalone`) wird `Zum Startbildschirm hinzufügen` ausgeblendet (`li:has(> [hidden]) { display: none; }`). Die Trennlinien zwischen den verbleibenden 2 Zeilen in Gruppe 1 bleiben sauber! **CSS-Detail:** `li:has(> [hidden]) + li { border-top: ... }` prüfen: Wenn das 2. `<li>` ausgeblendet wird (`display: none`), gilt für das 3. `<li>` weiterhin `li + li { border-top: 1px solid var(--sh-trenner); }` – korrekt! Falls das 1. `<li>` jemals ausgeblendet wäre, kein Problem, hier ist es das 2. `<li>`.
- **Konkrete Tests:** `sprechhilfe.test.ts` (Zeile 601-620) auf die neue 5-Zeilen-Einstellungsseite + 6-Zeilen-Hilfeseite aktualisieren.
- **Erwartetes Ergebnis:** `SeiteHilfe` zeigt exakt 5 Links, `SeiteHilfeInfo` exakt 6 Links in 2 Gruppen.
- **Abnahmekriterien:** Keine Tempo-Anzeige auf `SeiteHilfe`; bei 390×844 passt `SeiteHilfe` komplett ohne vertikales Scrollen auf den Bildschirm.

#### Aufgabe P1.3: Kontextbewusste Rücknavigation für Unterseiten mit mehreren Einstiegspunkten
- **Ziel:** `Zurück` auf `SeiteTonhilfe`, `SeiteSicherung`, `SeiteStimme` und den übrigen Unterseiten führt zuverlässig zum tatsächlichen Ausgangspunkt zurück (ohne Schleifen).
- **Betroffene Dateien (ändern):**
  - `src/components/SprechhilfeRahmen.astro`
  - `src/lib/client/sprechhilfe.ts`
  - `src/components/sprechhilfe/SeiteAnleitung.astro`
  - `src/components/sprechhilfe/SeiteInstall.astro`
  - `src/components/sprechhilfe/SeiteTonhilfe.astro`
  - `src/components/sprechhilfe/SeiteSicherung.astro`
  - `src/components/sprechhilfe/SeiteRueckmeldung.astro`
  - `src/components/sprechhilfe/SeiteInfo.astro`
  - `src/components/sprechhilfe/SeiteStimme.astro`
- **Vorhandener Zustand:** `sprechhilfe.ts:149-153` nutzt `history.back()` nur, wenn `von.pathname === zurueck.pathname` exakt übereinstimmt.
- **Exakte gewünschte Änderung:**
  1. In `SprechhilfeRahmen.astro`:
     - Optionales Prop `zurueckAuch?: string[]` zu `Props` hinzufügen.
     - Auf `<a href={zurueckHref} class="sh-zurueck" data-sh-zurueck={f.pfade.hilfe} data-sh-zurueck-auch={zurueckAuch?.join(',')}>` ausgeben.
  2. In `src/lib/client/sprechhilfe.ts:142-158`:
     ```ts
     const erlaubte = [zurueck.pathname, ...(zurueck.dataset.shZurueckAuch?.split(',').filter(Boolean) ?? [])];
     const passt =
       location.pathname === hilfe
         ? von.pathname.startsWith(zurueck.pathname) && !von.pathname.startsWith(hilfe)
         : erlaubte.includes(von.pathname);
     ```
  3. Rückwege je Unterseite verbindlich setzen:
     - `SeiteAnleitung.astro`: `zurueckHref={f.pfade.hilfeInfo}`
     - `SeiteInstall.astro`: `zurueckHref={f.pfade.hilfeInfo}`
     - `SeiteTonhilfe.astro`: `zurueckHref={f.pfade.hilfeInfo}` `zurueckAuch={[f.pfade.ton]}`
     - `SeiteSicherung.astro`: `zurueckHref={f.pfade.hilfeInfo}` `zurueckAuch={[f.pfade.tafel]}`
     - `SeiteRueckmeldung.astro`: `zurueckHref={f.pfade.hilfeInfo}`
     - `SeiteInfo.astro`: `zurueckHref={f.pfade.hilfeInfo}`
     - `SeiteStimme.astro`: `zurueckHref={f.pfade.tonhilfe}` `zurueckAuch={[f.pfade.ton]}`
     - `SeiteTon.astro`, `SeiteAnzeige.astro`, `SeiteKarte.astro`, `SeiteHilfeInfo.astro`: `zurueckHref={f.pfade.hilfe}` (unverändert)
     - `SeiteAusweis.astro`: `zurueckHref={f.pfade.karte}` (unverändert)
     - `SeiteVorlagen.astro`, `SeiteAufsteller.astro`: `zurueckHref={f.pfade.hilfe}` (unverändert; direkte Links bleiben erreichbar).
  4. In `src/lib/__tests__/sprechhilfe.test.ts:568` `'hilfeInfo'` und `'lizenzen'` in `schluessel` ergänzen, damit `hreflangPaar` auch für beide neuen Seiten geprüft wird.
- **Zu erhaltendes Verhalten:** Direktaufruf per Lesezeichen (ohne passenden `document.referrer`) nutzt stets den statischen `href={zurueckHref}`-Link.
- **Abhängigkeiten:** P1.1, P1.2.
- **Randfälle:** `SeiteTonhilfe` → `SeiteStimme` → `Zurück` geht zu `SeiteTonhilfe` → `Zurück` geht zu `SeiteTon` bzw. `SeiteHilfeInfo` (keine Schleife, da `f.pfade.stimme` NICHT in `zurueckAuch` von `SeiteTonhilfe` steht).
- **Konkrete Tests:** Build-Test in `sprechhilfe.test.ts` für alle `zurueckHref` + neuer JSDOM-Test für `zurueckAuch`-Verhalten.
- **Erwartetes Ergebnis:** Jeder Einstiegspfad hat einen sauberen Rückweg.
- **Abnahmekriterien:** Keine Navigationsschleife; alle 9 Sprachen bestehen den Routen- und Rückweg-Test.

**Prüfpunkt Phase 1:** `ASTRO_TELEMETRY_DISABLED=1 npm run check && npm run lint && ASTRO_TELEMETRY_DISABLED=1 npm run build && npm run test`.

---

### Phase 2: Stimmen- und Tempo-Einstellungen & Québec-Stimmenpriorisierung

#### Aufgabe P2.1: Regionale Stimmenpriorisierung (`fr-CA`), Apple-`fr-CA`-Kennungen und Scherzstimmen-Filter (`Monster`)
- **Ziel:** Kanadisch-französische Gerätestimmen für `fr-CA`-Nutzer automatisch priorisieren, `fr-CA`-Geschlechtserkennung ergänzen und `Monster` ausblenden.
- **Betroffene Dateien (ändern):**
  - `src/lib/sprechhilfe-stimme.ts`
  - `src/lib/sprechhilfe-stimmen-tabelle.ts`
  - `src/lib/client/sprechhilfe-sprechen.ts`
- **Relevante Funktionen:** `VORRANG`, `KUNSTNAME`, `lokaleStimmen()`, `waehleStimme()`, `entscheideStimme()`, `verfuegbareStimmen()`, `entscheidung()`, `ersatzStimme()`.
- **Vorhandener Zustand:** `VORRANG.fr = ['fr-ch', 'fr-fr']`; `lokaleStimmen` kennt keine Browser-Sprachpräferenzen; `Monster` fehlt in `KUNSTNAME`.
- **Exakte gewünschte Änderung:**
  1. In `src/lib/sprechhilfe-stimme.ts`:
     - `VORRANG.fr` auf `['fr-ch', 'fr-fr', 'fr-ca']` erweitern (statischer Fallback ohne Browser-Hint bleibt `fr-CH` vor `fr-FR`, damit bestehende Tests stabil bleiben).
     - `Monster` in `KUNSTNAME` ergänzen: `/^(Eddy|Flo|...|Monster|...)( \(|$)/`.
     - Hilfsfunktion `vorrangListe(gewuenscht: Sprache, bevorzugt: readonly string[] = []): string[]`:
       ```ts
       function vorrangListe(gewuenscht: Sprache, bevorzugt: readonly string[] = []): string[] {
         const nutzer = bevorzugt
           .map((b) => sprache(b.trim()))
           .filter((b) => b.startsWith(`${gewuenscht}-`));
         return [...new Set([...nutzer, ...VORRANG[gewuenscht]])];
       }
       ```
     - Optionale Parameter `bevorzugt: readonly string[] = []` bei `lokaleStimmen`, `waehleStimme` und `entscheideStimme` ergänzen und durchreichen.
  2. In `src/lib/sprechhilfe-stimmen-tabelle.ts`:
     - In `APPLE_NACH_KENNUNG` ergänzen:
       - weiblich (`w`): `com.apple.voice.enhanced.fr-CA.Amelie`, `com.apple.voice.premium.fr-CA.Amelie`, `com.apple.voice.compact.fr-CA.Chantal`, `com.apple.voice.enhanced.fr-CA.Chantal`, `com.apple.voice.premium.fr-CA.Chantal`
       - männlich (`m`): `com.apple.voice.compact.fr-CA.Nicolas`, `com.apple.voice.enhanced.fr-CA.Nicolas`, `com.apple.voice.premium.fr-CA.Nicolas`
  3. In `src/lib/client/sprechhilfe-sprechen.ts`:
     - Hilfsfunktion `browserSprachen()`:
       ```ts
       const browserSprachen = (): readonly string[] =>
         typeof navigator === 'undefined'
           ? []
           : navigator.languages?.length
             ? navigator.languages
             : navigator.language
               ? [navigator.language]
               : [];
       ```
     - `browserSprachen()` an `lokaleStimmen(...)`, `entscheideStimme(...)` und `waehleStimme(...)` übergeben.
- **Zu erhaltendes Verhalten:** Explizit gewählte `voiceURI` (`gewaehlt`) schlägt weiterhin regionale Priorisierung; ohne lokale `fr-CA`-Stimme greift Fallback `fr-FR` / gebündelte französische Piper-Stimmen (`SIWIS`/`Pierre`); keine Online-Stimmen (`localService: false`).
- **Abhängigkeiten:** Keine.
- **Randfälle:** `navigator.languages = ['fr-CA', 'en-CA']` auf `/fr/` priorisiert `fr-CA`, ignoriert `en-CA`. Auf `/en/` mit `['en-CA', 'fr-CA']` priorisiert es `en-CA`.
- **Konkrete Tests:** Unit-Tests in `sprechhilfe.test.ts` und `sprechhilfe-sprache.test.ts` für:
  - `sprechhilfeZielFuerSprachen(['fr-CA', 'en-CA']) === 'fr'`
  - `waehleStimme([fr-FR, fr-CA], 'fr', null, null, ['fr-CA'])` wählt `fr-CA`
  - `waehleStimme([fr-FR, fr-CA], 'fr', 'fr-fr-uri', null, ['fr-CA'])` behält `fr-fr-uri`
  - `waehleStimme([fr-FR], 'fr', null, null, ['fr-CA'])` fällt auf `fr-FR` zurück
  - `lokaleStimmen([{ name: 'Monster', lang: 'en-US', localService: true }], 'en')` liefert `[]` (sofern andere natürliche Stimmen vorhanden).
- **Erwartetes Ergebnis:** Québec-Nutzer erhalten automatisch passende `fr-CA`-Gerätestimmen ohne zusätzliche Einstellung.
- **Abnahmekriterien:** Alle neuen und bestehenden Stimmen-Tests grün.

#### Aufgabe P2.2: `SeiteTon.astro`, `SeiteTonhilfe.astro`, `SeiteStimme.astro` und `sprechhilfe-meine.ts` vereinfachen
- **Ziel:** Vereinfachte Stimmenseite mit Geschlechtswahl, `Stimme anhören`, Schalter `Langsamer sprechen` (inkl. sicherer `schneller`-Migration) und kontextbezogenem Zugang zu weiteren Stimmen/Download über `Kein Ton zu hören?`.
- **Betroffene Dateien (ändern):**
  - `src/components/sprechhilfe/SeiteTon.astro`
  - `src/components/sprechhilfe/SeiteTonhilfe.astro`
  - `src/components/sprechhilfe/SeiteStimme.astro`
  - `src/lib/client/sprechhilfe-meine.ts`
  - `src/lib/sprechhilfe-texte/{de,en,fr,it,sv,es,pt,nl,pl}.ts` (gemäß Abschnitt G)
- **Vorhandener Zustand:** `SeiteTon.astro` zeigt `Stimme: {name}`, 3 Tempo-Radios, `<StimmeLaden />` und `<Weg href={f.pfade.stimme} />`.
- **Exakte gewünschte Änderung:**
  1. `SeiteTon.astro` umbauen:
     ```astro
     <SprechhilfeRahmen
       sprache={sprache}
       seite="ton"
       title={t.bereiche.ton.title}
       description={t.bereiche.ton.description}
       ueberschrift={t.bereiche.ton.titel}
       zurueckHref={f.pfade.hilfe}
       jaNein={false}
       dock={false}
       zahnrad={false}
     >
       <h2 class="sh-feldtitel sh-stimme-titel" id="sh-stimme-titel">{t.stimmeLabel}</h2>
       <p class="sh-stimme-status" data-sh-stimme-status role="status">{f.client.stimmePrueft}</p>
       <div data-sh-stimmen hidden>
         <div class="sh-geschlecht" role="radiogroup" aria-labelledby="sh-stimme-titel" data-sh-geschlecht-wahl>
           {(['m', 'w'] as const).map((art) => (
             <button type="button" class="sh-geschlecht-knopf" data-sh-geschlecht={art} role="radio" aria-checked="false">
               <span>{art === 'm' ? t.maennlich : t.weiblich}</span>
             </button>
           ))}
         </div>

         <StimmeTesten sprache={sprache} />

         <button type="button" class="sh-langsamer-zeile" role="switch" aria-checked="false" data-sh-langsamer>
           <span>{t.langsamerSprechen}</span>
           <span class="sh-langsamer-schalter" aria-hidden="true"></span>
         </button>

         <p class="sh-tempo-sonder" data-sh-tempo-sonder hidden>
           <span>{t.tempoSonderSchnell}</span>
           <button type="button" class="sh-link-knopf" data-sh-tempo-standard>{t.tempoStandard}</button>
         </p>

         <p class="sh-kein-ton"><a href={f.pfade.tonhilfe}>{t.keinTon}</a></p>
       </div>
     </SprechhilfeRahmen>
     ```
     **CSS für `.sh-langsamer-zeile` in `SeiteTon.astro`:**
     ```css
     .sh-langsamer-zeile {
       display: flex;
       align-items: center;
       justify-content: space-between;
       gap: 0.75rem;
       width: 100%;
       min-height: 3.75rem;
       margin-top: 1rem;
       padding: 0.625rem 0.875rem;
       border: 1.5px solid var(--sh-linie);
       border-radius: var(--sh-radius-klein);
       background: var(--sh-flaeche);
       color: var(--sh-tinte);
       font-size: 1.125rem;
       font-weight: 600;
       text-align: left;
       cursor: pointer;
     }
     .sh-langsamer-schalter {
       flex: none;
       width: 52px;
       height: 32px;
       border-radius: 16px;
       background: radial-gradient(circle at 16px 16px, #fff 12px, var(--tfw-control-border) 13px);
     }
     .sh-langsamer-zeile[aria-checked='true'] .sh-langsamer-schalter {
       background: radial-gradient(circle at 36px 16px, #fff 12px, var(--tfw-primary) 13px);
     }
     .sh-tempo-sonder {
       display: flex;
       flex-wrap: wrap;
       align-items: center;
       gap: 0.25rem 0.75rem;
       margin: 0.5rem 0 0;
       font-size: 1rem;
       color: var(--sh-leise);
     }
     .sh-link-knopf {
       min-height: 44px;
       padding: 0;
       border: 0;
       background: transparent;
       color: var(--tfw-primary-active);
       font: inherit;
       font-weight: 600;
       text-decoration: underline;
       text-underline-offset: 3px;
       cursor: pointer;
     }
     ```
  2. In `src/lib/client/sprechhilfe-meine.ts`:
     - In `tempoWahl(root, signal)`:
       - Alten `[data-sh-tempo]`-Code durch `[data-sh-langsamer]` + `[data-sh-tempo-sonder]` + `[data-sh-tempo-standard]` ersetzen:
         ```ts
         const schalter = root.querySelector<HTMLButtonElement>('[data-sh-langsamer]');
         const sonder = root.querySelector<HTMLElement>('[data-sh-tempo-sonder]');
         const standardKnopf = root.querySelector<HTMLButtonElement>('[data-sh-tempo-standard]');
         if (!schalter) return;
         const zeigeWahl = () => {
           const aktiv = tempoName(lies(STORAGE_KEYS.SPRECHHILFE_TEMPO) ?? TEMPO_STANDARD);
           schalter.setAttribute('aria-checked', String(aktiv === 'langsam'));
           if (sonder) sonder.hidden = aktiv !== 'schneller';
         };
         zeigeWahl();
         window.addEventListener('pageshow', (e) => e.persisted && zeigeWahl(), { signal });
         schalter.addEventListener(
           'click',
           () => {
             const aktiv = tempoName(lies(STORAGE_KEYS.SPRECHHILFE_TEMPO) ?? TEMPO_STANDARD);
             const neu = aktiv === 'langsam' ? 'normal' : 'langsam';
             schreibe(STORAGE_KEYS.SPRECHHILFE_TEMPO, neu);
             zeigeWahl();
             // Eine laufende Probe beginnt im neuen Tempo von vorn, statt nur zu enden.
             stoppe();
             meldeStumm(root);
             probiere();
           },
           { signal },
         );
         standardKnopf?.addEventListener(
           'click',
           () => {
             schreibe(STORAGE_KEYS.SPRECHHILFE_TEMPO, 'normal');
             zeigeWahl();
             stoppe();
             meldeStumm(root);
             probiere();
             schalter.focus();
           },
           { signal },
         );
         ```
       - **Achtung Test-Kompatibilität:** Der bestehende Kommentar- und Code-Check in `sprechhilfe-verlaesslich.test.ts:234` prüft `/zeigeWahl\(\);\s*\/\/[^\n]*\s*stoppe\(\);/`! Durch genau obigen Kommentar vor `stoppe();` bleibt dieser Test 100 % grün!
     - In `stimmenWahl(root, signal)`: den ungenutzten Selektor `[data-sh-aktive-stimme]` (`gerade`) entfernen (wegen des `data-sh-*`-Hook-Vertragstests in `sprechhilfe-bedienung.test.ts:24`!).
  3. In `SeiteTonhilfe.astro`:
     - `<Weg>` importieren und nach `<StimmeTesten sprache={sprache} />` einfügen:
       `<Weg href={f.pfade.stimme} label={t.weitereStimmen} />`
  4. In `SeiteStimme.astro`:
     - Den unteren `<Weg href={`${f.pfade.tonhilfe}#stimmen`} label={t.stimmenLaden} />` (und unbenutzten `Weg`-Import) entfernen, um die Rückschleife zu vermeiden.
- **Zu erhaltendes Verhalten:** `StimmeTesten` stoppt/startet korrekt; `StimmeLaden` funktioniert vollständig auf `SeiteStimme.astro` (Ladefortschritt %, MB-Hinweis, Abbruch, Fehler, Entfernen); `TEMPO.schneller = 1` bleibt funktionsfähig.
- **Abhängigkeiten:** P1, P2.1.
- **Randfälle:**
  - Nutzer hatte `schneller` gespeichert → `SeiteTon` zeigt Schalter Aus + Hinweis `Aktuelles Tempo: Schnell. Auf Standard zurücksetzen`. Öffnet er nur die Seite oder wechselt das Geschlecht, bleibt `schneller` erhalten. Schaltet er `Langsamer sprechen` ein, wird `langsam` gespeichert und der Hinweis verschwindet.
  - Wenn keine Stimme verfügbar ist (`stimmenStand() === 'keine'`), muss `Kein Ton zu hören?` trotzdem erreichbar sein! **Prüfen:** Da `<div data-sh-stimmen hidden>` in `stimmenWahl()` sofort auf `block.hidden = false` gesetzt wird (Zeile 110 von `sprechhilfe-meine.ts`), ist der Link sichtbar. Falls JS deaktiviert ist, hilft es, `<p class="sh-kein-ton">` *außerhalb* von `[data-sh-stimmen]` zu platzieren – dann ist `Kein Ton zu hören?` immer sofort sichtbar, auch während `'laedt'`! **Verbindliche Vorgabe:** `<p class="sh-kein-ton">` außerhalb von `[data-sh-stimmen]` direkt darunter setzen!
- **Konkrete Tests:**
  - `sprechhilfe-bedienung.test.ts:468-478` aktualisieren: prüft `[data-sh-langsamer][role="switch"]` statt 3 `[data-sh-tempo][role="radio"]`.
  - Neue JSDOM-Tests für alle 4 Tempo-Migrationsfälle (`null`, `'normal'`, `'langsam'`, `'schneller'` + Reset).
  - `sprechhilfe.test.ts:634-641` aktualisieren: `SeiteTon` verlinkt `f.pfade.tonhilfe`; `SeiteTonhilfe` verlinkt `f.pfade.stimme`; `SeiteStimme` führt zurück zu `f.pfade.tonhilfe`.
- **Erwartetes Ergebnis:** Ruhige, selbsterklärende Stimmenseite; alle fortgeschrittenen Stimmfunktionen über `Kein Ton zu hören?` erhalten.
- **Abnahmekriterien:** Keine technischen Stimmennamen auf `SeiteTon`; Schalter funktioniert per Klick und Tastatur (`Space`/`Enter`); `schneller`-Altbestand nie still überschrieben.

**Prüfpunkt Phase 2:** `ASTRO_TELEMETRY_DISABLED=1 npm run check && npm run lint && ASTRO_TELEMETRY_DISABLED=1 npm run build && npm run test`.

---

### Phase 3: Kachelverwaltung und Bearbeitungsmodus (`Kacheln ändern`)

#### Aufgabe P3.1: Normal- vs. Sortiermodus sauber trennen, „Sichtbar“-Rauschen entfernen, Bottom-Dock ausblenden, Rückweg präzisieren
- **Ziel:** Ruhiger normaler Bearbeitungsmodus nach Abschnitt 10 / Konzept B; Sortieren nur explizit im Sortiermodus; `Fertig` führt verlässlich zum Ausgangspunkt zurück; Datensicherung im Mehr-Menü erreichbar.
- **Betroffene Dateien (ändern):**
  - `src/components/SprechhilfeRahmen.astro`
  - `src/components/sprechhilfe/EigeneVerwaltung.astro`
  - `src/lib/client/sprechhilfe-startseite.ts`
  - `src/lib/sprechhilfe-texte/{de,en,fr,it,sv,es,pt,nl,pl}.ts` (aktualisierte `sortierHilfe` & `bereich` gemäß Abschnitt G)
- **Vorhandener Zustand:**
  - `.sh-verwaltet` blendet `.sh-reiter` nicht aus.
  - `.sh-griff` und `.sh-sortierhilfe` sind permanent sichtbar; `Sortable` ist permanent aktiv.
  - Jede sichtbare Zeile zeigt `Sichtbar` unter dem Namen.
  - `#sh-mehr-menue` hat keinen Link zu `f.pfade.sicherung`.
  - `Fertig` kehrt bei Einstieg aus `/hilfe/` auf die Starttafel statt nach `/hilfe/` zurück.
- **Exakte gewünschte Änderung:**
  1. In `src/components/SprechhilfeRahmen.astro`:
     - Zeile 538 ändern zu:
       ```css
       .sh-verwaltet :is(.sh-jn, .sh-zahnrad, .sh-sprache, .sh-unterzeile, .sh-reiter) { display: none; }
       .sh-verwaltet { --sh-blaettern-unten: 0.5rem; }
       ```
  2. In `src/components/sprechhilfe/EigeneVerwaltung.astro`:
     - In `#sh-mehr-menue` (nach `[data-sh-drucken]`, vor `[data-sh-anfangszustand]`) Link zur Datensicherung ergänzen:
       ```astro
       <a href={f.pfade.sicherung}><Icon name="ph:download-simple-bold" aria-hidden="true" /><span>{t.sicherung}</span></a>
       ```
       und CSS `.sh-mehr-menue button` um `.sh-mehr-menue a` erweitern (`text-decoration: none; color: var(--color-brand-blue-dark); font-size: 1rem; font-weight: 700; display: inline-flex; align-items: center; gap: 0.5rem; min-height: 3.25rem; padding: 0 1rem;` und `.sh-mehr-menue :is(button, a) + :is(button, a) { border-top: 1px solid var(--tfw-divider); }`).
     - Auf `<p class="sh-sortierhilfe" data-sh-sortierhilfe hidden data-sh-nicht-drucken>{t.sortierHilfe}</p>` die Attribute `data-sh-sortierhilfe hidden` setzen.
     - CSS-Änderungen in `EigeneVerwaltung.astro`:
       - `.sh-meine :global(.sh-griff) { display: none; flex: none; align-self: stretch; width: 44px; font-size: 1.5rem; cursor: grab; touch-action: none; color: var(--tfw-muted); }`
       - `.sh-meine :global([data-reihenfolge='true'] .sh-griff) { display: inline-flex; align-items: center; justify-content: center; }`
       - `.sh-meine :global(.sh-zeile-auf) { ... padding: 0.375rem 0 0.375rem 0.75rem; }` und `.sh-meine :global([data-reihenfolge='true'] .sh-zeile-auf) { padding-left: 0; }`
       - `.sh-meine[data-sortiert='true'] .sh-kachel-neu { display: none; }`
       - `.sh-sortieren[data-an='true'] { border-color: var(--tfw-primary); background: var(--tfw-primary); color: #ffffff; }`
       - `.sh-meine :global(.sh-schalter::before)` auf `var(--tfw-control-border)` (aus) und `var(--tfw-primary)` (an) umstellen; `.sh-bildwahl label:has(input:checked)` auf `var(--tfw-primary)` und `var(--tfw-soft-blue)` umstellen; Trennlinien `#e3e0d8` → `var(--tfw-divider)`.
  3. In `src/lib/client/sprechhilfe-startseite.ts`:
     - Variable `let sortierModus = false;` einführen.
     - In `zeile(...)` (Zeile 197): Untertext `.sh-zeile-zustand` **nur** noch bei ausgeblendeten Kacheln anhängen:
       ```ts
       text.append(spanne('sh-zeile-wort', wort));
       if (aus) text.append(spanne('sh-zeile-zustand', t.zeileAus));
       ```
     - In `zeichneListe()`: `ziehbar(...)` (`Sortable`) **nur** erzeugen, wenn `sortierModus === true`:
       ```ts
       ziehen.forEach((z) => z.destroy());
       ziehen = sortierModus ? [...liste.querySelectorAll<HTMLElement>('ul')].map((ul) => ziehbar(...)) : [];
       ```
     - Beim Klick auf `[data-sh-sortieren]` (Zeile 583):
       ```ts
       const setzeSortierModus = (an: boolean) => {
         sortierModus = an;
         const knopf = el<HTMLButtonElement>('[data-sh-sortieren]');
         knopf.dataset.an = String(an);
         box.dataset.sortiert = String(an);
         liste.dataset.reihenfolge = String(an);
         el('[data-sh-sortierhilfe]').hidden = !an;
         zeichneListe();
         status.textContent = knopf.querySelector(an ? '.sh-s-aus' : '.sh-s-an')?.textContent ?? '';
       };
       ```
     - In `verwaltung(root, signal)` (Zeilen 27-58) beim Klick auf `fertig` (`[data-sh-bearbeiten-knopf]`):
       - Zuerst ggf. aktiven Sortiermodus beenden (`if (box.dataset.sortiert === 'true') el('[data-sh-sortieren]').click();` oder über Callback).
       - Rückweg-Entscheidung:
         ```ts
         const hilfePfad = root.querySelector<HTMLAnchorElement>('.sh-zahnrad')?.pathname ?? '';
         const ausEinstellungen = (() => {
           if (!document.referrer || history.length < 2 || !hilfePfad) return false;
           try {
             const von = new URL(document.referrer);
             return von.origin === location.origin && von.pathname === hilfePfad;
           } catch {
             return false;
           }
         })();
         if ((history.state as { shBearbeiten?: boolean } | null)?.shBearbeiten) {
           zeigeAn(false);
           history.back();
         } else if (ausEinstellungen) {
           history.back();
         } else {
           zeigeAn(false);
           history.replaceState(null, '', location.pathname + location.search);
           root.querySelector<HTMLElement>('[data-sh-start] li:not([data-sh-aus], [data-sh-ausgeblendet]) .sh-kachel')?.focus();
         }
         ```
       - **Wichtige Prüfung:** Wenn `ausNeu` (`#neu` aus Schreiben) aktiv war, kommt `document.referrer` von `f.pfade.schreiben` (nicht `hilfePfad`) → `Fertig` zeigt sauber die Starttafel mit der neuen Kachel! Wenn über Einstellungen (`/hilfe/`) geöffnet → `document.referrer` ist `f.pfade.hilfe` → `Fertig` geht per `history.back()` sauber zurück nach Einstellungen!
- **Zu erhaltendes Verhalten:** Mindestens eine Kachel bleibt sichtbar (`t.kachelBleibt`), Bearbeitungsblatt für eigene Sätze/Fotos + Löschen + Rückgängig, Link-Import/Teilen, Seiten-Gruppierung (`Seite 1`, `Seite 2`), Tastatursortierung am Griff mit `ArrowUp`/`ArrowDown` im Sortiermodus.
- **Abhängigkeiten:** P1.
- **Randfälle:**
  - Test `sprechhilfe-bedienung.test.ts:178-189` prüfte bisher `.sh-zeile-zustand` === `'Sichtbar'` für sichtbare Kacheln → Test aktualisieren: sichtbare Zeile hat KEIN `.sh-zeile-zustand` (aber `role="switch"` mit `aria-checked="true"`), ausgeblendete Zeile hat `.sh-zeile-zustand` === `'Ausgeblendet'` und `aria-checked="false"`.
  - Test `sprechhilfe-bedienung.test.ts:200-207` (Verschieben am Griff mit Pfeiltasten) muss vorher `[data-sh-sortieren]` anklicken, weil Griffe erst im Sortiermodus sichtbar/aktiv sind!
- **Konkrete Tests:** Aktualisierte und neue Tests in `sprechhilfe-bedienung.test.ts` (inkl. Normalmodus ohne Griffe/ohne `Sortable`, Sortiermodus mit Griffen + Pfeilen, `Fertig` aus Einstellungen vs. direkt).
- **Erwartetes Ergebnis:** Ruhige Bearbeitungsliste, null unbeabsichtigte Reihenfolgeänderungen im Normalmodus, konsistente Rücknavigation.
- **Abnahmekriterien:** Im Normalmodus keine `.sh-griff` sichtbar, kein „Sichtbar“-Text, keine untere Navigation `.sh-reiter`; im Sortiermodus keine `.sh-schalter` sichtbar, Sortierhilfe sichtbar, Drag & Pfeile funktionsfähig.

**Prüfpunkt Phase 3:** `ASTRO_TELEMETRY_DISABLED=1 npm run check && npm run lint && ASTRO_TELEMETRY_DISABLED=1 npm run build && npm run test`.

---

### Phase 4: Aphasiekarte auf 3 Bereiche verdichten

#### Aufgabe P4.1: `SeiteKarte.astro` auf 3 Abschnitte umstellen und Button-Beschriftung präzisieren
- **Ziel:** Die bisherigen 4 Bearbeitungsabschnitte der Aphasiekarte zu 3 verständlichen Bereichen zusammenführen, ohne das gespeicherte Datenmodell zu ändern.
- **Betroffene Dateien (ändern):**
  - `src/components/sprechhilfe/SeiteKarte.astro`
  - `src/lib/sprechhilfe-texte/{de,en,fr,it,sv,es,pt,nl,pl}.ts` (gemäß Abschnitt G)
- **Vorhandener Zustand:** 4 `<details class="sk-abschnitt group" name="sk">` (`abschnittBitten`, `abschnittSatz`, `abschnittSchwer`, `abschnittName`); Button unten heißt `Für den Sperrbildschirm vorbereiten`.
- **Exakte gewünschte Änderung:**
  1. In `src/components/sprechhilfe/SeiteKarte.astro`:
     - **Abschnitt 1:** `<summary><span>{t.abschnittHilft}<small data-sh-karte-belegung data-vorlage={t.belegung}></small></span><ExpanderSymbol /></summary>` (Inhalt unverändert: `voll`-Hinweis, 6 `BITTE_IDS`-Checkboxen, `eigeneBitte`, `dank`).
     - **Abschnitt 2 (zusammengeführt):**
       ```astro
       <details class="sk-abschnitt group" name="sk">
         <summary><span>{t.abschnittUeberMich}</span><ExpanderSymbol /></summary>
         <fieldset class="sk-gruppe">
           <legend class="sk-untertitel">{t.unterSatz}</legend>
           {koepfe.map((o) => (
             <label class="sk-wahl"><input type="radio" name="kopf" value={o.wert} /><span>{o.text}</span></label>
           ))}
           <label class="sk-feld" data-sh-karte-eigen hidden><span>{t.eigenLabel}</span><input type="text" name="eigen" maxlength={KARTE_MAX.eigen} autocomplete="off" /></label>
         </fieldset>
         <fieldset class="sk-gruppe sk-untergruppe">
           <legend class="sk-untertitel">{t.abschnittSchwer}</legend>
           <p class="sh-hinweis">{t.schwerHinweis}</p>
           {SCHWER_IDS.map((id) => (
             <label class="sk-wahl"><input type="checkbox" name="schwer" value={id} /><span>{f.karte.schwer[id]}</span></label>
           ))}
         </fieldset>
       </details>
       ```
     - **Abschnitt 3:** Unverändert `Name und Kontakt` (`t.abschnittName`).
     - CSS-Ergänzungen in `SeiteKarte.astro`:
       ```css
       .sk-untertitel { display: block; width: 100%; margin: 0.25rem 0 0; padding: 0; font-size: 1.0625rem; font-weight: 700; color: var(--sh-tinte); }
       .sk-untergruppe { margin-top: 1.25rem; padding-top: 1rem; border-top: 1px solid var(--tfw-divider); }
       .sk-weiter { ... border-radius: var(--sh-radius-klein); }
       ```
     - Auf `.sk-weiter` den aktualisierten Text `t.weiter` (`Bild für Sperrbildschirm speichern` / `Save image for lock screen` / `Enregistrer l’image pour l’écran verrouillé`) verwenden.
- **Zu erhaltendes Verhalten:** Sticky Kartenvorschau + Ausblenden, automatisches Speichern bei jedem `input`, Begrenzung auf 3 Bitten mit klarem Austauschhinweis, nur 1 Abschnitt gleichzeitig offen (`name="sk"` + JS-Fallback), Großanzeige + Anruffunktion + Sperrbildschirm-Generator.
- **Abhängigkeiten:** P1.
- **Randfälle:**
  - Bereits gespeicherte Karten (`STORAGE_KEYS.SPRECHHILFE_KARTE`) mit `kopf: 'eigen'` und angekreuzten `schwer`-Punkten werden in Abschnitt 2 exakt vorausgefüllt und beim Öffnen angezeigt.
  - Wenn 3 Bitten gewählt sind (Standardzustand), ist der Hinweis `t.voll` beim Öffnen von Abschnitt 1 sofort sichtbar und erklärt klar, wie eine Bitte ausgetauscht wird.
- **Konkrete Tests:** `sprechhilfe-karte.test.ts` + neuer Build-Test in `sprechhilfe.test.ts` (genau 3 `<details class="sk-abschnitt">` in allen 9 Sprachen; alle `input[name]` vorhanden).
- **Erwartetes Ergebnis:** 3 klare Abschnitte, volle Abwärtskompatibilität, präzise Sperrbildschirm-Beschriftung.
- **Abnahmekriterien:** Alle 9 Sprachen zeigen exakt 3 Abschnitte; bestehende personalisierte Karten bleiben zu 100 % intakt.

**Prüfpunkt Phase 4:** `ASTRO_TELEMETRY_DISABLED=1 npm run check && npm run lint && ASTRO_TELEMETRY_DISABLED=1 npm run build && npm run test`.

---

### Phase 5: Datensicherung, Hilfe zur Bedienung, Installation, Rückmeldung und Über/Lizenzen

#### Aufgabe P5.1: `SeiteSicherung.astro` vereinfachen & kontextbezogenen Seiten-Reset in `ordnen` ergänzen
- **Ziel:** `Meine Daten sichern` auf Sichern, Laden und (nur bei vorhandenen Daten) Löschen reduzieren; Reihenfolge-Reset von Orts-/Gesprächsseiten in deren `Ordnen`-Modus verlagern.
- **Betroffene Dateien (ändern):**
  - `src/components/sprechhilfe/SeiteSicherung.astro`
  - `src/lib/client/sprechhilfe-zuruecksetzen.ts`
  - `src/components/sprechhilfe/Raster.astro`
  - `src/components/sprechhilfe/SeiteSituation.astro`
  - `src/components/sprechhilfe/SeiteGespraechOrdner.astro`
  - `src/components/SprechhilfeRahmen.astro`
  - `src/lib/client/sprechhilfe-ordnen.ts`
  - `src/lib/sprechhilfe-texte/{de,en,fr,it,sv,es,pt,nl,pl}.ts` (gemäß Abschnitt G)
- **Vorhandener Zustand:**
  - `SeiteSicherung.astro` zeigt `Reihenfolge überall zurücksetzen` (`data-sh-reset-ordnung`), `Einstellungen zurücksetzen` (`data-sh-reset-einstellungen`) und ein auch bei leerem Bestand sichtbares `disabled`-Löschen-Feld.
  - `sprechhilfe-zuruecksetzen.ts:153` fokussiert nach dem Löschen `[data-sh-reset-ordnung]`.
- **Exakte gewünschte Änderung:**
  1. In `src/components/sprechhilfe/SeiteSicherung.astro`:
     - Überschriften `s.titel` (`Sicherung`) und `z.titel` (`Zurücksetzen`), den gesamten `data-sh-reset-ordnung`-Block inkl. `data-sh-reset-ordnung-frage` sowie den Button `data-sh-reset-einstellungen` **entfernen**.
     - `<p class="sh-reset-meldung" data-sh-reset-meldung role="status" tabindex="-1" hidden><span data-sh-reset-text></span></p>` behalten (ohne unbenutzten `data-sh-reset-rueck`-Button).
     - Auf `<button type="button" class="sh-aktion sh-aktion-rot" data-sh-reset-eigenes hidden>` `disabled` durch `hidden` ersetzen (wird per JS nur eingeblendet, wenn eigene Sätze, Fotos oder eine angepasste Karte vorhanden sind!).
     - Bestätigungsansicht `[data-sh-reset-bestaetigen]` unverändert erhalten (mit `Behalten` als blauem Hauptknopf und `Endgültig löschen` rot abgesetzt).
  2. In `src/lib/client/sprechhilfe-zuruecksetzen.ts`:
     - Alle Referenzen auf `data-sh-reset-ordnung`, `data-sh-reset-ordnung-frage`, `data-sh-reset-ordnung-nein`, `data-sh-reset-ordnung-ja`, `data-sh-reset-einstellungen`, `data-sh-reset-rueck` und `setzeZurueck` entfernen (wegen `data-sh-*`-Hook-Vertragstest!).
     - Nicht mehr verwendete Imports (`ZURUECK_EINSTELLUNGEN`, `zeigeAnsicht`) ebenfalls entfernen, damit `npm run lint` (`no-unused-vars`) grün bleibt.
     - In `zeigeBestand()`:
       ```ts
       eigenes.hidden = leer;
       eigenes.disabled = leer;
       bestand.textContent = leer ? '' : [fuelle(t.bestand, z), karte ? t.bestandKarte : ''].filter(Boolean).join(' ');
       ```
     - Nach erfolgreichem Löschen (Zeile 153): statt `el('[data-sh-reset-ordnung]').focus()` fokussieren:
       `meldung.focus();` (mit `tabindex="-1"` auf `data-sh-reset-meldung` – Screenreader und Tastaturnutzer erhalten sofort das Ergebnis!).
  3. Kontextbezogenes Zurücksetzen der Satzreihenfolge auf Orts- und Gesprächsseiten (`SeiteSituation.astro`, `SeiteGespraechOrdner.astro`, `sprechhilfe-ordnen.ts`):
     - In `SeiteSituation.astro` und `SeiteGespraechOrdner.astro` `import { Icon } from 'astro-icon/components';` ergänzen und innerhalb `.sh-ordnen-box` nach `<Raster ... />` hinzufügen:
       ```astro
       <button type="button" class="sh-knopf sh-ordnen-reset" data-sh-ordnen-reset hidden>
         <Icon name="ph:arrow-counter-clockwise-bold" aria-hidden="true" />
         <span>{f.client.seiteZuruecksetzen}</span>
       </button>
       ```
     - In `SprechhilfeRahmen.astro` (im `.sh-ordnen-box`-CSS-Block) ergänzen: `.sh-ordnen-reset { width: 100%; margin-top: 0.75rem; } .sh-ordnen-reset[hidden] { display: none; }`.
     - In `src/lib/client/sprechhilfe-ordnen.ts`:
       - **Wichtig:** `Raster.astro` ordnet die `<li>`-Elemente bereits vor dem ersten Paint um! `Raster.astro:48` trägt bereits `data-sh-nr={ordnung ? i : undefined}`. Durch Ändern auf `data-sh-nr={schluessel ? i : undefined}` trägt jedes `<li>` auf Orts-/Gesprächsseiten seinen ursprünglichen Index in `data-sh-nr`.
       - Beim Klick auf `[data-sh-ordnen-reset]` in `sprechhilfe-ordnen.ts`: `const alles = ladeOrdnung(lies(STORAGE_KEYS.SPRECHHILFE_ORDNUNG)); delete alles[seite]; schreibe(STORAGE_KEYS.SPRECHHILFE_ORDNUNG, JSON.stringify(alles)); raster.dataset.shGemerkt = 'null';`, alle `<li>` nach `Number(a.dataset.shNr) - Number(b.dataset.shNr)` sortiert neu in `raster` anhängen (`raster.append(...)`), `data-sh-ausgeblendet` von jedem `<li>` entfernen, `status.textContent = t.ordnungZurueck` setzen und `zeichne()` aufrufen!
- **Zu erhaltendes Verhalten:** `sprechhilfe-sicherung.ts` (Export & Import aller Daten inkl. alter Navigator-Sicherungen `version: 1`) bleibt unverändert; 800-ms-Löschsperre bleibt aktiv; `ZURUECK_EINSTELLUNGEN` und `ZURUECK_EIGENES` in `sprechhilfe-ordnung.ts` bleiben exportiert.
- **Abhängigkeiten:** P1.
- **Randfälle:**
  - Nutzer ohne eigene Daten sieht auf `Meine Daten sichern` nur `Sicherung erstellen` und `Sicherung laden` (kein verwirrender deaktivierter roter Knopf).
  - Nach Import einer Sicherung feuert `sh-meine-neu` → `zeigeBestand()` blendet `Eigene Daten löschen` sofort ein!
- **Konkrete Tests:** `sprechhilfe-ordnung.test.ts:173-239` aktualisieren (prüft nun `hidden` bei leerem Bestand, `Behalten`, 800-ms-Sperre, Löschen, beschädigte/alte Sicherungen + neuer Test für `data-sh-ordnen-reset` auf `arzt`).
- **Erwartetes Ergebnis:** Übersichtliche, sichere Datensicherung ohne technischen Reset-Ballast.
- **Abnahmekriterien:** Keine toten `data-sh-*`-Hooks; Fokus nach Löschen landet sauber auf Meldung; alte Sicherungsdatei von `schlaganfall-navigator.de` importierbar.

#### Aufgabe P5.2: `SeiteAnleitung.astro` & `sprechhilfe-installieren.ts` nachschärfen
- **Ziel:** Passive Illustrationen klar von der interaktiven Durst-Kachel trennen, 5. Eintrag aus `SeiteAnleitung` entfernen, `prompt()`-Fehlerfall in `sprechhilfe-installieren.ts` absichern.
- **Betroffene Dateien (ändern):**
  - `src/components/sprechhilfe/SeiteAnleitung.astro`
  - `src/lib/client/sprechhilfe-installieren.ts`
  - `src/lib/sprechhilfe-texte/{de,en,fr,it,sv,es,pt,nl,pl}.ts` (Button `oeffnen` / `zurSprechhilfe` auf `Tap for Words öffnen` / `Open Tap for Words` / `Ouvrir Tap for Words`)
- **Exakte gewünschte Änderung:**
  1. In `src/components/sprechhilfe/SeiteAnleitung.astro`:
     - Das 5. `<li>` (Zahnrad + Link `Kacheln ändern`) entfernen.
     - Auf allen 4 verbleibenden `.sh-muster`-Elementen `aria-hidden="true"` setzen.
     - CSS `.sh-muster.sh-kachel` flach und eindeutig passiv gestalten:
       ```css
       .sh-muster.sh-kachel {
         min-height: 6rem;
         border: 1.5px solid var(--tfw-divider);
         border-bottom-width: 1.5px;
         background: var(--tfw-canvas);
         font-size: 1rem;
       }
       ```
     - Link-Text auf `<a href={f.basis} class="sh-knopf-haupt sh-los">{f.hilfeseite.melden.zurSprechhilfe}</a>` nutzt nun `Tap for Words öffnen` / `Open Tap for Words` / `Ouvrir Tap for Words`.
  2. In `src/lib/client/sprechhilfe-installieren.ts`:
     - `installiere()` liefert `Promise<boolean>` (`true` wenn Dialog angezeigt wurde, `false` bei Fehler/Abbruch vor Anzeige):
       ```ts
       async function installiere(): Promise<boolean> {
         const jetzt = angebot;
         if (!jetzt) return false;
         angebot = null;
         beobachter.forEach((f) => f());
         try {
           await jetzt.prompt();
           const wahl = await jetzt.userChoice.catch(() => undefined);
           trackUmami('sprechhilfe-install-knopf', { ergebnis: wahl?.outcome ?? 'unbekannt' });
           return true;
         } catch {
           return false;
         }
       }
       ```
     - Im Click-Handler von `direkt`:
       ```ts
       direkt.addEventListener(
         'click',
         async (e) => {
           if (!angebot) return;
           e.preventDefault();
           const ok = await installiere();
           if (!ok) {
             const ziel = direkt.getAttribute('href');
             if (ziel) location.href = ziel;
           }
         },
         { signal },
       );
       ```
- **Zu erhaltendes Verhalten:** Interaktive Durst-Kachel ohne Verlaufseintrag, native Browserinstallation bei verfügbarem `beforeinstallprompt`, QR-Code am Desktop, iOS/Android-Anleitungen, Ausblenden nach Installation.
- **Abhängigkeiten:** P1.
- **Randfälle:** Wenn Nutzer den nativen Chrome-Install-Dialog abbricht, ist `angebot === null` und ein zweiter Tipp öffnet sauber `SeiteInstall.astro` mit den manuellen Schritten; kein hängenbleibender Backdrop.
- **Konkrete Tests:** Unit-/JSDOM-Test für `installHilfe` (Erfolg, Abbruch, Fehlerfall mit Fallback auf `href`, `standalone`-Ausblendung).
- **Erwartetes Ergebnis:** Klare Trennung interaktiv vs. passiv; fehlertoleranter Installationsfluss.
- **Abnahmekriterien:** Genau 4 passive Beispiele auf `SeiteAnleitung`; `installiere()` räumt `angebot` immer im `finally`/vor `prompt()` auf.

#### Aufgabe P5.3: `SeiteRueckmeldung.astro` & `sprechhilfe-rueckmeldung.ts` vereinfachen
- **Ziel:** Schnelle Rückmeldung ohne Schreibhürde (optionale Nachricht/E-Mail progressiv aufklappbar) und verlässliche Antwortprüfung.
- **Betroffene Dateien (ändern):**
  - `src/components/sprechhilfe/SeiteRueckmeldung.astro`
  - `src/lib/client/sprechhilfe-rueckmeldung.ts`
  - `src/lib/kontakt.ts` (Betreff `[Tap for Words]` statt `[Sprechhilfe]`)
  - `src/lib/sprechhilfe-texte/{de,en,fr,it,sv,es,pt,nl,pl}.ts` (gemäß Abschnitt G: `detailsKnopf`, EN `Something is not working`, FR `Quelque chose ne fonctionne pas`)
- **Exakte gewünschte Änderung:**
  1. In `src/components/sprechhilfe/SeiteRueckmeldung.astro`:
     - Um `textarea` (`#sh-melden-text`) und `input[type="email"]` (`#sh-melden-email`) einen Wrapper legen:
       ```astro
       <button type="button" class="sh-melden-mehr" data-sh-melden-details-auf aria-expanded="false" aria-controls="sh-melden-details" hidden>
         <Icon name="ph:plus-bold" aria-hidden="true" />
         <span>{m.detailsKnopf}</span>
       </button>
       <div class="sh-melden-details" id="sh-melden-details" data-sh-melden-details>
         <label for="sh-melden-text">{m.text}</label>
         <p id="sh-melden-hilfe">{m.textHilfe}</p>
         <textarea id="sh-melden-text" name="nachricht" rows="4" maxlength={MAX_NACHRICHT} aria-describedby="sh-melden-hilfe"></textarea>
         <label for="sh-melden-email">{m.email}</label>
         <input id="sh-melden-email" type="email" name="email" autocomplete="email" maxlength={MAX_KURZ} />
       </div>
       ```
     - **Progressive Enhancement:** Ohne JS bleiben die Felder sichtbar und der Aufklappknopf `hidden`. Mit JS blendet `rueckmeldung()` den Aufklappknopf ein und klappt `sh-melden-details` initial zu.
     - Button-Style `.sh-melden-mehr`: `display: inline-flex; align-items: center; gap: 0.5rem; min-height: 44px; padding: 0.25rem 0; border: 0; background: transparent; color: var(--tfw-primary-active); font: inherit; font-weight: 700; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; justify-self: start;` (bei `[hidden] { display: none; }`).
  2. In `src/lib/client/sprechhilfe-rueckmeldung.ts`:
     - Aufklapplogik ergänzen:
       ```ts
       const detailsKnopf = form.querySelector<HTMLButtonElement>('[data-sh-melden-details-auf]');
       const details = form.querySelector<HTMLElement>('[data-sh-melden-details]');
       if (detailsKnopf && details) {
         details.hidden = true;
         detailsKnopf.hidden = false;
         detailsKnopf.addEventListener(
           'click',
           () => {
             const offen = details.hidden;
             details.hidden = !offen;
             detailsKnopf.setAttribute('aria-expanded', String(offen));
             if (offen) form.querySelector<HTMLTextAreaElement>('#sh-melden-text')?.focus();
           },
           { signal },
         );
       }
       ```
     - Bei der Antwortprüfung (Zeile 48) sicherstellen, dass `antwort.ok` UND (sofern JSON) `daten?.ok !== false` gilt:
       ```ts
       const ergebnis = await antwort.json().catch(() => null) as { ok?: boolean } | null;
       if (!antwort.ok || (ergebnis !== null && ergebnis.ok === false)) return nochmal(form.dataset.fehlerServer);
       ```
- **Zu erhaltendes Verhalten:** Auswahl einer Kategorie genügt zum Absenden; kein automatischer Versand bei Radioklick; Problem-Unterkategorien erscheinen nur bei `problem`; E-Mail-Validierung und Fehlerzustände bleiben voll intakt.
- **Abhängigkeiten:** P1.
- **Randfälle:** Falls E-Mail-Validierung fehlschlägt während `details` zugeklappt wäre (kann nicht passieren, weil leer erlaubt ist; falls vorab gefüllt und zugeklappt, bei `email`-Fehler `details.hidden = false` setzen!).
- **Konkrete Tests:** Bestehende + erweiterte Tests in `sprechhilfe-bedienung.test.ts:554-604` (ohne echten Versand, mit `vi.stubGlobal('fetch', ...)`).
- **Erwartetes Ergebnis:** `Senden` ist sofort ohne Scrollen erreichbar; optionale Felder mit einem Tipp verfügbar.
- **Abnahmekriterien:** Keine `<details>`-Elemente auf `SeiteRueckmeldung`; Versand ohne Text funktioniert in 2 Tipps; Fehler bei `{ ok: false }` wird abgefangen.

#### Aufgabe P5.4: `SeiteInfo.astro` kürzen, `SeiteLizenzen.astro` erstellen und `sprechhilfe-ueber.ts` bereinigen
- **Ziel:** Ruhige, kurze In-App-Infoseite nach Abschnitt 19; Auslagerung aller technischen Stimmen-/Lizenztexte auf `SeiteLizenzen.astro`; Bereinigung falscher Sprachhinweise und unbestätigter Gemeinnützigkeitsangaben.
- **Betroffene Dateien:**
  - `src/components/sprechhilfe/SeiteInfo.astro` (ändern)
  - `src/components/sprechhilfe/SeiteLizenzen.astro` (NEU)
  - `src/lib/sprechhilfe-ueber.ts` (ändern)
  - `src/lib/sprechhilfe-texte/{de,en,fr,it,sv,es,pt,nl,pl}.ts` (gemäß Abschnitt G)
- **Exakte gewünschte Änderung:**
  1. `src/components/sprechhilfe/SeiteInfo.astro` umbauen:
     ```astro
     ---
     import { Icon } from 'astro-icon/components';
     import SprechhilfeRahmen from '../SprechhilfeRahmen.astro';
     import Weg from './Weg.astro';
     import { sprechhilfe, type Sprache } from '../../lib/sprechhilfe';
     import { weltTexte } from '../../lib/sprechhilfe-welt';
     import { rechtlichePfade } from '../../lib/rechtliches';
     interface Props { sprache: Sprache }
     const { sprache } = Astro.props;
     const f = sprechhilfe(sprache);
     const t = f.hilfeseite;
     const i = t.info;
     const w = weltTexte(sprache);
     const recht = rechtlichePfade(sprache);
     ---
     <SprechhilfeRahmen
       sprache={sprache}
       seite="info"
       title={t.bereiche.info.title}
       description={t.bereiche.info.description}
       ueberschrift={t.bereiche.info.titel}
       zurueckHref={f.pfade.hilfeInfo}
       jaNein={false}
       dock={false}
       zahnrad={false}
     >
       <p class="sh-info-lede">{i.einleitung}</p>
       <ul class="sh-info-punkte" role="list">
         {i.punkte.map((p) => <li><Icon name="ph:check-bold" aria-hidden="true" /><span>{p}</span></li>)}
       </ul>
       <p class="sh-info-lokal">{i.lokal}</p>
       <p class="sh-info-grenze">{w.fuss.abgrenzung}</p>
       <ul class="sh-wege" role="list">
         <li><Weg href={w.pfade.ueber} label={t.bereiche.info.titel} target="_blank" rel="noopener" /></li>
         <li><Weg href={w.pfade.forschung} label={w.forschungFremdsprache ? `${w.nav.forschung} (English)` : w.nav.forschung} hreflang={w.forschungFremdsprache ? 'en' : undefined} target="_blank" rel="noopener" /></li>
         <li><Weg href={f.pfade.lizenzen} label={t.bereiche.lizenzen.titel} /></li>
         <li><Weg href={recht.datenschutz} label={t.links.datenschutz} hreflang={recht.fremd} /></li>
         <li><Weg href={recht.impressum} label={t.links.impressum} hreflang={recht.fremd} /></li>
       </ul>
     </SprechhilfeRahmen>
     ```
     *Hinweis:* In `Weg.astro` die Props um `hreflang?: string; target?: string; rel?: string;` erweitern (oder `HTMLAttributes<'a'>` übernehmen), damit `target="_blank"`, `rel="noopener"` und `hreflang` sauber durchgereicht werden! In `SeiteInfo.astro` dieselben scoped `.sh-wege`-Styles wie in `SeiteHilfe.astro` übernehmen, damit die 5 Links als einheitliche weiße Liste erscheinen.
  2. `src/components/sprechhilfe/SeiteLizenzen.astro` NEU erstellen:
     - `seite="lizenzen"`, `zurueckHref={f.pfade.info}`, `dock={false}`, `zahnrad={false}`, `jaNein={false}`.
     - Enthält:
       - Sachlichen Herkunftshinweis (`w.fuss.anbieter` mit Link auf `w.fuss.anbieterPfad`, wie im Footer).
       - Wenn `stimmenDer(sprache).length > 0`: die bestehende Stimmen-Attributionsliste (Piper / Kokoro-82M / Datensatz / Lizenz / Hi-Fi TTS CC BY 4.0) – 1:1 aus dem bisherigen `SeiteInfo.astro` übernommen.
       - Den bestehenden eSpeak-NG-Hinweis (GPL-3.0 + Quellcode-Link) – 1:1 übernommen (wenn `stimmenDer(sprache).some(s => s.ladbar)` oder allgemein für alle Sprachen mit Offline-Stimmen; für Sprachen ohne gebündelte Stimmen sachlicher Hinweis, dass Gerätestimmen verwendet werden).
  3. In `src/lib/sprechhilfe-ueber.ts`:
     - Zeile 268 (`fr`): `datenschutzLink: 'Protection des données (en anglais)'` (statt `(en allemand)`).
     - Zeile 378 (`en`): `datenschutzLink: 'Privacy policy'` (statt `(in German)`).
     - Zeilen 453, 475, 497, 541 (`UEBER_SEITE[de|en|fr|sv].entstehungText`): Unbestätigte Gemeinnützigkeitsangaben entfernen und sachliche Herkunft nach Brand Styleguide formulieren:
       - `de`: `'Tap for Words ist aus dem Projekt Schlaganfall Navigator und persönlicher Erfahrung mit einem Schlaganfall entstanden.'`
       - `en`: `'Tap for Words grew out of the Schlaganfall Navigator project and personal experience of stroke.'`
       - `fr`: `'Tap for Words est né du projet Schlaganfall Navigator et d’une expérience personnelle d’AVC.'`
       - `sv`: `'Tap for Words har vuxit fram ur projektet Schlaganfall Navigator och egen erfarenhet av stroke.'`
     - Überschriften/Titel von `UEBER_SEITE[de|en|fr]` auf `Tap for Words` harmonisieren (z. B. `de.ueberschrift: 'Über Tap for Words'`, `en.ueberschrift: 'About Tap for Words'`, `fr.ueberschrift: 'À propos de Tap for Words'`).
     - In `fr.ts:265`: `tafelseite.title` auf `'Tap for Words | Aide à la communication gratuite pour l’aphasie'` aktualisieren (einheitlich mit DE/EN).
- **Zu erhaltendes Verhalten:** Alle Open-Source-/Datensatz-Lizenzen (CC BY 4.0, CC BY-SA 4.0, CC0 1.0, Apache 2.0, GPL-3.0) bleiben vollständig verlinkt und sogar offline erreichbar. Keine Behauptung einer eigenen Open-Source-Lizenz oder Gemeinnützigkeit.
- **Abhängigkeiten:** P1.1.
- **Randfälle:** Sprachen ohne gebündelte Stimmen (`es`, `pt`, `nl`, `pl`): `stimmenDer(sprache)` ist leer; `SeiteLizenzen.astro` zeigt dann keine leere `<ul>`, sondern den sachlichen Hinweis auf lokale Gerätestimmen + Herkunft.
- **Konkrete Tests:** `sprechhilfe.test.ts` (Zeilen 490-507, 578-586) aktualisieren und prüfen: keine Piper/Kokoro/eSpeak-Begriffe mehr auf `SeiteInfo`, alle Attributionen auf `SeiteLizenzen` vorhanden, keine verbotenen Begriffe („gemeinnützig“, „non-profit“, „à but non lucratif“) in `sprechhilfe-ueber.ts`.
- **Erwartetes Ergebnis:** Kurze, verständliche `Über Tap for Words`-Seite; saubere Lizenzen-Unterseite.
- **Abnahmekriterien:** Alle 5 Links auf `SeiteInfo` funktionieren in allen 9 Sprachen; FR verlinkt auf `/fr/aide-a-la-communication-contexte/` (ohne Sprachwechsel) und transparent auf `/en/privacy/` + `/en/legal-notice/` mit `(en anglais)`.

**Prüfpunkt Phase 5:** `ASTRO_TELEMETRY_DISABLED=1 npm run check && npm run lint && ASTRO_TELEMETRY_DISABLED=1 npm run build && npm run test`.

---

### Phase 6: Übersetzungsprüfung, SW-Cache-Bump, Integration und visuelle Abnahme

#### Aufgabe P6.1: Vollständige 9-Sprachen-Synchronisation, SW-Version-Bump und Abschlussabnahme
- **Ziel:** Alle 9 Sprachdateien gegen Abschnitt G verifizieren, Service-Worker-Cache-Versionen final hochzählen, kompletten Build + Testlauf + Browser-Screenshots (DE & FR, 320/375/390/430 px & Desktop) durchführen.
- **Betroffene Dateien (ändern):**
  - `src/lib/sprechhilfe-worker.ts` (finale `CACHE`-Versionen für alle 9 Sprachen erhöhen)
  - `src/lib/sprechhilfe-texte/{de,en,fr,it,sv,es,pt,nl,pl}.ts` (Verifikation Vollständigkeit)
- **Konkrete Tests:**
  1. `ASTRO_TELEMETRY_DISABLED=1 npm run check`
  2. `npm run lint`
  3. `ASTRO_TELEMETRY_DISABLED=1 npm run build`
  4. `npm run test` (0 Fehler, **0 übersprungene Tests**)
  5. Lokale Vorschau (`npx astro preview`) im Browser prüfen (alle geänderten Ansichten auf DE und FR bei 320 px, 375 px, 390 px, 430 px, 1280 px, Querformat und 200 % Schriftgröße).
- **Erwartetes Ergebnis:** Vollständig grüne Pipeline, saubere Vorher-Nachher-Screenshots, Abnahmebericht mit klarer Trennung nach Prüfart (Codeprüfung / Automatisiert / Browser / Echte Geräte / Offen).
- **Abnahmekriterien:** Alle P0- und P1-Kriterien aus Abschnitt I und K erfüllt.

---

## G. Übersetzungsmatrix für alle 9 Sprachen

**Regeln für den Implementierungsagenten:**
- Alle neuen und geänderten Werte 1:1 aus den folgenden Tabellen übernehmen.
- `SprechhilfeTexte` wird aus `de.ts` abgeleitet: Neue Schlüssel (`NEU`) in **allen 9 Dateien** ergänzen; ersetzte Schlüssel (`karteseite.abschnittBitten`, `karteseite.abschnittSatz`) entweder in allen 9 Dateien entfernen oder ungenutzt belassen (Empfehlung: in allen 9 Dateien durch `abschnittHilft`, `abschnittUeberMich` und `unterSatz` ersetzen).
- **Markenname `Tap for Words` niemals übersetzen.**
- **Keine Gedankenstriche (`—`, `–`)** verwenden.
- Sprachen mit **`[Muttersprachliche Prüfung offen]`** sind `it`, `sv`, `es`, `pt`, `nl`, `pl`.

### Tabelle 1: Neue Slugs (`slugs` in `src/lib/sprechhilfe-texte/<lang>.ts`)

| Schlüssel | `de` | `en` | `fr` | `it` ⚠️ | `sv` ⚠️ | `es` ⚠️ | `pt` ⚠️ | `nl` ⚠️ | `pl` ⚠️ |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `slugs.hilfeInfo` | `informationen` | `information` | `informations` | `supporto` | `hjalp-och-info` | `informacion` | `informacoes` | `informatie` | `informacje` |
| `slugs.lizenzen` | `lizenzen` | `licences` | `licences` | `licenze` | `licenser` | `licencias` | `licencas` | `licenties` | `licencje` |

### Tabelle 2: Einstellungsübersicht & Hilfe-Unterseiten (`hilfeseite.bereiche.*`, `meineseite.bereich`, `karteseite.eintrag`, `hilfeseite.melden.titel`)

| Schlüssel | `de` | `en` | `fr` | `it` ⚠️ | `sv` ⚠️ | `es` ⚠️ | `pt` ⚠️ | `nl` ⚠️ | `pl` ⚠️ |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `meineseite.bereich` | `Kacheln ändern` | `Edit tiles` | `Modifier les cases` | `Modifica caselle` | `Ändra rutor` | `Editar tarjetas` | `Editar cartões` | `Kaarten aanpassen` | `Edytuj karty` |
| `karteseite.eintrag` | `Aphasiekarte anpassen` | `Customize aphasia card` | `Personnaliser ma carte aphasie` | `Personalizza la scheda afasia` | `Anpassa afasikortet` | `Personalizar tarjeta de afasia` | `Personalizar cartão de afasia` | `Afasiekaart aanpassen` | `Dostosuj kartę afazji` |
| `karteseite.ueberschrift` | `Aphasie\u00adkarte anpassen` | `Customize aphasia card` | `Personnaliser ma carte aphasie` | `Personalizza la scheda afasia` | `Anpassa afasikortet` | `Personalizar tarjeta de afasia` | `Personalizar cartão de afasia` | `Afasiekaart aanpassen` | `Dostosuj kartę afazji` |
| `hilfeseite.bereiche.ton.titel` | `Stimme` | `Voice` | `Voix` | `Voce` | `Röst` | `Voz` | `Voz` | `Stem` | `Głos` |
| `hilfeseite.bereiche.anzeige.titel` | `Kacheln oder Liste` | `Tiles or list` | `Cases ou liste` | `Caselle o elenco` | `Rutor eller lista` | `Tarjetas o lista` | `Cartões ou lista` | `Kaarten of lijst` | `Karty lub lista` |
| `hilfeseite.gruppen.hilfe` | `Hilfe und Informationen` | `Help and information` | `Aide et informations` | `Aiuto e informazioni` | `Hjälp och information` | `Ayuda e información` | `Ajuda e informações` | `Hulp en informatie` | `Pomoc i informacje` |
| `hilfeseite.bereiche.hilfeInfo.titel` | `Hilfe und Informationen` | `Help and information` | `Aide et informations` | `Aiuto e informazioni` | `Hjälp och information` | `Ayuda e información` | `Ajuda e informações` | `Hulp en informatie` | `Pomoc i informacje` |
| `hilfeseite.bereiche.hilfeInfo.title` | `Tap for Words: Hilfe und Informationen` | `Tap for Words: Help and information` | `Tap for Words : Aide et informations` | `Tap for Words: Aiuto e informazioni` | `Tap for Words: Hjälp och information` | `Tap for Words: Ayuda e información` | `Tap for Words: Ajuda e informações` | `Tap for Words: Hulp en informatie` | `Tap for Words: Pomoc i informacje` |
| `hilfeseite.bereiche.hilfeInfo.description` | `Bedienung, Startbildschirm, Tonhilfe, Datensicherung, Rückmeldung und Informationen zu Tap for Words.` | `How to use Tap for Words, add to home screen, sound help, backup, feedback and information.` | `Mode d’emploi, écran d’accueil, aide audio, sauvegarde, avis et informations sur Tap for Words.` | `Guida all’uso, schermata Home, aiuto audio, copia di sicurezza, feedback e informazioni su Tap for Words.` | `Hjälp att använda Tap for Words, hemskärm, ljudhjälp, säkerhetskopia, synpunkter och information.` | `Guía de uso, pantalla de inicio, ayuda de sonido, copia de seguridad, comentarios e información sobre Tap for Words.` | `Guia de uso, tela inicial, ajuda de som, backup, retorno e informações sobre Tap for Words.` | `Uitleg, beginscherm, geluidshulp, back-up, feedback en informatie over Tap for Words.` | `Instrukcja, ekran główny, pomoc z dźwiękiem, kopia zapasowa, opinie i informacje o Tap for Words.` |
| `hilfeseite.bereiche.anleitung.titel` | `Hilfe zur Bedienung` | `How to use` | `Comment utiliser l’application` | `Come si usa` | `Så fungerar det` | `Cómo usarla` | `Como usar` | `Hoe het werkt` | `Jak korzystać` |
| `hilfeseite.bereiche.install.titel` | `Zum Startbildschirm hinzufügen` | `Add to home screen` | `Ajouter à l’écran d’accueil` | `Aggiungi alla schermata Home` | `Lägg till på hemskärmen` | `Añadir a la pantalla de inicio` | `Adicionar à tela inicial` | `Toevoegen aan beginscherm` | `Dodaj do ekranu głównego` |
| `hilfeseite.keinTon` | `Kein Ton zu hören?` | `No sound?` | `Pas de son ?` | `Nessun audio?` | `Inget ljud?` | `¿Sin sonido?` | `Sem som?` | `Geen geluid?` | `Brak dźwięku?` |
| `hilfeseite.bereiche.sicherung.titel` | `Meine Daten sichern` | `Back up my data` | `Sauvegarder mes données` | `Salva i miei dati` | `Säkerhetskopiera mina data` | `Guardar mis datos` | `Fazer backup dos meus dados` | `Mijn gegevens opslaan` | `Kopia moich danych` |
| `hilfeseite.melden.titel` | `Rückmeldung geben` | `Give feedback` | `Donner votre avis` | `Invia un feedback` | `Ge synpunkter` | `Enviar comentarios` | `Enviar retorno` | `Feedback geven` | `Przekaż opinię` |
| `hilfeseite.bereiche.info.titel` | `Über Tap for Words` | `About Tap for Words` | `À propos de Tap for Words` | `Informazioni su Tap for Words` | `Om Tap for Words` | `Acerca de Tap for Words` | `Sobre o Tap for Words` | `Over Tap for Words` | `O Tap for Words` |
| `hilfeseite.bereiche.lizenzen.titel` | `Technische Informationen und Lizenzen` | `Technical information and licences` | `Informations techniques et licences` | `Informazioni tecniche e licenze` | `Teknisk information och licenser` | `Información técnica y licencias` | `Informações técnicas e licenças` | `Technische informatie en licenties` | `Informacje techniczne i licencje` |
| `hilfeseite.bereiche.lizenzen.title` | `Tap for Words: Technische Informationen und Lizenzen` | `Tap for Words: Technical information and licences` | `Tap for Words : Informations techniques et licences` | `Tap for Words: Informazioni tecniche e licenze` | `Tap for Words: Teknisk information och licenser` | `Tap for Words: Información técnica y licencias` | `Tap for Words: Informações técnicas e licenças` | `Tap for Words: Technische informatie en licenties` | `Tap for Words: Informacje techniczne i licencje` |
| `hilfeseite.bereiche.lizenzen.description` | `Verwendete Stimmen, Sprachmodelle und Open-Source-Lizenzen von Tap for Words.` | `Voices, speech models and open-source licences used by Tap for Words.` | `Voix, modèles vocaux et licences open source utilisés par Tap for Words.` | `Voci, modelli vocali e licenze open source utilizzati da Tap for Words.` | `Röster, röstmodeller och licenser med öppen källkod som används i Tap for Words.` | `Voces, modelos de voz y licencias de código abierto usados en Tap for Words.` | `Vozes, modelos de voz e licenças de código aberto usados no Tap for Words.` | `Stemmen, spraakmodellen en opensourcelicenties die Tap for Words gebruikt.` | `Głosy, modele mowy i licencje open source używane w Tap for Words.` |

### Tabelle 3: Stimme & Tempo (`hilfeseite.*`)

| Schlüssel | `de` | `en` | `fr` | `it` ⚠️ | `sv` ⚠️ | `es` ⚠️ | `pt` ⚠️ | `nl` ⚠️ | `pl` ⚠️ |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `hilfeseite.testen` | `Stimme anhören` | `Listen to voice` | `Écouter la voix` | `Ascolta la voce` | `Lyssna på rösten` | `Escuchar la voz` | `Ouvir a voz` | `Stem beluisteren` | `Posłuchaj głosu` |
| `hilfeseite.langsamerSprechen` (NEU) | `Langsamer sprechen` | `Speak more slowly` | `Parler plus lentement` | `Parla più lentamente` | `Tala långsammare` | `Hablar más despacio` | `Falar mais devagar` | `Langzamer spreken` | `Mów wolniej` |
| `hilfeseite.tempoSonderSchnell` (NEU) | `Aktuelles Tempo: Schnell.` | `Current speed: Fast.` | `Vitesse actuelle : Rapide.` | `Velocità attuale: Veloce.` | `Nuvarande tempo: Snabb.` | `Velocidad actual: Rápido.` | `Velocidade atual: Rápido.` | `Huidig tempo: Snel.` | `Obecne tempo: Szybko.` |
| `hilfeseite.tempoStandard` (NEU) | `Auf Standard zurücksetzen` | `Reset to standard` | `Revenir à la vitesse normale` | `Ripristina velocità normale` | `Återställ till normal` | `Restablecer a normal` | `Voltar ao normal` | `Terug naar normaal` | `Przywróć normalne` |
| `hilfeseite.ohneNetzTon` | `Ob die Stimme auch ohne Netz spricht, hängt vom Gerät ab. Testen Sie es einmal im Flugmodus mit „Stimme anhören“.` | `Whether the voice also works offline depends on the device. Try it once in flight mode with “Listen to voice”.` | `Que la voix fonctionne aussi hors ligne dépend de l’appareil. Essayez une fois en mode avion avec « Écouter la voix ».` | `Il funzionamento offline della voce dipende dal dispositivo. Provi una volta in modalità aereo con « Ascolta la voce ».` | `Om rösten fungerar utan nät beror på enheten. Prova i flygplansläge med ”Lyssna på rösten”.` | `Que la voz funcione sin conexión depende del dispositivo. Pruébelo en modo avión con «Escuchar la voz».` | `O funcionamento offline da voz depende do dispositivo. Teste em modo avião com «Ouvir a voz».` | `Of de stem ook zonder internet werkt, hangt af van het apparaat. Test dit in vliegtuigstand met ‘Stem beluisteren’.` | `Działanie głosu bez sieci zależy od urządzenia. Sprawdź to w trybie samolotowym przyciskiem „Posłuchaj głosu”.` |

### Tabelle 4: Kacheln ändern, Aphasiekarte, Datensicherung, Rückmeldung, Anleitung, Über

| Schlüssel | `de` | `en` | `fr` | `it` ⚠️ | `sv` ⚠️ | `es` ⚠️ | `pt` ⚠️ | `nl` ⚠️ | `pl` ⚠️ |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `meineseite.neueKachel` | `Eigenen Satz hinzufügen` | `Add your own phrase` | `Ajouter une phrase` | `Aggiungi una frase` | `Lägg till egen mening` | `Añadir frase propia` | `Adicionar frase própria` | `Eigen zin toevoegen` | `Dodaj własne zdanie` |
| `meineseite.sortierHilfe` | `Am Griff ziehen oder mit „Nach oben“ und „Nach unten“ verschieben.` | `Drag the handle or use “Move up” and “Move down”.` | `Faites glisser la poignée ou utilisez « Monter » et « Descendre ».` | `Trascini la maniglia o usi « Sposta su » e « Sposta giù ».` | `Dra i handtaget eller använd ”Flytta upp” och ”Flytta ned”.` | `Arrastre el asa o use «Subir» y «Bajar».` | `Arraste a alça ou use «Subir» e «Descer».` | `Sleep aan de greep of gebruik ‘Omhoog’ en ‘Omlaag’.` | `Przeciągnij uchwyt lub użyj przycisków „W górę” i „W dół”.` |
| `client.seiteZuruecksetzen` (NEU) | `Reihenfolge zurücksetzen` | `Reset order` | `Réinitialiser l’ordre` | `Ripristina ordine` | `Återställ ordning` | `Restablecer orden` | `Redefinir ordem` | `Volgorde herstellen` | `Przywróć kolejność` |
| `karteseite.abschnittHilft` (NEU) | `Was mir beim Gespräch hilft` | `What helps me communicate` | `Ce qui m’aide à communiquer` | `Cosa mi aiuta a comunicare` | `Det som hjälper mig i samtalet` | `Qué me ayuda a comunicarme` | `O que me ajuda a conversar` | `Wat mij helpt in het gesprek` | `Co mi pomaga w rozmowie` |
| `karteseite.abschnittUeberMich` (NEU) | `Über mich` | `About me` | `À propos de moi` | `Su di me` | `Om mig` | `Sobre mí` | `Sobre mim` | `Over mij` | `O mnie` |
| `karteseite.unterSatz` (NEU) | `Erster Satz` | `First sentence` | `Première phrase` | `Prima frase` | `Första meningen` | `Primera frase` | `Primeira frase` | `Eerste zin` | `Pierwsze zdanie` |
| `karteseite.weiter` | `Bild für Sperrbildschirm speichern` | `Save image for lock screen` | `Enregistrer l’image pour l’écran verrouillé` | `Salva immagine per blocco schermo` | `Spara bild till låsskärmen` | `Guardar imagen para pantalla de bloqueo` | `Salvar imagem para tela de bloqueio` | `Afbeelding voor toegangsscherm opslaan` | `Zapisz obraz na ekran blokady` |
| `karteseite.voll` | `Höchstens 3 Bitten möglich. Tippen Sie erst eine gewählte Bitte ab, um eine andere zu wählen.` | `You can choose up to 3 requests. Untick one first to choose another.` | `3 demandes maximum. Décochez-en d’abord une pour en choisir une autre.` | `Massimo 3 richieste. Ne deselezioni prima una per sceglierne un’altra.` | `Högst 3 önskemål. Avmarkera ett först för att välja ett annat.` | `Máximo 3 peticiones. Desmarque antes una para elegir otra.` | `No máximo 3 pedidos. Desmarque um primeiro para escolher outro.` | `Maximaal 3 verzoeken. Zet er eerst een uit om een ander te kiezen.` | `Maksymalnie 3 prośby. Najpierw odznacz jedną, aby wybrać inną.` |
| `hilfeseite.sicherung.erstellen` | `Sicherung erstellen` | `Create backup` | `Créer une sauvegarde` | `Crea copia` | `Skapa kopia` | `Crear copia` | `Criar backup` | `Back-up maken` | `Utwórz kopię` |
| `hilfeseite.sicherung.laden` | `Sicherung laden` | `Restore backup` | `Restaurer une sauvegarde` | `Ripristina copia` | `Återställ kopia` | `Restaurar copia` | `Restaurar backup` | `Back-up terugzetten` | `Przywróć kopię` |
| `hilfeseite.sicherung.ladenText` | `Sicherungsdatei öffnen. Eigene Sätze und Fotos bleiben; Karte und Reihenfolge werden übernommen.` | `Import a backup file. Your phrases and photos stay; card and tile order are replaced.` | `Importer un fichier de sauvegarde. Vos phrases et photos restent ; la carte et l’ordre sont remplacés.` | `Importa un file di copia. Frasi e foto restano; scheda e ordine vengono sostituiti.` | `Öppna en kopia. Egna meningar och foton behålls; kort och ordning ersätts.` | `Importar archivo de copia. Sus frases y fotos se mantienen; tarjeta y orden se reemplazan.` | `Importar arquivo de backup. Suas frases e fotos ficam; cartão e ordem são substituídos.` | `Back-upbestand openen. Eigen zinnen en foto’s blijven; kaart en volgorde worden vervangen.` | `Wczytaj plik kopii. Twoje zdania i zdjęcia zostają; karta i kolejność zostaną zastąpione.` |
| `hilfeseite.zuruecksetzen.eigenes` | `Eigene Daten löschen` | `Delete my data` | `Supprimer mes données` | `Elimina i miei dati` | `Radera mina data` | `Borrar mis datos` | `Apagar meus dados` | `Mijn gegevens wissen` | `Usuń moje dane` |
| `hilfeseite.melden.arten` | `['Gefällt mir', 'Etwas klappt nicht', 'Ich habe eine Idee']` | `['I like it', 'Something is not working', 'I have an idea']` | `['Ça me plaît', 'Quelque chose ne fonctionne pas', 'J’ai une idée']` | `['Mi piace', 'Qualcosa non funziona', 'Ho un’idea']` | `['Jag gillar det', 'Något fungerar inte', 'Jag har en idé']` | `['Me gusta', 'Algo no funciona', 'Tengo una idea']` | `['Gostei', 'Algo não funciona', 'Tenho uma ideia']` | `['Ik vind het fijn', 'Er werkt iets niet', 'Ik heb een idee']` | `['Podoba mi się', 'Coś nie działa', 'Mam pomysł']` |
| `hilfeseite.melden.detailsKnopf` (NEU) | `Nachricht oder E-Mail hinzufügen (freiwillig)` | `Add message or email (optional)` | `Ajouter un message ou un e-mail (facultatif)` | `Aggiungi messaggio o e-mail (facoltativo)` | `Lägg till meddelande eller e-post (valfritt)` | `Añadir mensaje o correo (opcional)` | `Adicionar mensagem ou e-mail (opcional)` | `Bericht of e-mail toevoegen (optioneel)` | `Dodaj wiadomość lub e-mail (opcjonalnie)` |
| `hilfeseite.melden.zurSprechhilfe` | `Tap for Words öffnen` | `Open Tap for Words` | `Ouvrir Tap for Words` | `Apri Tap for Words` | `Öppna Tap for Words` | `Abrir Tap for Words` | `Abrir Tap for Words` | `Tap for Words openen` | `Otwórz Tap for Words` |
| `hilfeseite.info.einleitung` | `Tap for Words hilft Ihnen, sich mitzuteilen, wenn Worte schwer zu finden sind.` | `Tap for Words helps you communicate when words are difficult to find.` | `Tap for Words vous aide à communiquer lorsque les mots sont difficiles à trouver.` | `Tap for Words La aiuta a comunicare quando è difficile trovare le parole.` | `Tap for Words hjälper dig att kommunicera när orden är svåra att hitta.` | `Tap for Words le ayuda a comunicarse cuando cuesta encontrar las palabras.` | `Tap for Words ajuda você a se comunicar quando é difícil encontrar as palavras.` | `Tap for Words helpt u communiceren wanneer woorden moeilijk te vinden zijn.` | `Tap for Words pomaga w porozumiewaniu się, gdy trudno znaleźć słowa.` |
| `hilfeseite.info.punkte` | `['Kostenlos', 'Werbefrei', 'Ohne Anmeldung']` | `['Free', 'Ad-free', 'No sign-up']` | `['Gratuit', 'Sans publicité', 'Sans inscription']` | `['Gratis', 'Senza pubblicità', 'Senza registrazione']` | `['Gratis', 'Reklamfri', 'Ingen inloggning']` | `['Gratuito', 'Sin anuncios', 'Sin registro']` | `['Gratuito', 'Sem anúncios', 'Sem cadastro']` | `['Gratis', 'Zonder reclame', 'Zonder account']` | `['Bezpłatne', 'Bez reklam', 'Bez rejestracji']` |
| `hilfeseite.info.lokal` (NEU) | `Ihre eigenen Sätze, Fotos, Aphasiekarte und Einstellungen werden nur auf diesem Gerät gespeichert.` | `Your own phrases, photos, aphasia card and settings are saved only on this device.` | `Vos phrases, photos, votre carte aphasie et vos réglages sont enregistrés uniquement sur cet appareil.` | `Frasi personali, foto, scheda afasia e impostazioni restano salvate solo su questo dispositivo.` | `Dina egna meningar, foton, afasikort och inställningar sparas bara på den här enheten.` | `Sus frases propias, fotos, tarjeta de afasia y ajustes se guardan solo en este dispositivo.` | `Suas frases, fotos, cartão de afasia e ajustes ficam salvos apenas neste dispositivo.` | `Uw eigen zinnen, foto’s, afasiekaart en instellingen worden alleen op dit apparaat opgeslagen.` | `Twoje zdania, zdjęcia, karta afazji i ustawienia są zapisywane tylko na tym urządzeniu.` |
| `hilfeseite.lizenzenGeraet` (NEU) | `Für die Sprachausgabe werden die lokal auf Ihrem Gerät installierten Stimmen verwendet.` | `Speech output uses the voices installed locally on your device.` | `La lecture vocale utilise les voix installées localement sur votre appareil.` | `La sintesi vocale utilizza le voci installate localmente sul dispositivo.` | `Uppläsningen använder rösterna som finns installerade på din enhet.` | `La lectura en voz alta utiliza las voces instaladas localmente en su dispositivo.` | `A leitura em voz alta usa as vozes instaladas localmente no seu dispositivo.` | `Voor het voorlezen worden de lokaal op uw apparaat geïnstalleerde stemmen gebruikt.` | `Do odczytywania używane są głosy zainstalowane lokalnie na urządzeniu.` |

*Hinweis zur Textlänge & Umbrüchen:* Alle neuen Titel wurden auf kurze Alltagssprache geprüft (`Kacheln ändern`, `Stimme`, `Über mich`, `Meine Daten sichern`). Bei längeren Titeln wie `Personnaliser ma carte aphasie` oder `Technische Informationen und Lizenzen` sorgen die bestehenden Regeln `.sh-weg-link { hyphens: auto; }` und `.sh-titel-lang` (Umbruch in eigene Zeile ab > 10 Zeichen bei `< 430 px`) dafür, dass bei 320 px und 200 % Zoom kein horizontaler Überlauf entsteht.

---

## H. Datenmigration und Kompatibilität

### 1. Exakte Migrationslogik für bestehende Tempo-Werte (`navigator-sprechhilfe-tempo`)

| Gespeicherter Wert vor Update | Wiedergabefaktor | Anzeige `Langsamer sprechen` | Sonderhinweis `[data-sh-tempo-sonder]` | Aktion: Schalter antippen | Aktion: `Auf Standard zurücksetzen` | Aktion: Seite nur öffnen / Geschlecht wechseln |
| --- | --- | --- | --- | --- | --- | --- |
| `null` (nicht gesetzt) | `0.85` (`normal`) | `aria-checked="false"` (Aus) | `hidden` | Speichert `'langsam'` (`0.75`), Schalter An, spielt Probe | n/a | Bleibt `null` (`0.85`) |
| `'normal'` | `0.85` (`normal`) | `aria-checked="false"` (Aus) | `hidden` | Speichert `'langsam'` (`0.75`), Schalter An, spielt Probe | n/a | Bleibt `'normal'` (`0.85`) |
| `'langsam'` | `0.75` (`langsam`) | `aria-checked="true"` (An) | `hidden` | Speichert `'normal'` (`0.85`), Schalter Aus, spielt Probe | n/a | Bleibt `'langsam'` (`0.75`) |
| `'schneller'` | `1.0` (`schneller`) | `aria-checked="false"` (Aus) | **Sichtbar:** `Aktuelles Tempo: Schnell. Auf Standard zurücksetzen` | Speichert `'langsam'` (`0.75`), Schalter An, Hinweis `hidden`, spielt Probe | Speichert `'normal'` (`0.85`), Hinweis `hidden`, spielt Probe | **Bleibt `'schneller'` (`1.0`) – kein stilles Überschreiben!** |
| Ungültiger Wert (z. B. `'abc'`) | `0.85` (`normal`) | `aria-checked="false"` (Aus) | `hidden` | Speichert `'langsam'` (`0.75`) | n/a | Fallback `0.85` |

### 2. Verhalten aller übrigen gespeicherten Nutzerdaten

| Datentyp | Speicherort & Schlüssel | Verhalten beim Update |
| --- | --- | --- |
| Stimmenpräferenz pro Sprache | `localStorage`: `navigator-sprechhilfe-stimme*` | Unverändert erhalten. Explizit gewählte `voiceURI` oder `sprechhilfe:w`/`m` bleibt aktiv und hat Vorrang vor regionaler Priorisierung. |
| Stimmgeschlecht | `localStorage`: `navigator-sprechhilfe-geschlecht` | Unverändert erhalten (`'w'` oder `'m'`). |
| Geladene Offline-Stimmen | Cache API: `sh-stimmen-<lang>` | Unverändert erhalten. Überlebt Service-Worker-Update (`sh-stimmen-` wird von `activate` nie gelöscht). |
| Eigene Sätze & Satzbilder | `localStorage`: `navigator-sprechhilfe-saetze`, `navigator-sprechhilfe-satzbilder` | Unverändert erhalten. |
| Eigene Fotos | IndexedDB (`sprechhilfe-fotos`) | Unverändert erhalten. |
| Aphasiekarte | `localStorage`: `navigator-sprechhilfe-karte` (Migration aus `navigator-kommunikationskarte` bleibt aktiv) | Unverändert erhalten; identische Feldnamen in den 3 neuen Abschnitten. |
| Kachelreihenfolge & Ausblendung | `localStorage`: `navigator-sprechhilfe-ordnung` | Unverändert erhalten für `start`, Orte (`arzt`, `zuhause`, …) und Gesprächsordner. |
| Ansicht (Kacheln / Liste) | `localStorage`: `navigator-sprechhilfe-ansicht` | Unverändert erhalten (`'liste'` oder nicht gesetzt = Kacheln). |
| Zeichnung & Schreibentwurf | `sessionStorage`: `navigator-sprechhilfe-zeichnung`, `navigator-sprechhilfe-entwurf`, `navigator-sprechhilfe-verlauf` | Unverändert erhalten. |
| Sicherungsdateien (`.json`) | Export/Import (`art: 'sprechhilfe-sicherung'`, `version: 1`) | **100 % kompatibel** zu früheren Sicherungen von `schlaganfall-navigator.de/sprechhilfe/` und aktuellen Sicherungen von `tapforwords.app`. |

### 3. Domainwechsel (`schlaganfall-navigator.de` → `tapforwords.app`)

- Browser-Speicher (`localStorage`, `IndexedDB`, `Cache API`) ist streng origin-gebunden. Daten von `schlaganfall-navigator.de` stehen auf `tapforwords.app` **nicht automatisch** zur Verfügung.
- **Dokumentierter Übergangsweg (ohne neue Migrationsarchitektur):**
  1. Auf der bisherigen Seite unter `Sichern und zurücksetzen` → `Sicherung erstellen` (`.json`-Datei speichern).
  2. Auf `https://tapforwords.app/` unter `Einstellungen` → `Hilfe und Informationen` → `Meine Daten sichern` → `Sicherung laden` diese Datei importieren.
- Alte Browserdaten auf `schlaganfall-navigator.de` werden nicht angerührt; der ursprüngliche Navigator wird nicht verändert.
- Auf `tapforwords.app` leitet `public/_redirects` alte Pfade wie `/sprechhilfe/*`, `/fr/aide-a-la-communication/*` und `/en/communication-aid/*` per 301 auf `/`, `/fr/` und `/en/` weiter.

---

## I. Abnahmematrix

| Test-ID | Funktion | Ausgangszustand | Testschritte | Erwartetes Ergebnis | Art | Sprachen | Relevanz |
| --- | --- | --- | --- | --- | --- | --- | --- |
| T-01 | Einstellungsübersicht (5 Einträge) | Gebaute Seite `/hilfe/`, `/en/help/`, `/fr/aide/` | Seite öffnen; Links zählen und prüfen | Exakt 4 Zeilen in Gruppe 1 (ohne Tempo-Wert) + 1 Zeile `Hilfe und Informationen` in Gruppe 2 | Automatisiert + Browser | Alle 9 | P1 |
| T-02 | Hilfe und Informationen (2×3) | Gebaute Seite `f.pfade.hilfeInfo` | Von Einstellungen aus öffnen; alle 6 Links prüfen | Exakt 6 Zeilen (3 + 3), kein Dock/Zahnrad, Zurück führt zu Einstellungen | Automatisiert + Browser | Alle 9 | P1 |
| T-03 | Alte Direktlinks | Gebaute App | Direkter Aufruf von `ton`, `stimme`, `tonhilfe`, `install`, `sicherung`, `anleitung`, `info`, `rueckmeldung`, `anzeige`, `karte`, `ausweis` | Alle liefern HTTP 200 und funktionierenden `Zurück`-Fallback | Automatisiert | Alle 9 | P0 |
| T-04 | Kontext-Rücknavigation | Browser mit History | (a) `Stimme` → `Kein Ton?` → `Zurück`; (b) `Hilfe & Info` → `Kein Ton?` → `Zurück`; (c) `Kein Ton?` → `Andere Stimme` → `Zurück`; (d) `Einstellungen` → `Kacheln ändern` → `Fertig` | (a) → `Stimme`; (b) → `Hilfe & Info`; (c) → `Kein Ton?` (keine Schleife); (d) → `Einstellungen` | Automatisiert + Browser | DE, EN, FR | P1 |
| T-05 | Stimme & Tempo-Schalter | Neuer Nutzer (`localStorage` leer) | `Stimme` öffnen; `Weiblich` wählen; `Stimme anhören`; `Langsamer sprechen` an/aus | Kein technischer Stimmenname; Probe spricht mit gewähltem Geschlecht; Schalter speichert `langsam` (0,75) / `normal` (0,85) und startet Probe neu | Automatisiert + Browser | DE, EN, FR | P1 |
| T-06 | Tempo-Migration (`schneller`) | `localStorage['navigator-sprechhilfe-tempo'] = 'schneller'` | `Stimme` öffnen; Geschlecht wechseln; danach `Auf Standard zurücksetzen` bzw. Schalter AN | Beim Öffnen/Geschlechtswechsel bleibt `1.0` erhalten und Sonderhinweis sichtbar; Reset setzt auf `0.85`; Schalter AN setzt auf `0.75` und blendet Hinweis aus | Automatisiert | DE, EN, FR | P0 |
| T-07 | Québec `fr-CA`-Stimmen & Erkennung | `navigator.languages = ['fr-CA', 'en-CA']`, lokale Stimmen `fr-FR` + `fr-CA` | (a) Spracherkennung prüfen; (b) `waehleStimme` ohne explizite Wahl; (c) mit expliziter `fr-FR`-Wahl; (d) nur `fr-FR` vorhanden | (a) `'fr'`; (b) `fr-CA` bevorzugt; (c) explizite `fr-FR`-Wahl bleibt; (d) Fallback auf `fr-FR` | Automatisiert | FR | P0 |
| T-08 | Offline-Stimmendownload | `Kein Ton?` → `Andere Stimme wählen` | Mitgelieferte Stimme wählen, Download starten, abbrechen, Fehler testen | Download mit MB-Angabe, Fortschritt %, Abbruch, Fehlerbehandlung und Entfernen weiterhin voll funktionsfähig | Automatisiert + Manuell | DE, FR, EN | P1 |
| T-09 | Kacheln ändern (Normal & Sortieren) | `/#bearbeiten` geöffnet | Normalmodus prüfen; Schalter umschalten; `Reihenfolge ändern` antippen; per Pfeil & Tastatur verschieben; `Fertig mit Sortieren` | Normalmodus: kein Dock, keine Griffe, kein „Sichtbar“, kein versehentliches Ziehen; Ausgeblendete zeigen „Ausgeblendet“; Sortiermodus: Griffe + Pfeile + Hilfetext sichtbar, Schalter verborgen | Automatisiert + Browser | DE, EN, FR | P1 |
| T-10 | Aphasiekarte (3 Abschnitte) | Personalisierte Alt-Karte im `localStorage` | `Aphasiekarte anpassen` öffnen; alle 3 Abschnitte nacheinander öffnen; 4. Bitte antippen; Sperrbild-Button prüfen | Genau 3 Abschnitte, immer nur 1 offen; Alt-Daten vollständig da; klarer 3/3-Hinweis; Vorschau live; Button `Bild für Sperrbildschirm speichern` | Automatisiert + Browser | Alle 9 (visuell DE, FR) | P1 |
| T-11 | Datensicherung, Import & Löschen | (a) Leer; (b) Mit Sätzen, Fotos, Karte; (c) Alte Navigator-Sicherung | (a) Prüfen ob Löschen verborgen; (b) Backup erstellen & laden; (c) Alt-Backup importieren; (d) Löschen abbrechen (`Behalten`) und nach > 800 ms bestätigen | (a) Roter Button verborgen; (b/c) Daten sauber übernommen; (d) `Behalten` ändert nichts; Löschen räumt Daten auf und fokussiert Meldung | Automatisiert + Browser | DE, FR | P0 |
| T-12 | Installation & Fehler-Resilienz | Browser mit/ohne `beforeinstallprompt` + Standalone-PWA | (a) Klick bei aktivem `prompt`; (b) Klick bei abgelehntem `prompt`; (c) Klick bei `prompt()`-Exception; (d) PWA-Modus | (a) Nativer Dialog; (b) 2. Klick öffnet `SeiteInstall`; (c) automatischer Fallback auf `SeiteInstall`, kein blockierter Hintergrund; (d) Eintrag verborgen | Automatisiert + Manuell (Gerät) | DE, FR, EN | P0 |
| T-13 | Rückmeldung ohne Text | `Rückmeldung geben` | Kategorie wählen; optionales Feld auf-/zuklappen; `Senden` (gemockt 200 / 500 / offline) | 2-Tipp-Versand ohne Text möglich; Erfolg nur bei HTTP 2xx + `ok !== false`; klare Fehlermeldung bei Fehler/Offline | Automatisiert + Browser | DE, FR, EN | P0 |
| T-14 | Über Tap for Words & Lizenzen | `Über Tap for Words` | Inhalt und alle 5 Links prüfen; `Technische Informationen und Lizenzen` öffnen | Kurzprofil + lokaler Speicherhinweis + Abgrenzung; keine Piper/eSpeak-Details auf `Über`; alle Lizenzen auf `Lizenzen`; kein 404 in `datenschutz.astro` | Automatisiert + Browser | Alle 9 | P0 |
| T-15 | Barrierefreiheit & Responsive | Geänderte Ansichten DE & FR | Prüfung bei 320, 375, 390, 430 px, 1280 px Desktop, Querformat (667×375), 200 % Schriftgröße, Tastatur-Tab, `prefers-reduced-motion` | Kein horizontaler Überlauf (`scrollWidth <= clientWidth`), Tippflächen ≥ 44×44 px, Text ≥ 16 px, sichtbarer Fokusring, logische Fokusreihenfolge, keine überlappende Sprachausgabe | Browser + Manuell | DE, FR | P0 |
| T-16 | Offline-Nutzung & SW-Cache | Gebaute App im Preview / Gerät | Seite laden, Flugmodus / Offline setzen, neue Seiten (`hilfeInfo`, `lizenzen`) und Kacheln öffnen | Alle Seiten und Bilder laden aus SW-Cache; `public/_headers` liefert `no-cache` für alle 9 `sw.js` | Automatisiert + Manuell (Gerät) | Alle 9 (Gerät DE, FR) | P0 |

---

## J. Test- und Integrationsreihenfolge

### 1. Verbindliche Befehle (in exakt dieser Reihenfolge nach jeder Phase)

```bash
ASTRO_TELEMETRY_DISABLED=1 npm run check
npm run lint
ASTRO_TELEMETRY_DISABLED=1 npm run build
npm run test
```

*Wichtig:* `npm run build` **vor** `npm run test` ausführen, damit die Build- und JSDOM-Tests gegen das aktuelle `dist/` laufen!

### 2. Vorgehen bei fehlgeschlagenem Test

1. **Sofort stoppen** – keine nächste Phase beginnen, solange ein Fehler ungelöst ist.
2. Fehlerursache im Code oder in einer veralteten Test-Assertion identifizieren.
3. **Tests niemals löschen oder abschwächen**, damit ein Fehler verschwindet. Assertions nur aktualisieren, wenn sie explizit das alte UX-Verhalten geprüft haben (z. B. 9 statt 5 Einstellungszeilen oder 3 Tempo-Radios statt 1 Schalter), und durch gleichwertige oder strengere Prüfungen des Zielverhaltens ersetzen.
4. Vollständige 4-Befehle-Kette erneut ausführen, bis 0 Fehler und 0 übersprungene Tests gemeldet werden.

### 3. Vorher-Nachher-Screenshots & Abschlussbericht

- Vor Beginn von Phase 1 (oder aus Referenz-Branch) und nach Phase 6 Screenshots in DE und FR bei **390×844** (sowie Stichprobe **320×568** und **1280×900**) erstellen für: `Einstellungen`, `Hilfe und Informationen`, `Stimme`, `Kacheln ändern` (Normal + Sortieren), `Aphasiekarte anpassen`, `Meine Daten sichern`, `Rückmeldung geben`, `Über Tap for Words`.
- Im Abschlussbericht des Implementierungsagenten Befunde **zwingend** trennen in:
  - **Durch Codeprüfung bestätigt**
  - **Automatisiert getestet**
  - **Im Browser getestet**
  - **Auf echten Geräten getestet**
  - **Noch nicht geprüft**

---

## K. Freigabekriterien für Québec (heutige Weitergabe)

### Prioritäten

- **P0 (Blocker – vor Weitergabe zwingend grün):**
  - Direkter Einstieg `/fr/` ohne unerwünschten Sprachwechsel, HTTP 200, Marke `Tap for Words` konsistent, keine ungeklärte Gemeinnützigkeitsbehauptung.
  - `fr-CA`-Erkennung (`navigator.languages`) und Priorisierung lokaler `fr-CA`-Stimmen mit Fallback auf `fr-FR` / gebündelte französische Piper-Stimmen.
  - Alle 382+ automatisierten Tests aktiv (0 übersprungen) und grün; `datenschutz.astro`-Link und `public/_headers` für alle 9 `sw.js` korrigiert.
  - Funktionierender Feedback-Endpunkt (`/api/kontakt`) ohne ungefragten Versand an Dritte getestet.
  - Kernkommunikation intakt: Kachel antippen, Großanzeige, französische Sprachausgabe, Stoppen/Wiederholen, `Oui / Non / Je ne sais pas`, Aphasiekarte zeigen & anpassen, Schreiben & Zeichnen, eigenen französischen Satz hinzufügen, Offline-Nutzung.
- **P1 (Beauftragte Einstellungsvereinfachung):**
  - Alle Phasen 1–6 vollständig umgesetzt und in FR & DE visuell geprüft (5 Haupteinträge, `Aide et informations`, vereinfachte `Voix`-Ansicht, ruhiges `Modifier les cases`, 3-Abschnitte-Aphasiekarte, reduziertes `Sauvegarder mes données`, progressive `Donner votre avis`, kurzes `À propos de Tap for Words` + `Licences`).
- **P2 (Explizit NICHT in diesen Auftrag aufnehmen):**
  - Anpassung des warmen App-Hintergrunds `--sh-grund: #f3f1ec` an `--tfw-canvas: #F4F5F7` auf den Kommunikationsseiten.
  - Übersetzung von Datenschutz (`privacy.astro`) und Impressum (`legal-notice.astro`) ins Französische (aktuell transparenter Fallback auf Englisch mit Hinweis `(en anglais)`).
  - Eigene Forschungsseiten für IT/SV/ES/PT/NL/PL (aktuell transparenter Fallback auf Englisch mit `(English)`).
  - Native muttersprachliche Redaktion der 6 neueren Sprachen (IT/SV/ES/PT/NL/PL) und empirische Nutzerstudie mit Betroffenen in Québec.

### Vollständige Québec-Abnahmecheckliste (`/fr/`)

- [ ] Direkter Einstieg über `/fr/` (mobil & Desktop) zeigt `Tap for Words` / `Vos mots, d’un geste.`, kein Navigator-Header.
- [ ] Sofortige Nutzung ohne Konto und ohne Installation; keine unbeabsichtigten Sprachwechsel.
- [ ] Browsersprache `fr-CA` wird erkannt (`sprechhilfeZielFuerSprachen` & Client-Fallback auf `/`) und priorisiert lokale `fr-CA`-Stimmen.
- [ ] Antippen einer Kachel (z. B. `Soif`) öffnet Großanzeige mit verständlicher französischer Sprachausgabe, Stoppen (`Arrêter`) und Wiederholen (`Lire encore une fois`).
- [ ] `Oui`, `Non`, `Je ne sais pas` funktionieren unmittelbar oben auf `Accueil`.
- [ ] `Carte aphasie` lässt sich direkt von `Accueil` groß anzeigen und unter `Réglages` → `Personnaliser ma carte aphasie` in 3 Abschnitten anpassen und erneut anzeigen.
- [ ] `Écrire` (Text, Satzanfänge, ABC inkl. `É È À Ç`, Zeichnen) funktioniert ohne Textverlust.
- [ ] Eigenen französischen Satz unter `Modifier les cases` hinzufügen, ein-/ausblenden und Reihenfolge per Ziehen UND per `Monter`/`Descendre` ändern.
- [ ] `Voix`: `Masculine`/`Féminine`, `Écouter la voix`, `Parler plus lentement`, `Pas de son ?` → `Choisir une autre voix` inkl. Offline-Stimmen-Download.
- [ ] `Cases ou liste` wechselt Darstellung und zeigt aktuellen Wert in `Réglages`.
- [ ] Alle Rückwege (`Retour`, `Terminé`, Browser-Zurück) funktionieren ohne Schleife.
- [ ] `Sauvegarder mes données`: Sichern, Laden und (nur bei eigenen Daten) Löschen mit Bestätigung funktionieren.
- [ ] `Aide et informations` → `Comment utiliser l’application`, `Ajouter à l’écran d’accueil`, `Donner votre avis` (2-Tipp-Versand ohne Text).
- [ ] Desktop-Ansicht `/fr/`: Handyrahmen, französischer QR-Code (`tapforwords.app/fr`), Link kopieren, Navigation zu `/fr/a-propos-aide-a-la-communication/` und `/fr/aide-a-la-communication-contexte/`.
- [ ] Offline-Nutzung nach erstem Laden (SW `aide-communication-v75`).
- [ ] Transparenz: Rechtliches (`Confidentialité`, `Mentions légales`) klar als `(en anglais)` gekennzeichnet; keine Behauptung klinischer Validierung oder vollständiger Lokalisierung aller Rechtstexte.

---

## L. Noch offene Risiken

1. **Echte iOS-/Android-Geräteprüfung:** Browser-Emulation ersetzt keinen Test auf echtem iPhone (Safari, Stummmodus, iOS-Teilen-Dialog für Sperrbildschirm, 7-Tage-ITP-Grenze, `fr-CA` Amélie/Nicolas) und echtem Android-Gerät (Chrome `beforeinstallprompt`, TTS ohne Geschlechtsmetadaten, Offline-Piper-Download). Vor der breiten Empfehlung auf echten Geräten prüfen.
2. **Qualität der `fr-CA`-Gerätestimmen auf iOS/Android/Windows:** Je nach Betriebssystem ist eine kanadisch-französische Stimme nicht vorinstalliert; dann greift automatisch die europäisch-französische Gerätestimme oder die gebündelte Piper-Stimme (`SIWIS`/`Pierre`). Keine spezifische Québec-Stimme zusagen.
3. **Muttersprachliche Prüfung für IT/SV/ES/PT/NL/PL:** Neue Texte dieser 6 Sprachen in Abschnitt G sind sorgfältig lokalisiert, aber nicht muttersprachlich geprüft.
4. **Live-Zustellung `/api/kontakt`:** In Cloudflare Pages müssen `CLOUDFLARE_ACCOUNT_ID` und `CLOUDFLARE_EMAIL_TOKEN` korrekt konfiguriert sein. Automatisierte Tests mocken `fetch`; eine einmalige kontrollierte Testnachricht an Marc nach Deployment (ohne externe Empfänger) bleibt erforderlich.
5. **Rechtstexte auf Französisch:** Datenschutz und Impressum liegen aktuell auf Deutsch und Englisch vor (`/en/privacy/`, `/en/legal-notice/`). Für die heutige Weitergabe nach Québec ist der transparente Hinweis `(en anglais)` ausreichend; eine spätere französische Fassung bleibt P2.
6. **App-Canvas-Token (`#f3f1ec` vs. `#F4F5F7`):** `.sh` nutzt aktuell `--sh-grund: #f3f1ec`, während der PWA-Header `#F4F5F7` nutzt. Bleibt bewusst unverändert (kein Redesign), kann bei Bedarf später als 1-Zeilen-Token-Abgleich nachgezogen werden.

---

## M. Verbindliche Nicht-Ziele

- Kein neues Designsystem, keine neue Farbpalette, kein neues Logo, keine neue Typografie, keine neuen Kommunikationsillustrationen.
- Keine Änderung der unteren Hauptnavigation (`Start / Schreiben`) im normalen Kommunikationsbetrieb.
- Keine neue Onboarding-Strecke, keine Neugestaltung der Kommunikationskacheln oder Großanzeige.
- Keine Therapie-, Trainings-, Diagnose-, Konto- oder Cloud-Synchronisierungsfunktionen.
- Keine neuen Frameworks oder externen Bibliotheken.
- Keine neue Sprachwahl innerhalb der Einstellungen; keine regionale Sprachauswahl (`FR/CH/BE/CA`) in den Einstellungen.
- Keine Store-Entwicklung, keine neue Lizenzentscheidung (`UNLICENSED` in `package.json` unverändert belassen).
- Keine Änderungen am ursprünglichen Repository `schlaganfall-navigator`.
- **Kein eigenmächtiges Live-Deployment und keine Kommunikation nach außen.**

---

## N. Kurzer Startprompt für den Implementierungsagenten

```text
Du bist der Implementierungsagent für Tap for Words im Repository `/Users/marc/Developer/tapforwords` (Branch `main`).

Arbeite streng und vollständig nach dem verabschiedeten Implementierungsplan:
`docs/settings-simplification-implementation-plan.md`

Verbindliche Regeln:
1. Lies zuerst `docs/settings-simplification-implementation-plan.md` vollständig. Plane nicht neu und triff keine eigenen Produkt-, UX- oder Übersetzungsentscheidungen – alle Entscheidungen, Dateipfade, Selektoren, Migrationsregeln und 9-Sprachen-Übersetzungen sind im Plan verbindlich vorgegeben.
2. Halte strikt die Reihenfolge Phase 0 → Phase 1 → Phase 2 → Phase 3 → Phase 4 → Phase 5 → Phase 6 ein.
3. Führe nach JEDER Phase folgenden Prüfpunkt in exakt dieser Reihenfolge aus:
   `ASTRO_TELEMETRY_DISABLED=1 npm run check && npm run lint && ASTRO_TELEMETRY_DISABLED=1 npm run build && npm run test`
   Beginne keine nächste Phase, solange ein Check, Lint, Build oder Test fehlschlägt. Nach Phase 0 müssen 0 Tests übersprungen werden.
4. Verändere ausschließlich die im Plan benannten Dateien. Lass den ursprünglichen Schlaganfall Navigator, das Datenmodell von `localStorage`/`IndexedDB`/`Sicherung v1`, die Audio-Hashes (`client.stimmProbe`), `package.json` (Lizenz/Dependencies) und die Kommunikationskacheln unangetastet.
5. Kein eigenständiges Redesign, kein Orange, keine `<details>` außerhalb von `SeiteKarte.astro`, keine Gedankenstriche (`—`, `–`) in Locale-Dateien, keine geschwächten oder gelöschten Tests.
6. Bei fehlgeschlagenem Test: Ursache beheben, nicht umgehen. Rückfrage an Marc nur bei echten technischen Blockern, die im Plan nicht gelöst sind.
7. Erstelle nach Phase 6 lokale Browser-Screenshots (DE & FR, 390×844 und Stichprobe 320 px / 1280 px) der geänderten Ansichten und dokumentiere Fortschritt, geänderte Dateien, eventuelle begründete Abweichungen sowie Prüfergebnisse streng getrennt nach: Codeprüfung / Automatisiert / Browser / Echte Geräte / Offen.
8. Führe KEIN Live-Deployment (`wrangler pages deploy` o. ä.) und keinen `git push` ohne ausdrückliche Freigabe durch Marc aus.
```
