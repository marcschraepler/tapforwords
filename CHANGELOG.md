# Changelog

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
