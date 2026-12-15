# Tap for Words: UX/UI-Audit und Designsystem nach Apple Human Interface Guidelines

**Datum:** 10.12.2026  
**Ziel:** Konsistente, vertraute iOS-Standardanwendung (orientiert an Apple Settings, Notes, Messages, Contacts und Reminders) bei voller Wahrung der Verständlichkeit und Zugänglichkeit für Menschen mit Aphasie.

---

**App-Symbol (Familienprinzip):** Die Produkte der Familie teilen das Blau `#07549A` und ein weißes, flächiges Symbol ohne Schrift; jedes hat ein eigenes Motiv. Tap for Words: Sprechblase mit zwei Textlinien. Gepflegt wird nur `src/assets/brand/tapforwords-icon-master.svg`; `npm run icons` leitet daraus alle Formate ab. Im Web (Favicon, Bildmarke in der Kopfzeile) mit gerundeten Ecken.

## 1. Übernommene Apple Human Interface Guidelines (HIG)

| Apple-Referenz | Übernommene Prinzipien & Muster | Konkrete Umsetzung in Tap for Words |
| --- | --- | --- |
| **Designing for iOS & Layout** | Klare Hierarchie durch System Grouped Background, weiße Inhaltsflächen, Safe-Area-Respekt und großzügigen Weißraum | `--tfw-canvas: #F2F2F7`, `--tfw-surface: #FFFFFF`, konsistente `14px`/`16px`-Eckenradien, Safe-Area-Padding in Header, Tab Bar, Sheets und Vollbild |
| **Navigation Bars** | Große Titel auf Top-Level-Ansichten; zentrierter Inline-Titel mit randlosem blau getöntem Chevron-Zurück-Button auf Unterseiten; deckende Fläche | `.sh-leiste` (Large Title auf Start/Write/Settings) und `.sh-leiste-unter` (`ph:caret-left-bold` + Label + zentrierter Titel) mit deckender Fläche `--tfw-canvas`, keine Glaseffekte (Projektregel) |
| **Tab Bars** | Deckende untere Leiste für die 3 Hauptbereiche ohne Aktionsbuttons | `.sh-reiter` auf `--tfw-surface`, einheitlichen inaktiven Tabs, gefülltem Icon + `--tfw-primary` + weicher Pill (`--tfw-soft-blue`) für den aktiven Tab |
| **Lists and Tables** | Inset Grouped Lists mit feinen eingerückten Trennlinien und dezenten rechten Chevrons als Disclosure-Indikator | `.sh-liste-gruppe` (`.sh-mit-symbol` mit eingerücktem `3.5rem`-Trenner) in `SeiteHilfe`, `SeiteAnleitung`, `SeiteInfo`, `SeiteSprache`, `SeiteTon`, `SeiteSchreiben` (Satzanfänge) und `EigeneVerwaltung`; `ph:caret-right-bold` in `Weg.astro` |
| **Toggles** | Einheitlicher iOS-Schalter mit unmittelbarer Wirkung, ausschließlich innerhalb von Zeilen | Eine gemeinsame Switch-Geometrie (`51×31px` Spur, `27×27px` weißer Daumen mit weichem Schatten, Maße aus `--tfw-switch-breite/-hoehe/-daumen`, barrierefreies `--tfw-switch-on: #1E7E34`, Zustand zusätzlich als Strich (an) bzw. Kreis (aus)) in `SeiteTon` und im Satzeditor (`EigeneVerwaltung`) |
| **Segmented Controls & Selection** | Segmented Control ohne Layout-Sprung; eindeutige Checkmark- bzw. Innenrahmen-Auswahl | `SeiteTon` (`Männlich` / `Weiblich` als `.sh-geschlecht` Segmented Control); `SeiteSprache` (iOS-Checkmark-Liste); `SeiteAnzeige`, `SeiteKarte`, `SeiteRueckmeldung` (`inset box-shadow` + Häkchen) |
| **Text Fields, Text Views & Write** | Ruhige Eingabefelder ohne Resize-Griff; vertraute iOS-Notes/Messages-Eingabe; iOS-Keycap-Tastatur | Ruhige Textarea/Inputs (`1.5px solid var(--sh-linie)`), einheitliche Button-Hierarchie für „Zeichen löschen“ und „Alle löschen“ über alle Write-Modi hinweg, iOS-Keycaps in ABC/Zahlen, begrenztes zentriertes Modal-Sheet für „Zeichnen“ auf Tablet/Desktop |
| **Sheets & Modals** | Grabber, zentrierter Titel, runder Close-Button, klar getrennte Aktionen | `.sh-blatt` in `EigeneVerwaltung` und `.sh-zeichnen` in `SeiteSchreiben` |
| **Typography** | Systemschrift zuerst für vertraute iOS/macOS-Darstellung | `-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Inter', system-ui, sans-serif` mit offline gebündeltem `Inter` als Fallback für Android/Windows/Linux |
| **Accessibility, Inclusion, Cognitive & Assistive Access** | Wenige gleichzeitige Entscheidungen, Kombination aus Symbol + Text, hohe Kontraste (WCAG 2.2 AA), eindeutige Zustände, Reduced Motion & Reduced Transparency | Alle zentralen Tokens auf ≥ 4,5:1 geprüft; keine rein farb- oder gestenbasierten Aktionen; zweifarbiger `:focus-visible`-Ring |

---

## 2. Konsolidierte Design-Tokens (`src/styles/global.css` & `SprechhilfeRahmen.astro`)

- **Flächen:** `--tfw-canvas: #F2F2F7`, `--tfw-surface: #FFFFFF`, `--tfw-surface-secondary: #E9E9EF`
- **Typografie & Kontrast:** `--tfw-ink: #14283D`, `--tfw-muted: #52606D` (≥ 5,7:1 auf Weiß), `--tfw-primary: #07549A`, `--tfw-primary-active: #063C70`, `--tfw-soft-blue: #E8F2FC`
- **Linien & Semantik:** `--tfw-divider: rgba(60, 60, 67, 0.18)`, `--tfw-control-border: #C5CCD4`, `--tfw-switch-on: #1E7E34`, `--tfw-switch-breite/-hoehe/-daumen: 3.1875rem / 1.9375rem / 1.6875rem`, `--tfw-chevron: #8E8E93`, `--tfw-success-ink: #17663C`, `--tfw-danger-ink: #A32932`

---

## 3. Bewusste Abweichungen von den Apple HIG (für Menschen mit Aphasie)

1. **Deutlich größere Tippflächen:** Zentrale Kommunikationskacheln, Ja/Nein/Weiß-nicht-Tasten, Vollbild-Aktionen und Listenzeilen bleiben bewusst bei `48px`–`100+ px` statt nur `44×44 pt`. Kopfknöpfe, Zurück und Anruf-Link haben mindestens `--tap-min` (48 px); nur auf Displays bis 700 px Höhe und im flachen Querformat verdichten Blättern-Knöpfe und Zeilen auf 44 px.
2. **Aktiver Tab-Bar-Reiter mit weicher Pill + gefülltem Icon:** Statt ausschließlich blauer Einfärbung trägt der aktive Tab zusätzlich eine hellblaue Pill (`--tfw-soft-blue`), damit der aktive Bereich auch bei Farbsehschwäche eindeutig erkennbar ist (WCAG 1.4.1).
3. **Kombination aus Symbol und Text in Navigations- und Aktionsbuttons:** „Ordnen“, „Bearbeiten“, „Fertig“, „Zurück“ und alle Write-Aktionen zeigen weiterhin verständliche Wörter zusammen mit Symbolen (Erkennen statt Erinnern), nicht nur alleinstehende Icons.
4. **Gemischte Groß-/Kleinschreibung statt Versalien:** Sektionsüberschriften verwenden normale Groß-/Kleinschreibung (`15px`–`17px`, `font-weight: 600`) statt kleiner Versalien (`13px uppercase`), um die Lesbarkeit bei Aphasie und vergrößerter Schrift zu sichern.
5. **Keine rein gestenbasierten Bedienwege:** Sortier- und Schließfunktionen bieten immer sichtbare Button-Alternativen zu Drag-and-drop oder Wischgesten.
6. **Starker zweifarbiger Tastatur-Fokusring:** Für externe Tastaturen und Schalterbedienung deutlich sichtbarer zweifarbiger Fokusring auf allen interaktiven Elementen.

---

## 4. Durchgeführte Prüfungen

- **Statische Analyse & Build:** `ASTRO_TELEMETRY_DISABLED=1 npm run check` (0 Fehler, 0 Warnungen), `npm run lint` (0 Fehler), `ASTRO_TELEMETRY_DISABLED=1 npm run build` (alle 9 Sprachfassungen gebaut).
- **Automatisierte Tests:** `npm run test` — alle 12 Testdateien / 395 Tests bestanden (0 fehlgeschlagen, 0 übersprungen).
- **Browser-Prüfung (lokaler Preview-Server):** Geprüft in Mobile (`390×844`), Tablet (`768×1024`) und Desktop (`1440×900`) über Home, Write, ABC & Zahlen, Satzanfänge, Zeichnen, Einstellungen, Stimme und Kacheln ändern: 0 Konsolenfehler, 0 px horizontaler Überlauf, interaktive Zustandswechsel (Blättern, ABC-Eingabe, Schalter, Segmented Control, Draw-Modal) verifiziert.

---

## 5. Offene Prüfungen auf realen Geräten und mit Nutzern

Folgende Prüfungen konnten im lokalen Browser-Emulator nicht abschließend ersetzt werden und stehen auf realer Hardware noch aus:
1. **Reales iPhone / iPad (iOS Safari & installierter PWA-Modus):** Prüfung von Hardware-Safe-Areas (Dynamic Island / Home Indicator), Zusammenspiel der nativen Bildschirmtastatur mit dem Nachrichtenfeld und Bottom Sheet, Taptic/Vibration sowie `backdrop-filter`-Darstellung.
2. **Bedienungshilfen auf Apple-Geräten:** Realer Test mit **VoiceOver**, **Dynamic Type / Größerer Text** auf iOS und **Kontrast erhöhen / Transparenz reduzieren**.
3. **Nutzerprüfung mit Menschen mit Aphasie:** Überprüfung der Verständlichkeit des randlosen iOS-Chevron-Zurück-Buttons (`‹ Zurück`), der Tab-Bar-Pill und des iOS Segmented Controls im Alltagseinsatz.

---

## 6. Optimierung der Kommunikationsoberfläche (10.12.2026)

### Layout-Hierarchie & neutrale Antwortgruppe
- **Aphasiekarte an erster Stelle (`SeiteTafel.astro`, `SprechhilfeRahmen.astro`):** Der horizontale Einstieg „Meine Aphasiekarte“ steht direkt unterhalb der Seitenüberschrift und oberhalb von *Ja / Nein / Weiß nicht*. Er bleibt auf allen Rasterseiten der Startansicht sichtbar und öffnet ohne automatische Sprachausgabe.
- **Neutrale Gestaltung der Antwortgruppe:** Alle drei Antwortkacheln (*Ja*, *Nein*, *Weiß nicht*) verwenden einheitlich `--sh-flaeche` (`#FFFFFF`), `1.5px solid var(--sh-linie)` und `--sh-tinte` (`#14283D`) statt roter/grüner Success-/Danger-Hintergründe. Die Unterscheidung erfolgt über Piktogramme (`check`, `x`, `question`) und Beschriftungen; Feedback beim Antippen über `--sh-blau-hell`, `--sh-blau` und Haptik.
- **Verfügbarkeit auf weiterführenden Tafeln:** `jaNein` ist nun auch auf `SeiteSituation.astro` (alle 6 Alltagssituationen), `SeiteGespraechOrdner.astro` (*Thema*, *Wie sehr?*, *Nachfragen*) und `SeiteGespraech.astro` aktiv (im Sortiermodus ausgeblendet), während Verwaltungs-, Einstellungs-, Informations- und Eingabeseiten frei davon bleiben.

### Datensparsame Nutzungsanalyse (Umami-Konzept, ohne Erweiterung des Trackings)
Bereits mit dem bestehenden Ereignis `sprechhilfe-gross` (`{ seite, quelle, app }`) lassen sich relative Anteile nach Funktionsgruppen auswerten (`quelle` aus `data-sh-bereich`), ohne dass jemals gesprochene Sätze, Namen, Fotos oder Gesundheitsdaten übertragen werden:
- **Antwortgruppe:** `quelle = 'antwort'`
- **Grundbedürfnisse:** `quelle = 'dringend'`
- **Gesprächssteuerung & Werkzeuge:** `quelle = 'gespraechshilfe' | 'es-geht-um' | 'skala'`
- **Situationsbezogene Kommunikation:** `quelle = 'zuhause' | 'station' | 'arzt' | 'amt' | 'einkauf' | 'unterwegs'`
- **Eigene Nachrichten:** `quelle = 'eigene' | 'foto' | 'geschrieben' | 'satzanfang'`
- **Aphasiekarte:** `quelle = 'gegenueber'` sowie `sprechhilfe-karte-anruf` (Notfallkontakt-Tipps) und `sprechhilfe-karte-angepasst`.

### Qualitativer Nutzertest (Konzept für die Evaluation mit Betroffenen)
- **Aufgaben:** (1) Aphasiekarte dem Gegenüber zeigen, (2) auf eine Rückfrage mit *Ja / Nein / Weiß nicht* reagieren (sowohl auf Start als auch innerhalb *Arzt*), (3) eine direkte Aussage auf Seite 1 oder 2 auslösen, (4) in einen Themenbereich wechseln und per *Zurück* zurückkehren.
### Kriterien & Architekturstand (aktualisiert am 10.12.2026)
- **Kriterien:** Zeit bis zur richtigen Auswahl, Fehlbedienungen, Selbstständigkeit, einhändige Erreichbarkeit, wahrgenommene kognitive Anstrengung sowie persönliche Präferenz (neutrale vs. farbliche Antwortkacheln, Position der Aphasiekarte). Eine geringe Nutzungshäufigkeit einzelner Funktionen begründet allein keine Entfernung.

---

## 7. Vereinfachung der Informationsarchitektur & des Datenmodells (10.12.2026)

- **Start (persönliche Kommunikationstafel):** Zeigt ausschließlich die Aphasiekarte, *Ja / Nein / Weiß nicht* und direkte Kommunikationsaussagen (standardmäßig 2×6 Kacheln aus `STANDARD_START_IDS`). Keine Ordner-, Themen- oder Werkzeugkacheln und keine Navigationspfeile auf Start.
- **Zentrale Aussagenbibliothek (`src/lib/sprechhilfe-bibliothek.ts`):** Alle 65 regulären Aussagen besitzen stabile, sprachunabhängige IDs und sind 10 Filterkategorien zugeordnet. Sowohl *Kacheln anpassen → Weitere Aussagen auswählen* als auch *Mehr sagen → Weitere Aussagen* und die 6 Alltagssituationen greifen auf denselben Bestand zu.
- **Mehr sagen (`SeiteSchreiben.astro`):** Bündelt *Weitere Aussagen* (Bibliothek + Satzanfänge), *Selbst schreiben*, *Kommunikationshilfen* (*Thema*, *Wie sehr?*, *Nachfragen*), *Zuletzt verwendet* und den optionalen, flachen Zugang zu den 6 Alltagssituationen.
- **Konfiguration & Kommunikation getrennt:** Aktive Kommunikationsseiten (*Start*, *Situationen*, *Gesprächshilfen*) enthalten keine *Ordnen*-Buttons mehr; die gesamte Tafel-Personalisierung erfolgt zentral unter *Einstellungen → Kacheln anpassen*.

---

## 8. Konsequente Vereinfachung: Home | Phrases | Settings (10.12.2026)

- **Drei klare Bereiche (`Home | Phrases | Settings`):** Ersetzt *Say more* in allen 9 Sprachfassungen durch das eindeutige Listensymbol (`ph:list-bullets-bold` / `ph:list-bullets-fill`). Die ersten beiden Reiter sind unmittelbare Kommunikationsoberflächen, der dritte dient ausschließlich der Konfiguration.
- **Direkte Aussagenliste statt Vorschaltmenüs (`SeiteSchreiben.astro`, `sprechhilfe-schreiben.ts`):** *Say more* und *Communication tools* entfallen. *Phrases* öffnet direkt die vollständige Aussagenbibliothek (107 Aussagen inkl. *Topic*, visueller *How much?*-Kreise und 33 deduplizierter Satzvorlagen) mit synchronisierter Home-Reihenfolge am Listenanfang, Piktogramm links, alleinigem gesprochenem Satz und Lautsprechersymbol rechts sowie angeheftetem *Write a message*-Einstieg über der Tab-Bar.
- **Gestrafftes *Customize Home* (`EigeneVerwaltung.astro`) & Listen-Migration:** *Tiles or list* entfällt aus den regulären Einstellungen; die Aktionen folgen der Hierarchie *+ Choose phrases* (primär), *Add your own phrase*, *Change order* und *My Home phrases*. Bestehende Listen-Nutzer (`SPRECHHILFE_ANSICHT = 'liste'`) starten kompatibel in *Phrases* inklusive Aphasiekarten-Banner oberhalb von *Ja / Nein / Weiß nicht*.


## 9. Verwaltung der persönlichen Startseite (10.12.2026)

- **Eine Liste.** Die Verwaltung zeigt die sichtbaren Kacheln in ihrer Home-Reihenfolge und gliedert sie nach sechs Kacheln je Rasterseite. Pfeile verschieben jeweils um eine Position. Fokus bleibt beim verschobenen Eintrag. Screenreader erhalten die neue sichtbare Position. Entfernen und Wiederherstellen ändern die Home-Belegung. Die letzte Kachel darf entfernt werden.
- **Auswahl.** „Aussagen hinzufügen“ ist eine bildschirmfüllende Ansicht im vorhandenen Tafeldokument. Ein eigener URL-Fragmentzustand erhält Direktzugriff und Offline-Erreichbarkeit, ohne eine physische Seite pro Sprache in den Cache aufzunehmen. Der Editor für entfernte eigene Sätze und Fotos öffnet aus der Auswahl. Die Home-Zugehörigkeit bleibt beim Bearbeiten erhalten.
- **Speicherung.** Die zentrale Bibliothek und die vorhandenen lokalen Speicherformate bleiben maßgeblich. Eine entfernte Aussage behält ihren Inhalt und ihre Kennung. Rückgängig verwendet die vorherige Ordnung. Erneutes Hinzufügen über Plus hängt den Eintrag am Ende an. Service-Worker-Versionen wurden für alle neun Sprachen erhöht.
- **Prüfung.** Check, Lint, Build aller neun Sprachen und 433 Tests. Mobile Browserprüfung bei 390 × 844 mit sieben Abnahmebildern. Ergänzend 320 px und 150 Prozent Schrift, Sortieren über Seitengrenzen mit Fokusprüfung, Bibliothekssuche, Bearbeitung und Wiederaufnahme persönlicher Sätze, bestehendes Foto aus IndexedDB sowie Offline-Navigation. Die automatisierten Tests decken ältere Sicherungsformate ab.
- **Nutzertests.** Auf realem iOS mit VoiceOver, großer Schrift und einhändiger Bedienung prüfen, ob Entfernen und Rückgängig schnell auffindbar sind und ob Plus und Bearbeiten bei persönlichen Aussagen sicher unterschieden werden. Die lokale Browserprüfung verwendet Chromium.

Die Bedienung orientiert sich an den [Apple Human Interface Guidelines](https://developer.apple.com/design/human-interface-guidelines/) und an [WCAG 2.2, Kriterium 2.5.7](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html).

## Persönliche Aussagen

Die kurze Aussagenliste verwendet eine separate Folge von Aussage-IDs in der bestehenden Ordnung. Ein leerer Eintrag bezeichnet eine bewusst leere Liste. Beim ersten Laden mit früherer Listenpräferenz übernimmt die Anwendung die Home-Reihenfolge. Spätere Änderungen an Home ändern die Reihenfolge der kurzen Liste nicht.


## 10. Visueller Feinschliff der Aussagenverwaltung

Im Ausgangsstand fehlte den dynamischen Einträgen die Klasse `sh-zeile`. Dadurch wirkten die für diese Klasse vorgesehenen Layout- und Trennregeln nicht. Im mobilen Browser belegte der erste Zeilenbutton rund 194 px von 351 px. Weitere Ursachen waren die intrinsische Textbreite, `object-fit: cover` für Piktogramme und eine separat gerenderte Entfernen-Aktion mit einem missverständlichen Startseiten-Label.

Verwaltung und Auswahl verwenden dieselbe Zeilenstruktur. Explizit globale Nachfahren unter der Astro-Komponentenwurzel erfassen die vom Client erzeugten Elemente. Der flexible Textcontainer umbricht, Bild und Stift haben feste Spalten. Gemessen bei 390 px: volle Zeilenbreite von 366 px, identische Stiftposition und ein Trenner von 1 px zwischen den Aussagen. `contain` erhält die vollständigen Piktogramme.

Der Satzeditor wahrt die Dialogsemantik und nutzt am Smartphone die volle sichtbare Höhe. Die Bildzeile öffnet die bestehende Auswahl. Der Switch steuert die Sichtbarkeit der Kachelfelder. Zuordnung und Entfernen aus der Sammlung sind getrennte Aktionen. Die Sortierung verwendet den bestehenden Sortable-Helfer. Ein natives Feld für die nummerierte Zielposition bietet eine Tastatur- und Tippalternative. Beide Listen behalten eigene Reihenfolgen im vorhandenen Speicherformat. Die Service-Worker-Versionen der neun Sprachen wurden erhöht. [Apple HIG zu Listen](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables) · [WCAG 2.2 zu Ziehbewegungen](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html)

Mobiler Chromium-Lauf bei 390 und 320 px. Deutsch wurde frisch und mit Testfoto geprüft. Englisch wurde visuell geprüft, Französisch und Polnisch zusätzlich bei 150 Prozent Schrift. Ein horizontaler Überlauf der französischen Editor-Fußzeile wurde durch eine begrenzte Grid-Spalte behoben und erneut geprüft. Geprüft wurden Editor-Rückfrage, Bildwechsel, Anhören als Bedienelement, Startseiten-Switch, Entfernen und Rückgängig, Sortiergriff und Zielposition, Vorlagensuche und der Schreibzugang. Sicherung und Wiederherstellung mit Testfoto sowie Offline-Neuladen mit Foto und Vollbild waren erfolgreich. Akustische Ausgabe, reale iOS-Tastatur und VoiceOver bleiben für den Gerätetest offen.

---

## 7. Informationsseiten in der App (11.12.2026)

„Über Tap for Words“, „Forschung & Gestaltung“ und der fachliche Kontakt liegen im App-Rahmen unter `/help/` und speisen sich aus denselben Daten wie die Website. Neues Muster: die aufklappbare Zeile (`inhalt/Aufklapp.astro`, natives `<details>`, Zeilenhöhe ≥ 56 px, sichtbarer Fokus). Es gilt nur auf Informationsseiten; die Kommunikationsoberfläche bleibt ohne Akkordeons.

## 11. Angleichung an HIG und Projektregeln (11.12.2026)

Navigation Bar, Tab Bar und Sheet-Hintergrund sind ohne Glaseffekt deckend; dies ersetzt die Frostglas-Angaben früherer Abschnitte. Die Beschriftung der Tab Bar ist größer, Zurück, Kopfknöpfe und Anruf-Link haben mindestens 48 px. Beide Schalter teilen eine Geometrie und zeigen den Zustand auch als Form. Links in neuem Fenster tragen Symbol und vorgelesenen Hinweis. Der Erststart-Hinweis ist ein dunkel hinterlegter Hinweis (Textfarbe als Fläche, weiße Schrift) mit weißer Schaltfläche „Verstanden“; die Beispielkachel trägt einen statischen Rahmen ohne Puls. Offen sind die Prüfung auf realen Apple-Geräten (Safari, installierte PWA, VoiceOver, großer Text, erhöhter Kontrast), ein Nutzertest zu den Schalterformen und die Farbtokens der Website- und Desktop-Komponenten.

## 12. Wort finden (externe Wortsuche)

**Zweck:** Wem ein Wort fehlt, beschreibt es unter „Worte“ (`#wort-finden`, zweite Werkzeugkachel neben „Schreiben“, beide hellblau wie die Aphasiekarte, über der Liste) und öffnet mit einem Tipp einen externen KI-Dienst, der höchstens drei Wörter vorschlägt. Keine Funktion der Sprechhilfe hängt davon ab.

**Konfiguration:** `src/lib/sprechhilfe-wortanbieter.ts` ist die einzige Quelle für Aktivierung, Anbietername, Betreiber, Datenschutz-URL und den Aufbau der Ziel-URL. Alle Texte tragen die Platzhalter `{anbieter}` und `{betreiber}`; der Prompt je Sprache steht in `sprechhilfe-texte/*` (`schreibseite.wortFinden.prompt`), die reine Logik in `src/lib/sprechhilfe-wortfinden.ts`.

**Anbieter tauschen:** `name`, `betreiber`, `datenschutz` und `urlErstellen()` ändern. **Abschalten:** `aktiv: false`; Einstieg, Unteransicht, Hilfeseite, Einstellungs-Eintrag, alle Erwähnungen (Desktop-Spalte, Anleitung, Über, Forschung) und Datenschutzabschnitt entfallen, `#wort-finden` zeigt die Satzliste. Beides wirkt erst nach neuem Build und Veröffentlichung (kein Remote-Schalter).

**Hilfeseite und Erwähnungen:** Die Hilfeseite `/help/find-word/` (`SeiteWortfinden.astro`) ist eine Unterseite wie die übrigen Einstellungen, kein Aufklapper. Alle neuen Texte (Seite, Anleitung, Desktop-Spalte, Über, Forschung) stehen in `src/lib/sprechhilfe-wort-seiten.ts` in neun Sprachen mit dem Platzhalter `{anbieter}`; der Schalter `WORT_FINDEN_AKTIV` in `sprechhilfe-wortanbieter.ts` steuert sie gemeinsam. Statistik: fünf Ereignisse `sprechhilfe-wort-*`, siehe `docs/product-analytics.md`.

**Rücklinks (`ruecklinks`):** Der Prompt `promptMitRuecklinks` bittet den Anbieter, jedes Wort als Markdown-Link auf `{Origin}{pfade.schreiben}#wort=<Wort>` auszugeben (Origin aus `Astro.site`, nie localhost). Das Fragment bleibt beim Aufruf auf dem eigenen Server unsichtbar. `leseWortRuecklink()` (rein, in `sprechhilfe-wortfinden.ts`) decodiert genau einmal, normalisiert NFC und lässt nur Buchstaben, Leerzeichen, Bindestrich und Apostroph bis `WORT_MAX_LAENGE` zu; alles andere (HTML, URLs, Steuerzeichen, Doppelcodierung, Überlänge) ergibt `null` und die Wortsuche mit Hinweis. Ein gültiges Wort wird sofort per `replaceState` aus der Adresse entfernt (`#wort-gefunden`), liegt nur in einer Variable und wird nie automatisch vorgelesen oder gespeichert. Speichern nutzt `speichereNeuenSatz()` wie das Schnellhinzufügen; neue Einträge stehen in „Worte“ oben. Weil der Rücklink oft einen zweiten Tab öffnet, liest jede Änderung vorher den gespeicherten Bestand neu ein (`beobachteBestand()`). „Zurück“ führt von der Wortkarte zu „Worte“. `passeWortgroesseAn()` verkleinert lange Wörter bis 1,5 rem, erst darunter wird getrennt. Der Anbieter hält sich nicht zwingend an die Vorgabe; die Wortsuche funktioniert auch ohne Links.

**`aktiv` und `ruecklinks`:** `aktiv: false` entfernt alles und bereinigt eingehende `#wort=`-Fragmente. `aktiv: true, ruecklinks: false` verwendet den alten Prompt ohne Linkwunsch und blendet Hilfesatz sowie Einstellungshinweise aus; früher erzeugte Links bleiben lesbar. Beides braucht neuen Build.

**Temporärer Chat (`temporaererChat`):** Derzeit aus. `temporary-chat=true` ist ChatGPT-spezifisch und wurde getestet: Ohne Konto (Inkognito) beantwortet ChatGPT die Anfrage dann nicht mehr sofort, ohne den Parameter schon. Deshalb setzt `urlErstellen()` ihn nicht, und `temporaererChat: false` blendet den Hinweis in Einstellungen und Datenschutzseiten aus. Wieder einschalten: `url.searchParams.set('temporary-chat', 'true');` vor `q` ergänzen und `temporaererChat: true` setzen. Ob ChatGPT den Modus aktiviert, wäre nicht zugesichert; es gibt keinen zweiten Versuch mit regulärem Chat.

**Abhängigkeit:** Die Übergabe nutzt den URL-Parameter `?q=` des Anbieters, der sich jederzeit ändern oder eine Anmeldung/Bestätigung verlangen kann. Das ist nicht zugesichert.

**Datenschutzgrenzen:** Die Beschreibung steckt in der externen URL (Browserverlauf, Anbieter); Kodierung ist keine Verschlüsselung. Sie wird nirgends gespeichert (nicht im Entwurf, nicht in Storage, Analytics, Hash oder History-State) und beim Verlassen der Unteransicht verworfen. Es gibt keinen Kontakt zum Anbieter vor dem Tipp (kein preconnect/prefetch, CSP unverändert, die externe Adresse steht erst im Tipp-Handler).

**Nach einem Anbieterwechsel manuell prüfen:** die fünf Testbeschreibungen (Haare trocken, Brot heiß braun, rund Zeit, Wein öffnen, Regen trocken) auf iPhone Safari, Android Chrome und installierter PWA, mit und ohne Anmeldung, bei Cookie-Abfrage, mit installierter Anbieter-App und die Rückkehr zu Tap for Words; ferner, ob der Anbieter die Rücklinks erzeugt (Umlaute, Fragment bleibt erhalten, Rückweg ohne Anmeldung, installierte PWA), ob der temporäre Modus greift, Datenschutzseiten und Anbieter-Link.

**Aufbau von „Worte“ (Stand 15.12.2026):** Kopfzeile, dann eine Raster-Reihe mit den Werkzeugkacheln „Schreiben“ und „Wort finden“ (`auto-fit`, mindestens 8 rem je Spalte: bei großer Schrift oder sehr schmalem Gerät eine Spalte, ohne „Wort finden“ füllt „Schreiben“ die Breite), darunter die scrollbare Liste. Symbol über der Beschriftung, kein Pfeil, Fläche und Rahmen wie `.sh-ausweis-banner`. Ja, Nein und Weiß nicht stehen nur auf Start; alle Seiten, die `SeiteSchreiben` nutzen (Worte, Gespräch, Themen, Situationen), tragen keine Antwortzeile.

## 13. Wort finden direkt in der App (Wortsuche, ausgeschaltet)

**Stand 15.12.2026:** Schalter im Repo auf `false`, nichts davon ist live; online läuft die ChatGPT-Übergabe. Bewusst zurückgestellt, bis Gerätetest und Rückmeldungen zeigen, dass der Umweg über ChatGPT stört. Workers-Tarif ist Paid (läuft am 27.12.2026 aus), Mehrverbrauch über 10.000 Neurons pro Tag würde berechnet. Einschalten: Schalter auf `true`, Wächtertest anpassen, Changelog-Eintrag (Vorschlag unten), bauen, deployen.

**Ablauf:** `src/lib/client/sprechhilfe-wort-intern.ts` (POST `{sprache, beschreibung}`, 10 s Zeitgrenze, verspätete Antworten verworfen, Wörter nur per `textContent`). Tipp auf ein Wort öffnet die vorhandene Wortkarte (Vorlesen, „Wort speichern“); Zurück führt zur selben Liste, „Anderes Wort suchen“ und eine geänderte Beschreibung leeren sie. Nichts wird automatisch gesprochen oder gespeichert.

**Server:** Prompt entsteht nur dort (`src/lib/sprechhilfe-wortprompt.ts`, ein Test hält die Vorlagen gleich zu `schreibseite.wortFinden.prompt`). Reihenfolge der Prüfungen: Schalter (404), Origin (403), Body bis 2 KB, JSON, Sprache, Beschreibung (400), Binding `AI` (503). Antwort `{woerter}` mit `no-store`; Modell-, Kontingent- und Zeitfehler ergeben 503 ohne Inhalt, im Log steht nur die Fehlerart. Beschreibung und Wörter werden nie geloggt oder in die Statistik gegeben.

**Modell:** `@cf/google/gemma-4-26b-a4b-it` über Workers AI (Binding `AI` in `wrangler.jsonc`), mit `chat_template_kwargs.enable_thinking: false`; ohne diesen Schalter verbraucht das Modell alle Tokens für Denkschritte und liefert nichts. Modelltest vom 15.12.2026 (je Sprache 10 erfundene Beschreibungen, Treffer unter den ersten drei): de 9, en 9, fr 9, es 9, it 9, nl 9, pt 9, pl 8, sv 7. Rund 1,3 Neurons je Suche, damit grob 7.500 Suchen pro Tag im Gratis-Kontingent (10.000 Neurons, Reset 00:00 UTC), 1 bis 2 s. Mistral Small 3.1 lag in Schwedisch bei 8, kostet aber das Dreifache. Stichwortfälle („Küche, Brot, heiß, braun“) scheiterten bei allen Modellen. Qwen3 30B ist seit 20.11.2026 abgeschaltet: Cloudflare nimmt Modelle aus dem Angebot, das Modell regelmäßig prüfen. Die Fälle liegen in `scripts/wortsuche-modelltest-faelle.json`.

**Grenzen:** Im Free-Plan endet ein leeres Kontingent mit Fehler statt Rechnung; bei Workers Paid wird Mehrverbrauch berechnet (Marcs Konto: Paid bis 27.12.2026, danach Free, wenn nicht verlängert; Schätzung: rund 0,0014 Cent je Suche über dem Tageskontingent, also etwa 1,40 $ pro 100.000 Suchen). Die Origin-Prüfung ist fälschbar. Die Modellkennung endet in der API auf `-external`; ob die Verarbeitung bei Cloudflare bleibt, ist nicht belegt. Eine Verarbeitung in der EU wird nirgends behauptet.

**Einschalt-Checkliste (nur Marc):**
- [x] Workers-Tarif geprüft: Paid bis 27.12.2026 (siehe Grenzen). Rate-Limiting-Regel für `/api/wort` ist seit 15.12.2026 aktiv (Zone tapforwords.app, 5 Anfragen pro 10 s und IP und Rechenzentrum, Sperre 10 s, Regel-ID 3eb86031531d40578119efb19c49fc67). Die Funktion akzeptiert nur die Herkunft tapforwords.app, www.tapforwords.app und localhost
- [ ] Trefferquote je Sprache akzeptiert (Schwedisch 7 von 10 liegt unter der Schwelle 8)
- [ ] Rechtliches bewertet: eigene Verantwortlichkeit, möglicher Gesundheitsbezug, Auftragsverarbeitung mit Cloudflare, Zweckbestimmung (MDR); Datenschutztexte (Hilfe, de/en/fr) danach prüfen
- [ ] Auf iPhone und Android getestet, auch als installierte App; Speicherort nach dem ChatGPT-Rücklink prüfen (Safari und installierte App haben auf iOS vermutlich getrennte Speicher)
- [ ] Mit mindestens einem Menschen mit Aphasie ausprobiert
- [ ] Texte in `sprechhilfe-wort-seiten.ts` nennen den Anbieter nur als Platzhalter, prüfen ob sie zur internen Suche passen. Statistik: Fehler des eigenen Dienstes (Dienst nicht erreichbar, kein Wort) und die Wahl eines Vorschlags sind nicht erfasst und müssten ergänzt werden
- [ ] `WORTSUCHE_INTERN.aktiv` auf `true`, Wächtertest (`sprechhilfe-wortfinden.test.ts`, „ist im Repo ausgeschaltet“) bewusst anpassen, bauen, `wrangler pages deploy`
- [ ] `CHANGELOG.md` unter `## [Unreleased]`, Vorschlag: Deutsch „**Neu:** Wort finden zeigt bis zu drei Wörter jetzt direkt in der App, ohne Wechsel zu einem anderen Dienst.“ / English „**New:** Find a word now shows up to three words right inside the app, with no switch to another service.“
