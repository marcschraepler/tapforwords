# Product Analytics

Stand: 15. Dezember 2026. Werkzeug: Umami unter `stats.msvg.eu`, Website „Tap for Words“.

Leitsatz: so viel Erkenntnis wie sinnvoll, so wenig Information über Menschen und ihre Kommunikation wie möglich. Die App funktioniert vollständig ohne Statistik.

## Technik und Regeln

Einzige Schnittstelle im Browser ist `src/lib/umami-track.ts`. Daneben steht nur die anonyme Kachelzählung (Abschnitt „Kachelzählung“).

- **Nie erfasst:** Satztexte (vorgegebene oder eigene), geschriebene Nachrichten, Kachel-IDs, Antworten, Bedürfnisse oder Beschwerden (in der Seitenstatistik; Ausnahme ist die Kachelzählung unten), Fotos und Dateinamen, Namen, Kontaktdaten, Telefonnummern, Aphasiekarte, Formulareingaben, Tastatureingaben, Inhalte aus LocalStorage oder IndexedDB, Klickpositionen, Bildschirmaufzeichnungen, eigene Nutzerkennungen.
- **Allowlist:** Ereignisname, Schlüssel und Wert müssen in `EREIGNISSE` stehen. Alles andere wird nicht gesendet.
- **Adressen:** nur bekannte App-Seiten; `#`-Teil und Seitentitel werden nie gesendet; von Parametern nur `von`, `utm_source`, `utm_medium`, `utm_campaign` mit festen Werten; von fremden Herkunftsseiten nur die Domain. Orts- und Gesprächsseiten werden zu `situation` und `conversation` zusammengefasst.
- **Höchstens einmal:** Jedes Ereignis mit gleichen Werten wird je geladener App nur einmal gesendet.
- **Widerspruch:** Bei Global Privacy Control oder Do Not Track wird der Tracker nicht geladen.
- **Ausfall:** Fehler im Filter oder beim Senden werden verschluckt; ohne Tracker geschieht nichts. Offline erfasste Ereignisse gehen verloren.

Ein neues Ereignis braucht: Eintrag in `EREIGNISSE`, Aufruf, Test in `src/lib/__tests__/analytics.test.ts`, Zeile in diesem Katalog und eine Prüfung, ob die Datenschutzerklärung noch stimmt. Neue Seiten müssen in `SEITEN` stehen, sonst werden sie nicht gezählt (ein Test prüft das gegen den Build).

## A. Ereigniskatalog

Alle Namen beginnen mit `sprechhilfe-`. Jede Zahl bedeutet: „in so vielen App-Ladevorgängen kam das mindestens einmal vor“, nicht „so oft“.

| Ereignis | Auslöser | Eigenschaften | Wozu | Grenzen der Deutung |
| --- | --- | --- | --- | --- |
| `gross` | Satz groß angezeigt | `quelle`: kacheln, gespraech, satzanfang, geschrieben, orte, eigene, verlauf, karte, sonst; `app`: installiert ja/nein | Wird die Kernfunktion genutzt, über welche Bereiche | Anzeige ist nicht gleich gelungene Verständigung; auch Ausprobieren zählt |
| `stopp` | Ansage abgebrochen | `quelle`: gross, probe | Hinweis auf zu lange oder unerwünschte Ansagen | Abbruch hat viele Gründe |
| `stimme-fehlt` | Ansage nicht möglich | `grund`: keine-stimme, nicht-unterstuetzt, ansage-fehlgeschlagen | Technische Zuverlässigkeit der Sprachausgabe | Stumm geschaltete Geräte werden nicht erkannt |
| `stimme` | Stimmart gewählt | `art`: sprechhilfe, geraet | Lohnt sich die mitgelieferte Stimme | Nur wer die Einstellung ändert |
| `sprache` | Sprache gewechselt | `ziel`: eine der neun Sprachen | Welche Sprachfassungen gefragt sind | Verteilung aller Nutzer zeigen die Seitenpfade |
| `satz-neu` | Eigenen Satz angelegt | – | Wird Personalisierung genutzt | Sagt nichts über Menge oder Inhalt |
| `foto-neu` | Eigenes Foto angelegt | – | Wie oben | Wie oben |
| `karte-angepasst` | Aphasiekarte geändert | – | Wird die Karte persönlich genutzt | Wie oben |
| `drucken` | Karte oder Blatt gedruckt | – | Bedarf an Papier | Druckdialog, nicht Ausdruck |
| `link-kopieren` | App-Link kopiert | – | Weitergabe | Kein Nachweis, dass er ankommt |
| `install-knopf` | Installationsknopf benutzt | `ergebnis`: accepted, dismissed, unbekannt | Funktioniert der Installationsweg | Nur Browser mit Installationsdialog |
| `installiert` | Browser meldet Installation | – | Installationen | iOS meldet das nie |
| `app-start` | Start vom Startbildschirm oder Kurzbefehl | `weg`: startbildschirm, kurzbefehl | Nutzung der installierten App, auch auf iOS | Ein nur wieder geöffnetes Fenster zählt nicht |
| `rueckmeldung` | Rückmeldung abgesendet | `art`: gefaellt, problem, idee, ohne | Stimmungsbild | Inhalt steht in der E-Mail, nicht in Umami |
| `kontakt-formular` | Kontaktformular abgesendet | – | Interesse von Fachleuten | – |
| `navigator` | Link zum Schlaganfall-Navigator | – | Wird der Verweis genutzt | – |

Die Zeile `navigator` wird per `data-umami-event` im Markup ausgelöst und unterliegt nicht der Einmal-Regel.

### Erstnutzung, Audio und Fehler

Am 14.12.2026 auf Marcs Entscheidung eingeschaltet, obwohl die erste offene Datenschutzfrage nicht geklärt ist.

| Ereignis | Auslöser | Eigenschaften | Wozu | Grenzen der Deutung |
| --- | --- | --- | --- | --- |
| `onboarding-angezeigt` | Hinweis beim ersten Start erscheint | – | Bezugsgröße für die Erstnutzung | Auch nach gelöschten Browserdaten |
| `onboarding-abgeschlossen` | Hinweis beendet | `weg`: verstanden, angetippt | Wird der Hinweis verstanden oder übergangen | Sagt nichts darüber, ob er gelesen wurde |
| `audio-start` | In der Großanzeige ist etwas zu hören | – | Kommt die Sprachausgabe zustande | Stumm geschaltete Geräte zählen mit |
| `audio-wiederholt` | „Nochmal“ | – | Reicht einmaliges Hören | Gründe unbekannt |
| `speicher-fehler` | Speichern im Browser scheitert | `grund`: quota, unknown | Datenverlust erkennen | Nur LocalStorage |
| `sicherung-fehler` | Sicherungsdatei nicht erstellt | `grund`: unknown | Zuverlässigkeit der Sicherung | – |
| `wiederherstellung-fehler` | Sicherung nicht eingelesen | `grund`: format, quota, unknown | Zuverlässigkeit der Wiederherstellung | Falsche Datei zählt als format |

### Wort finden (seit 15.12.2026)

Eigene Eigenschaften, damit sichtbar wird, ob die Funktion gebraucht wird und ob der Umweg über den externen Dienst Menschen verliert. Beschreibung und gefundenes Wort gehen nie an die Statistik, auch nicht Länge oder Sprache.

| Ereignis | Auslöser | Eigenschaften | Wozu | Grenzen der Deutung |
| --- | --- | --- | --- | --- |
| `wort-offen` | Ansicht „Wort finden“ geöffnet | `weg`: saetze (Einstieg unter „Worte“, Wert bleibt aus Gründen der Vergleichbarkeit), link (Adresse mit `#wort-finden`, etwa von der Hilfeseite oder als Lesezeichen); `app` | Wird der Einstieg gefunden, wirkt die Hilfeseite | Neuladen der Seite zählt als link |
| `wort-suche` | Suche gestartet (Übergabe an den Dienst ausgelöst) | `anzahl`: 1, 2, 3plus (Suchen je geladener App); `ziel`: anbieter, intern; `app` | Wer nutzt es, wie oft je Besuch | Ab der dritten Suche nicht weitergezählt; ob das Fenster wirklich aufging, ist unbekannt |
| `wort-zurueck` | Rückweg mit Wort aus dem Dienst | `ergebnis`: gueltig, ungueltig; `app` | Kommt der Umweg zurück | Der Rückweg öffnet oft einen neuen Tab, auf dem iPhone mitunter in Safari statt in der installierten App |
| `wort-genutzt` | Gefundenes Wort vorgelesen oder gespeichert | `art`: vorgelesen, gespeichert; `app` | Hilft das Ergebnis | Vorlesen ohne Ton zählt nicht |
| `wort-fehler` | Etwas hat nicht geklappt | `grund`: leer, offline, fenster, voll, gesperrt | Wo Menschen hängen bleiben | Fehler des eigenen Dienstes (Wortsuche in der App) werden nicht erfasst |

Was die Zahlen beantworten:

| Frage | Antwort in Umami | Grenze |
| --- | --- | --- |
| Wer nutzt die Funktion? | Besuche mit `wort-suche`, aufgeteilt nach Land, Gerät, Browser, Sprachfassung (Seitenpfad) und `app` | Ob jemand betroffen, angehörig oder fachlich tätig ist, ist nicht erkennbar |
| Wie häufig? | Anteil der Besuche mit `wort-suche`; `anzahl` zeigt die erste, zweite oder weitere Suche je geladener App | Ein Rückweg aus dem Dienst lädt die App neu und setzt den Zähler zurück |
| Klappt es? | Trichter `wort-offen`, `wort-suche`, `wort-zurueck`, `wort-genutzt` | Wegen des neuen Tabs nur Verhältnisse betrachten, keine Einzelwege |

### Entfernt oder vergröbert (seit 14.12.2026)

| Früher | Jetzt | Grund |
| --- | --- | --- |
| Ein Ereignis je angetipptem Satz | Einmal je Ladevorgang | Ergab mit Zeitstempeln einen Kommunikationsverlauf |
| `quelle` mit Ort und Kachelart (arzt, antwort …) | Grobe Gruppe | Legt Aufenthaltsort oder Gesprächsinhalt nahe |
| `seite`, `lang`, `ort` | entfällt | Steht bereits in der Seitenadresse |
| `karte-anruf` | entfällt | Kontaktaufnahme ist Kommunikationsverhalten |
| `bitten`, `schwer` an der Karte | entfällt | Beschreibt Einschränkungen der Person |
| `anzahl` bei Fotos | entfällt | Keine Entscheidung hängt daran |
| `problem` bei Rückmeldungen | nur `art` | Problemkategorie gehört in die Nachricht |
| Volle Adressen, Titel, Herkunfts-URLs | siehe Regeln oben | Konnten Eingetipptes und fremde Kennungen enthalten |

Zahlen ab dem 14.12.2026 sind deshalb nicht mit früheren vergleichbar. Alte Daten in Umami wurden nicht gelöscht.

## Kachelzählung

Am 14.12.2026 auf Marcs Entscheidung eingebaut, um zu sehen, ob die Startkacheln und Ja, Nein, Weiß nicht benutzt werden.

- **Weg:** App → `POST /api/kachel` (nur der Name) → `functions/api/kachel.ts` → eigene Umami-Website „Tap for Words – Kacheln“ (`ad0e735d-ba08-46fa-b75e-579624bc11a7`).
- **Anonym:** Die Funktion reicht weder IP noch Browserkennung oder Kopfzeilen weiter, sondern setzt feste Werte. In Umami stammt alles aus einem Sammeleintrag; „Besucher“, „Besuche“, Gerät und Browser sind dort bedeutungslos.
- **Umfang:** nur die Kennungen in `src/lib/kachel-zaehlung.ts`; eigene Sätze und Fotos nie. Je geladener App höchstens einmal je Kachel; nichts bei Global Privacy Control oder Do Not Track, nichts außerhalb von `tapforwords.app`.
- **Ablesen:** Website „Tap for Words – Kacheln“ → Events. Die Zahl heißt „in so vielen App-Ladevorgängen angetippt“.
- **Grenzen:** Kein Nachweis für Nutzen. Jeder mit Kenntnis der Adresse könnte Meldungen erzeugen. Bei sehr wenigen Nutzern ließe sich über die Uhrzeit ein Bezug zu einem Besuch der Seitenstatistik vermuten.

Ein Eintrag `test` vom 14.12.2026 stammt von der Einrichtung.

## B. Dashboard-Konzept

Nur Anteile und Verläufe betrachten; keine Aussage über Zahl der Betroffenen oder therapeutische Wirkung.

| Bereich | Ansicht | Entscheidung, die es stützt |
| --- | --- | --- |
| Reichweite | Seiten, Herkunft, Länder, Geräte | Welche Sprachen, Kanäle und Bildschirmgrößen Vorrang haben |
| Erstnutzung | `onboarding-abgeschlossen` zu `onboarding-angezeigt`; Anteil Besuche mit `gross` | Ob der Einstieg verständlich genug ist |
| Kernfunktion | `gross` nach `quelle`, `stopp` | Welche Bereiche gepflegt oder vereinfacht werden |
| Personalisierung | `satz-neu`, `foto-neu`, `karte-angepasst` | Ob sich Aufwand an diesen Funktionen lohnt |
| Installation | `install-knopf`, `installiert`, `app-start` | Ob die Installationshilfe reicht |
| Technische Zuverlässigkeit | `stimme-fehlt` nach `grund`, je Browser und System | Wo Sprachausgabe nachgebessert werden muss |
| Rückmeldungen | `rueckmeldung` nach `art` | Ob Probleme zunehmen |
| Wort finden | `wort-offen`, `wort-suche` nach `anzahl` und `app`, `wort-zurueck`, `wort-genutzt`, `wort-fehler` | Ob die Funktion gebraucht wird und ob der Umweg über ChatGPT Menschen verliert |

## C. Umami einrichten

Eingerichtet ist das Board „Tap for Words – Produkt“ (Boards, https://stats.msvg.eu/boards/ef6454f5-8da4-4e04-9b6f-dde8f66a3cb8) mit: Seiten und Sprachfassungen, Herkunft, Funktionsnutzung und Fehler, Ereignisse im Verlauf, Geräte, Länder. Zeitraum oben rechts auf mindestens 30 Tage stellen; bei kleinen Zahlen keine Schlüsse ziehen.

Bei Bedarf in der Website-Ansicht:

- **Events** → Properties: Verteilung von `quelle`, `grund`, `weg`, `ergebnis`, `art`.
- **Breakdown:** `stimme-fehlt` nach Browser und Betriebssystem; `wort-suche` nach Land, Gerät und Browser.
- **Goals:** `sprechhilfe-gross` als Ziel ergibt den Anteil der Besuche mit Kernfunktion; `sprechhilfe-wort-suche` den Anteil der Besuche mit Wortsuche.

Session Replay und Heatmaps bleiben ausgeschaltet.

## D. Grenzen der Deutung

- Ein Besucher ist nicht gleich eine betroffene Person; Angehörige, Fachleute, Neugierige und Entwickler zählen mit.
- Installation heißt nicht dauerhafte Nutzung.
- Gesprochen oder groß angezeigt heißt nicht verstanden.
- Seltene Funktionen können für einzelne Menschen entscheidend sein; niedrige Anteile allein rechtfertigen kein Entfernen.
- Offline-Nutzung, Inhaltsblocker und Do Not Track fehlen in den Zahlen.
- Sitzungskennungen sind keine Personen.
- Qualitative Tests mit Menschen mit Aphasie bleiben nötig.

## Offene Datenschutzfragen

Keine davon ist geklärt; nichts hier ist eine Rechtsfreigabe.

1. **Einwilligung.** § 165 Abs. 3 TKG 2021 verlangt für das Erheben personenbezogener Daten durch Dienste der Informationsgesellschaft eine informierte Einwilligung, außer das ist für den gewünschten Dienst unbedingt erforderlich ([RIS](https://www.ris.bka.gv.at/NormDokument.wxe?Abfrage=Bundesnormen&Gesetzesnummer=20011678&Paragraf=165)). Die Datenschutzbehörde hält Dienste, die Nutzerverhalten auswerten, nicht für technisch notwendig ([DSB-FAQ](https://www.dsb.gv.at/faqs/datenschutz-cookies); zu Analyse ohne Cookies sagt sie nichts Ausdrückliches). Nach den [EDSA-Leitlinien 2/2023](https://www.edpb.europa.eu/system/files/documents/2024-10/edpb_guidelines_202302_technical_scope_art_53_eprivacydirective_v2_en_0.pdf) (Rn. 53–55) fällt auch ein Skript, das Informationen vom Gerät zurücksendet, unter Art. 5 Abs. 3 ePrivacy-Richtlinie; über Ausnahmen sagen sie nichts. Das betrifft die schon bisher laufende Statistik ebenso wie die am 14.12.2026 ergänzten Ereignisse.
2. **Gesundheitsdaten.** Ob die Nutzung einer Aphasie-Hilfe auf Gesundheit schließen lässt (Art. 9 DSGVO), ist nicht geklärt.
3. **Speicherdauer.** Eine automatische Löschung in Umami ist nicht eingerichtet bekannt; die Datenschutzerklärung nennt keine Frist.
4. **Serverseite.** Standort und Betreiber von `stats.msvg.eu` (hinter Cloudflare), Protokolle von Server und Proxy mit IP-Adressen und der tatsächliche Wechselrhythmus der Sitzungskennung (`SALT_ROTATION`, Vorgabe monatlich) sind nicht geprüft.

Mögliche Wege zu 1: Einwilligung einholen, Statistik ganz abschalten, oder nach rechtlicher Beratung beim berechtigten Interesse bleiben.
