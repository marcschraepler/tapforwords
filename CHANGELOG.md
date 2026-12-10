# Changelog

## Vereinfachung der Informationsarchitektur und des Datenmodells (2026-12-10)

### Zentrale Aussagenbibliothek & vereinfachtes Datenmodell
- **Entkopplung vom Orts-/Ordnerschema (`src/lib/sprechhilfe-bibliothek.ts`):** Alle 65 regulären Kommunikationsaussagen sind nun mit stabilen, sprachunabhängigen IDs, Piktogrammen, Sprachfassungen und Mehrfach-Kategorien (`KATEGORIE_IDS`, 10 Kategorien) zentral modelliert.
- **Kollisionsauflösung & Deduplizierung:** Die 7 bisherigen Symbol-/ID-Kollisionen (`danke-familie` vs. `danke-geduld`, `rezept-neu` vs. `rezept-haben`, `langsamer` vs. `arzt-langsamer`, `aufschreiben` vs. `arzt-aufschreiben`, `zeit` vs. `amt-zeit`, `toilette` vs. `wo-toilette`, `nach-hause` vs. `zuhause`) wurden sauber getrennt bzw. über Sprachfassungen hinweg dedupliziert. Alle gesprochenen Satztexte und `.m4a`-Audiodateien bleiben unverändert kompatibel.

### Neue Startseite & erweiterte Personalisierung
- **Einheitliche Startseite (`SeiteTafel.astro`, `Raster.astro`):** Jede Kommunikationskachel auf **Start** löst unmittelbar eine Aussage aus (keine Ordner-, Themen- oder Werkzeugkacheln, keine Navigationspfeile). Neue Nutzer erhalten zwei 2×3-Rasterseiten (Seite 1: *Hilfe*, *Toilette*, *Durst*, *Schmerzen*, *Verstehe nicht*, *Noch einmal*; Seite 2: *Hunger*, *Mehr Zeit*, *Traurig*, *Freude*, *Gefällt mir*, *Gefällt nicht*). Bei höchstens 6 Kacheln entfällt die Blätternavigation automatisch. Aphasiekarte und *Ja / Nein / Weiß nicht* bleiben oben auf allen Seiten sichtbar.
- **Aussagenbibliothek in „Kacheln anpassen“ (`EigeneVerwaltung.astro`, `sprechhilfe-startseite.ts`):** *Weitere Aussagen auswählen* erschließt nun alle 65 Aussagen mit Suche, 10 Kategorien, Mehrfachauswahl, vollständiger Aussage und Duplikatschutz (*Bereits hinzugefügt*). Der veraltete Themen-Dialog (`themaBlatt`) und die Gruppe *Themenbereiche & Werkzeuge* wurden entfernt.
- **Keine Konfigurationsaktionen auf aktiven Tafeln:** Der *Ordnen*-Button wurde von `SeiteSituation.astro` und `SeiteGespraechOrdner.astro` entfernt; bestehende Nutzer-Sortierungen werden weiterhin lesend angewendet.

### Bereich „Mehr sagen“ & Alltagssituationen
- **Gebündelte Struktur (`SeiteSchreiben.astro`, `sprechhilfe-schreiben.ts`):** *Mehr sagen* führt nun zu *Weitere Aussagen* (durchsuch- und filterbare Aussagenbibliothek + Satzanfänge), *Selbst schreiben*, *Kommunikationshilfen* (*Thema*, *Wie sehr?*, *Nachfragen*), *Zuletzt verwendet* und dem optionalen, flachen Zugang zu den 6 Alltagssituationen.
- **Situationen als Ansichten derselben Bibliothek (`SeiteSituation.astro`):** Alle 6 Alltagssituationen speisen sich direkt aus `situationsAussagen()` der zentralen Bibliothek ohne redundante Wortschatzbestände und kehren per *Zurück* zu *Mehr sagen* zurück.

### Migration, Tests & offene Punkte für Nutzertests
- **Idempotente Migration (`sprechhilfe-ordnung.ts`, `sprechhilfe-sicherung.ts`):** Unveränderte Standardkonfigurationen übernehmen die neue 2×6-Startseite; individuelle Startseiten und ältere `version: 1`-Backups behalten alle direkten Aussagen, eigenen Sätze, Fotos und Positionen ohne Expansion alter Ordner. Kollidierende Situations-IDs werden automatisch auf die neuen Bibliotheks-IDs migriert.
- **Qualitätssicherung:** `ASTRO_TELEMETRY_DISABLED=1 npm run check`, `npm run lint`, `ASTRO_TELEMETRY_DISABLED=1 npm run build` (305 Seiten, alle 9 Sprachen) und `npm run test` (13 Testdateien, 431 Tests, 0 übersprungen) bestanden.
- **Verbleibende Risiken & offene Fragen für die Nutzertests:** (1) Reicht die zweistufige Aufteilung auf Start (12 Grundaussagen) für den Erstkontakt ohne Überforderung, oder fehlen bestimmte Alltagsaussagen (z. B. *Kalt* / *Müde* / *Danke*) bereits auf Seite 2? (2) Finden Angehörige den Zugang zu den 53 weiteren Aussagen unter *Einstellungen → Kacheln anpassen → Weitere Aussagen auswählen* sowie zu den Alltagssituationen unter *Mehr sagen* intuitiv? (3) Bewährt sich die reine Lesbarkeit ohne *Ordnen*-Button auf Situationsseiten?

## Optimierung der Kommunikationsoberfläche (2026-12-10)

- **Aphasiekarte an erster Stelle (`SeiteTafel.astro`, `SprechhilfeRahmen.astro`):** Der horizontale Einstieg *Meine Aphasiekarte* steht nun direkt unterhalb der Seitenüberschrift und unmittelbar oberhalb von *Ja / Nein / Weiß nicht* (auf allen Rasterseiten der Startansicht sichtbar).
- **Neutrale Antwortgruppe (`SprechhilfeRahmen.astro`):** *Ja*, *Nein* und *Weiß nicht* nutzen nun einheitliche neutrale Flächen (`--sh-flaeche`), Rahmen (`--sh-linie`) und Symbol-/Textfarben (`--sh-tinte`) ohne rote/grüne Hintergründe, mit klarem blauem Tipp-Feedback.
- **Antwortgruppe auf weiterführenden Kommunikationstafeln (`SeiteSituation.astro`, `SeiteGespraechOrdner.astro`, `SeiteGespraech.astro`):** `jaNein` ist nun auf allen aktiven Kommunikationstafeln verfügbar (im Sortiermodus ausgeblendet), während Einstellungs-, Informations- und Eingabeseiten frei bleiben.
- **Dokumentation & Tests:** `bildAlt` in `sprechhilfe-ueber.ts`, Designsystem-Dokumentation (`docs/ios-hig-audit-and-design-system.md` inkl. Umami-Auswertungskonzept und qualitativem Nutzertest-Leitfaden), Cache-Versionen (`sprechhilfe-worker.ts`) und Regressionstests ergänzt.

## Einstellungen weiter vereinfachen (2026-12-10)

### Einstellungsübersicht & „Kacheln anpassen“
- **Einstellungsübersicht auf 4 + 1 reduziert (`SeiteHilfe.astro`):** Erste Gruppe enthält ausschließlich *Meine Aphasiekarte*, *Kacheln anpassen*, *Stimme* und *Sprache*; zweite Gruppe enthält *Hilfe und Informationen*.
- **Darstellungsauswahl integriert (`EigeneVerwaltung.astro`, `SeiteAnzeige.astro`):** *Kacheln oder Liste* liegt nun als erste Zeile (mit aktuellem Wert und Chevron) unter *Kacheln anpassen*, gefolgt von *Eigenen Satz hinzufügen*, *Reihenfolge ändern*, *Weitere Aussagen auswählen* und der beruhigten Kachelliste. Die bestehende Anzeige-URL (`/help/display/` bzw. je Sprache) bleibt vollständig erhalten; der Zurück-Button führt nun direkt zurück zu *Kacheln anpassen* (`#bearbeiten`).
- **Beruhigte Kachelzeilen & kombinierter Sortiermodus (`sprechhilfe-startseite.ts`):** Im Normalzustand öffnet die Bild-/Textfläche der Zeile die Bearbeitung, der Sichtbarkeitsschalter bleibt separat, und permanente Verschiebegriffe entfallen. Im Sortiermodus (*Reihenfolge ändern*) stehen sowohl Drag-and-drop (`.sh-griff`) als auch große `↑`/`↓`-Buttons und Tastaturpfeile zur Verfügung; Sichtbarkeitsschalter und Bearbeitungsaktionen sind währenddessen ausgeblendet.
- **Lokalisierung & Offline-Worker:** Alle 9 Sprachfassungen auf *Kacheln anpassen* (*Customize tiles*, *Personnaliser les cases* usw.) vereinheitlicht; Cache-Versionen in `sprechhilfe-worker.ts` aktualisiert.

## Vereinfachung der Informationsarchitektur & Personalisierung (2026-12-10)

### Ausgangsproblem & neue Informationsarchitektur
- **Auflösung des Talk-Sammelordners (`SeiteTafel.astro`, `Raster.astro`, `SeiteGespraechOrdner.astro`):** Die übergroße horizontale *Talk*-Kachel und die zusätzliche Navigationsebene über *Conversation* wurden aufgelöst.
- **Gleichmäßiges 2×3-Kommunikationsraster:** Drei gleichwertige Standardseiten mit je sechs gleich großen Kacheln:
  - **Seite 1 (Unmittelbare Kommunikation):** *Help*, *Toilet*, *Thirst*, *Pain*, *Don’t understand*, *Say again* — alle sechs Kacheln lösen direkt eine Aussage aus.
  - **Seite 2 (Verständigung unterstützen):** *More time*, *Speak slowly*, *Write it down*, *Not what I mean*, *Topic* (`→`), *How much?* (`→`).
  - **Seite 3 (Alltagssituationen):** *At home* (`→`), *Care* (`→`), *Doctor* (`→`), *Offices* (`→`), *Shops* (`→`), *Out* (`→`).
- **Eindeutige Kacheltypen (`art?: 'aussage' | 'thema' | 'werkzeug'`):** Direkte Aussagen, situative Themenbereiche und spezialisierte Werkzeuge werden intern und in der Personalisierung klar unterschieden; die persönliche Aphasiekarte bleibt unverändert als eigenständiger horizontaler Bereich oberhalb des Rasters.
- **Erhalt aller Gesprächsinhalte & Kompatibilität:** Übrige Gesprächsaussagen (*Please wait*, *That is nearly right*, *Please ask me yes or no questions*, *Please show me*) sind über *Choose more phrases* direkt zur Startseite hinzufügbar sowie unter *Say more → Find a phrase → Conversation phrases* verfügbar. Bestehende URLs (`/conversation/`, `/ask/`) bleiben als kompatible Übergangsseiten erhalten; `/topic/` und `/how-much/` führen direkt zu Home zurück.

### Personalisierung (*Edit home* / *Startseite anpassen*)
- **Gruppierte Übersicht (`EigeneVerwaltung.astro`, `sprechhilfe-startseite.ts`):** Trennung in *Communication phrases* und *Topics and tools*, ohne permanente Drag-and-drop-Griffe in den Standardzeilen.
- **Typspezifische Bearbeitungsdialoge:**
  - *Direkte Aussage:* Korrekte Kachelvorschau inkl. Standardpiktogramm, *Word on the tile*, *What I want to say*, *Picture* (*Change picture*), *Listen* (spielt den aktuellen Eingabetext ab) und *Save*.
  - *Themenbereich & Werkzeug:* Eigenständiger Dialog mit Kachelvorschau (`→`), *Show on home*-Schalter und direktem Einstieg *Edit phrases* in den Ordnen-Modus der jeweiligen Seite (`#ordnen`); kein unpassender Satzeditor für die Intensitätsskala *How much?*.
- **Weitere Aussagen & Reihenfolge:** *Choose more phrases* ergänzt ausgewählte Aussagen am Ende ohne Verschieben bestehender Plätze und schützt vor Duplikaten (*Already on home*). *Change tile order* gruppiert sichtbare Kacheln seitenweise und bietet große `↑`/`↓`-Buttons.

### Datenmigration, Tests & Einschränkungen
- **Idempotente Migration (`sprechhilfe-ordnung.ts`, `sprechhilfe-sicherung.ts`):** Unveränderte Standardkonfigurationen übernehmen das neue 3×6-Raster; bestehende persönliche Konfigurationen mit `gespraech` behalten alle eigenen Sätze, Fotos und Positionen. War `gespraech` ausgeblendet, bleiben die 8 neuen Gesprächskacheln ausgeblendet; war es sichtbar, werden sie am Ende ergänzt. Alte Backup-Dateien (`version: 1`) werden beim Import automatisch migriert.
- **Qualitätssicherung:** `ASTRO_TELEMETRY_DISABLED=1 npm run check`, `npm run lint`, `ASTRO_TELEMETRY_DISABLED=1 npm run build` und `npm run test` (12 Testdateien, 409 Tests) bestanden.
- **Abgrenzung:** Die neue Standardbelegung ist eine fachlich begründete Produkthypothese (Light et al. 2019; ASHA; Gomez-Hernandez et al. 2023) und ersetzt keine klinische Evaluation mit Betroffenen.

## Persönliche Aphasiekarte V2 (2026-12-10)

### Persönlicher digitaler Aphasie-Ausweis
- **Home-Screen (`SeiteTafel.astro`, `Raster.astro`, `sprechhilfe-kacheln.ts`):** Aphasiekarte aus dem Kachel-Array gelöst und als eigenständigen horizontalen Bereich direkt unterhalb von *Yes / No / Don’t know* platziert. Bleibt auf allen Kommunikationsseiten erreichbar; öffnet die Karte unmittelbar und stumm. *Talk* als kompakte horizontale Kachel auf Seite 1 integriert.
- **Einheitliche Ausweis-Komponente (`AphasieKarte.astro`):** Flacher dunkelblauer Kartenkopf (`#063C70`), weißer Kartenkörper, dezente Umrandung, klare Erklärung (*„Aphasia affects my ability to use and understand language. Aphasia itself does not affect intelligence.“*), optionale Kommunikationsschwierigkeiten, ausgewählte Kommunikationswünsche und freiwillige persönliche Angaben.
- **Bewusste Sprachausgabe (`SprechhilfeRahmen.astro`, `sprechhilfe.ts`, `sprechhilfe-karte.ts`):** Keine automatische Sprachausgabe beim Öffnen der Karte. Bewusstes Vorlesen über primären **Read aloud** / **Stop**-Button außerhalb der Karte und sekundären **Back**-Button. Vorlesetext umfasst Titel, Erklärung, gewählte Kommunikationsschwierigkeiten und Wünsche — niemals Name oder Telefonnummer.

### Einstellungen, Bearbeitung, Sperrbildschirm & Ausdruck
- **Karteneinstellungen (`SeiteKarte.astro`):** Direkte Anzeige der persönlichen Karte (ohne „Card preview“-Überschrift, ohne „Hide“ und ohne versteckte Klick-Zonen), primärer Button **Show my card** sowie **Edit my card**, **Save for lock screen** und **Print wallet card**.
- **Kartenbearbeitung (`SeiteKarteBearbeiten.astro`):** Ruhige Einstellungsansicht mit drei Bereichen (*What helps me*, *My communication*, *About me*), vollflächig antippbaren Zeilen ohne Drag-and-drop, erweiterten Kommunikationswünschen (`BITTE_IDS`) und ohne stille Kürzung (Entfernung von `BITTEN_MAX = 3`). Sofortige lokale Speicherung mit Status- und Fehlermeldung.
- **Sperrbildschirm (`SeiteAusweis.astro`, `sprechhilfe-sperrbild.ts`, `generate-sprechhilfe-og.mjs`):** Flaches Ausweis-Design, Skalierung bei längeren Karten, standardmäßiges Ausblenden persönlicher Angaben (Opt-in), Momentaufnahmen-Hinweis.
- **Portemonnaie-Ausdruck (`SeiteKarteDrucken.astro`):** Druckbare Karte im Kreditkartenformat (86 × 54 mm) mit automatischer Vorder-/Rückseite bei längeren Inhalten und optionaler größerer Druckfassung; lesbar ohne Hintergrunddruck, ohne Audio- und Navigationsbuttons.

### Website, Dokumentation & Lokalisierung
- **Desktop-Landingpage (`DesktopSpalte.astro`):** Dezenter redaktioneller Hinweis unterhalb des QR-Codes mit Link auf `#uh-aphasia-card`.
- **About-Seite (`sprechhilfe-ueber.ts`):** Zeile *Aphasia card* und Datenschutzhinweis in allen 9 Sprachen aktualisiert.
- **Research & evaluation (`HintergrundSprechhilfe.astro`, `sprechhilfe-ueber.ts`):** Gesprächspartner-Begründung präzisiert, Absatz `id="uh-aphasia-card"` ergänzt, Kartenaufgabe und offene Frage unter *Testing and limits* erweitert, Simmons-Mackie (2010, 2016) separat verlinkt und praktische Verbandsreferenzen (NAA/ASA, AAA, Aphasia Institute, ASHA) ergänzt.
- **Offline-Worker & Tests:** Cache-Versionen in `sprechhilfe-worker.ts` aktualisiert und Regressionstests ergänzt (12 Testdateien, 405 Tests bestanden).
