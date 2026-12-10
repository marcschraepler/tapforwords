# Umsetzungsauftrag: Persönliche Aussagen in Tap for Words

Setze die folgenden sechs Arbeitspakete im bestehenden Projekt um und stelle den getesteten Stand Marc **zur lokalen Abnahme** bereit. Dieser Auftrag enthält die freigegebenen Produktentscheidungen und die erwarteten Ergebnisse. **Kein Push, Release oder Deployment vor Marcs gesonderter Freigabe.**

## Arbeitsbasis

- Projekt: `/Users/marc/Developer/tapforwords`. Repository: [marcschraepler/tapforwords](https://github.com/marcschraepler/tapforwords). Geprüfter Ausgangsstand: `22714cdb31c4a5502517763de7e758964d971036` auf `main`.
- Prüfe zuerst `git status -sb` und `git rev-parse HEAD`. Berücksichtige neuere Änderungen und erhalte fremde lokale Arbeit. Lies `AGENTS.md`, `CHANGELOG.md` und `docs/ios-hig-audit-and-design-system.md`.
- Das Projekt verwendet Astro, TypeScript, npm und Node ab Version 24. Verwende die vorhandenen Komponenten, Piktogramme, Sprachdateien und Tests. Persönliche Daten bleiben auf dem Gerät. Die Aufgabe erfordert weder ein Backend noch neue externe Abhängigkeiten.
- Bearbeite die Pakete in der angegebenen Reihenfolge. Ergänze bei den Datenänderungen zuerst die angegebenen Regressionstests. Prüfe jede Änderung über ihren normalen Einstiegspunkt. Melde tatsächliche Abweichungen zwischen aktuellem Code und Auftrag, wenn sie das Ergebnis beeinflussen.

## Was Marc lokal ausprobieren können muss

| Ort | Verbindliches Verhalten |
|---|---|
| Home | Die bestehende Kommunikationstafel öffnet wie bisher. Aphasiekarte, Ja/Nein/Weiß nicht, 2×3-Raster, Standardbelegung, manuelle Seitenwechsel und direkt sprechende Kacheln bleiben erhalten. |
| Phrases | Die erste Ansicht zeigt die Antwortgruppe, die kurze sprechbare Liste, „Weitere Aussagen“ und „Nachricht schreiben“. Ein Tipp auf eine Aussage startet ihre bisherige Ausgabe. Die Kommunikationsliste hat keinen Bearbeitungsmodus. |
| Weitere Aussagen | Der gesamte Vorlagenbestand bleibt mit Piktogrammen, Suche und Kategorien sprechbar. Wer einen Satz einmal benötigt, kann ihn direkt sagen. Erst ausdrückliches „In Aussagen merken“ nach der Ausgabe fügt ihn der kurzen Liste hinzu. |
| Settings → Aussagen verwalten | Ein einziger Verwaltungseinstieg öffnet **eine Seite** mit „Meine Aussagen“ und „Home-Kacheln“. Beide Abschnitte öffnen denselben Satzeditor. Hier lassen sich auch Vorlagen merken. Nur hier werden Aussagen bearbeitet, Home-Kacheln entfernt oder umgeordnet. |

**Beispiel für die fachliche Trennung.** Eine Angehörige speichert „Ich möchte meine Tochter anrufen“. Der Satz ist sofort in Phrases sprechbar. Über „Auf Home anzeigen“ kann sie später eine Kachel ergänzen. Ein kurzes Kachelwort und ein Foto sind freiwillig. Nimmt sie die Kachel von Home, bleiben Satz und Foto in Phrases. Eine mitgelieferte Home-Kachel wie „Toilette“ wird bei einer neuen Einrichtung nicht automatisch auch in der kurzen Liste angezeigt.

Home, Phrases und Settings bleiben die drei Hauptreiter. Nutze das HIG-orientierte Designsystem und WCAG 2.2 AA. Erhalte bestehende Sprach- und Stimmeinstellungen, die Aphasiekarte, Vollbild, freies Schreiben, große Buchstaben- und Zahlentasten, Offline-Nutzung und Sicherungen. Keine Situationsordner, automatische Umsortierung oder zusätzliche Hauptnavigation einführen.

## 1. Kurze Liste und Home getrennt berechnen

Einstieg: `src/lib/sprechhilfe-bibliothek.ts`, `src/lib/sprechhilfe-ordnung.ts`, `src/lib/client/sprechhilfe-bestand.ts`; Tests in `src/lib/__tests__/sprechhilfe-ordnung.test.ts` und `sprechhilfe-bibliothek.test.ts`. Die vorhandenen ID-Funktionen und den Katalog verwenden. Die kurze Liste ist eine geordnete Auswahl von Referenzen. Sätze, Übersetzungen, Bilder und Audiodaten weiterhin aus ihren bestehenden Quellen lesen.

Startbelegung bei einer neuen Einrichtung in dieser Reihenfolge: `langsamer`, `ja-oder-nein`, `nicht-das`, `entscheiden`, `mitreden`, `erzaehlen`, `mit-mir-reden`, `familie-anrufen`. Alle acht müssen in allen neun Sprachen auflösbar sein. Home behält seine zwölf Standard-IDs. Keine Kopie von Home vor die acht Sätze setzen.

Speichere die Reihenfolge der kurzen Liste als ausdrücklich vorhandene ID-Liste. Fehlendes Feld bedeutet „noch nicht initialisiert“. Ein vorhandenes leeres Array bedeutet „bewusst leer“. Beim Verwenden eines weiteren Ordnungseintrags dessen Leerwert gezielt in `pruefeOrdnung` erhalten. Andere leere Ordnungseinträge wie bisher behandeln. Für Phrases keine Hilfsfunktion verwenden, die entfernte Standard-IDs automatisch wieder einfügt.

**Beispieltest.** Gegeben seien Home = [hilfe, toilette] und Phrases = [langsamer]. Zweimaliges Merken von aufschreiben ergibt Phrases = [langsamer, aufschreiben]. Home bleibt [hilfe, toilette]. Nach Ergänzen von aufschreiben auf Home und anschließender Entfernung sind beide Listen wieder in genau diesem Zustand. Nach Entfernung beider Vorlagen aus Phrases bleibt Phrases auch nach Neuladen leer.

## 2. Bestehende Geräte und Sicherungen übernehmen

Einstieg: `src/lib/sprechhilfe-ordnung.ts`, `src/components/SprechhilfeRahmen.astro`, `src/lib/sprechhilfe-sicherung.ts` und `src/lib/client/sprechhilfe-sicherung.ts`. Entscheidungsreihenfolge: (1) vorhandene Phrases-Liste einschließlich [] verwenden; (2) bei fehlender Liste und früherer Listenpräferenz die aktuell sichtbaren Home-IDs in ihrer tatsächlichen Reihenfolge übernehmen; (3) sonst mit den acht Startwerten beginnen. In beiden Initialisierungen bestehende persönliche Texte, Fotos und individuell geänderte Standardvorlagen einmalig erhalten und fehlende persönliche Einträge in ihrer bisherigen relativen Reihenfolge ergänzen. Nach erfolgreicher Übernahme den neuen Zustand speichern. Die bestehende Entscheidung, welcher Reiter beim Start öffnet, separat erhalten.

Den Fotobestand vor der erstmaligen dauerhaften Übernahme laden. Misslingt der Zugriff auf IndexedDB, verfügbare Aussagen weiter anzeigen und die Migration später wiederholen. Fehlende Fotoauflösung darf keine gespeicherte ID entfernen. Der Verlauf ist keine Quelle für Mitgliedschaften.

Sicherungsversion 1 weiterhin lesen. Die neue Auswahl in Export, Validierung, Import und bewusstes Zurücksetzen aufnehmen. Bei fehlendem neuen Feld eine vorhandene lokale Auswahl bewahren. Bereits vorhandene lokale Texte und Fotos beim additiven Import erhalten. Neue gesicherte Reihenfolge bei Import auf ein leeres Gerät exakt wiederherstellen, auch []. Tests mit alter und neuer Sicherung, wiederholtem Import und einem bereits personalisierten Zielgerät ergänzen. Eine importierte Auswahl darf lokal vorhandene persönliche Inhalte nicht unerreichbar machen.

**Beispieltest.** Alte Listenpräferenz, Home = [toilette, hilfe], verborgenes eigenes Foto F, keine gespeicherte Phrases-Liste. Nach erfolgreicher Übernahme lautet Phrases [toilette, hilfe, F]. Anschließend Home zu [hilfe, toilette] umordnen. Neustart und Export/Import auf leerem Gerät müssen [toilette, hilfe, F] erhalten.

## 3. Gemeinsame Änderungen an Aussagen kapseln

Einstieg: `src/lib/client/sprechhilfe-startseite.ts` mit `oeffneBlatt`, `speichereSatz`, `speichereStandard` und `speichereAlsFoto`; außerdem `src/lib/sprechhilfe-saetze.ts`, `src/lib/sprechhilfe-fotos.ts` und `src/lib/sprechhilfe-grenzen.ts`. Bestehenden Editor und Validierung wiederverwenden. Beide Listen anhand derselben ID aktualisieren. Keine zweite Inhaltskopie anlegen.

| Aktion | Erwarteter Zustand |
|---|---|
| Eigener Satz wird gespeichert | Ein Eintrag am Ende von Phrases. Home unverändert. Neue eigene IDs sind bei `ordneStart` heute implizit sichtbar. Diesen Fall beim Anlegen ausdrücklich behandeln. |
| Aussage wird Home hinzugefügt | Ein Eintrag am Ende von Home. Eine vorhandene Position in Phrases bleibt erhalten. |
| Eigener Satz wird umbenannt oder erhält ein persönliches Foto | Text-Hash oder Typ der ID kann wechseln. Alte ID in beiden Reihenfolgen und den zugehörigen Sichtbarkeitsdaten ersetzen. Position, Foto und übrige Aussagen bleiben erhalten. |
| Kachel wird von Home genommen | Nur die Home-Zugehörigkeit ändern. Derselbe Satz und sein Bild bleiben zugänglich. Rückgängig stellt die alte Position wieder her. |
| Vorlage wird aus der kurzen Liste entfernt | Nur die Phrases-Referenz entfernen. Die Vorlage bleibt in „Weitere Aussagen“ sprechbar. |
| Persönlicher Inhalt wird endgültig gelöscht | Erst nach Bestätigung Inhalt und Referenzen aus beiden Ansichten entfernen. Abbrechen erhält alle Daten. |
| Schreiben oder Fotoablage schlägt fehl | Entwurf und bisherige Inhalte erhalten. Erfolg erst nach erfolgreichem Speichern anzeigen. Doppeltes Antippen oder Wiederholen erzeugt keine zweite Aussage. |

Freies Schreiben erlaubt heute 200 Zeichen, gespeicherte eigene Sätze 120. Unterstütze die gesamten 200 Zeichen beim Erstellen, Bearbeiten, Verknüpfen eines Fotos, Sichern und Wiederherstellen. Insbesondere Foto-Textbereinigung auf eine eigene Begrenzung prüfen. 20 eigene Texte und 12 Fotos als bestehende Kapazitätsgrenzen beibehalten. Eine volle Sammlung melden und den Entwurf erhalten. Test mit 121 und 200 Zeichen sowie einer vollen Sammlung.

## 4. Gesprächsoberflächen anschließen

Einstieg: `src/components/sprechhilfe/SeiteSchreiben.astro`, `src/lib/client/sprechhilfe-schreiben.ts`, `src/components/SprechhilfeRahmen.astro`. Auf der normalen Phrases-Seite die kurze Auswahl rendern. In „Weitere Aussagen“ die vollständige Bibliothek mit Suche und Kategorien verwenden. Der normale Zeilentipp spricht sofort. Nach der Ausgabe einer ungemerkten Vorlage ist „In Aussagen merken“ möglich. Nur ausdrückliches Merken ändert Daten. Zurück stellt Suchtext, Kategorie, Fokus und sinnvolle Scrollposition wieder her. Eine freie Nachricht lässt sich auf dieselbe Weise merken. Bei einer Vorlage ihre ID übernehmen, bei einer freien Nachricht den persönlichen Text.

Die 107 Zeilen beim ersten Laden nicht kurz als persönliche Liste zeigen. Vorhandene direkte Links, Sprachrouten, Schreibansicht, Verlauf, große Tasten und Vollbild an ihren bestehenden Einstiegspunkten prüfen. `src/components/sprechhilfe/SeiteTafel.astro`, `src/components/sprechhilfe/Raster.astro` und `src/lib/client/sprechhilfe-kacheln.ts` sind Vergleichspunkte für das bestehende Home-Verhalten.

## 5. Verwaltung anschließen und testen

Einstieg: `src/components/sprechhilfe/EigeneVerwaltung.astro` und `src/lib/client/sprechhilfe-startseite.ts`. Den vorhandenen Einstieg in Settings zu „Aussagen verwalten“ weiterentwickeln. Beide Abschnitte gleichzeitig auf einer Seite rendern. Beide übergeben dieselbe Aussage-ID an denselben Editor. Rückkehr und Fokus führen zum aufrufenden Eintrag. Unter „Meine Aussagen“ persönliche Sätze anlegen und Vorlagen merken. Unter „Home-Kacheln“ auch mitgelieferte Kacheln anzeigen, die in der kurzen Liste fehlen. Zum Verschieben eine Zeile und eine benannte Zielposition wählen. Platz 12 auf 2 verschiebt die bisherigen Plätze 2 bis 11 jeweils um eins. Abbruch vor der Zielwahl erhält die Reihenfolge. Die letzte Kachel lässt sich entfernen und wiederherstellen.

**Akzeptanztest für den gemeinsamen Editor.** In Settings einen Satz mit Foto speichern und zusätzlich auf Home legen. Über „Home-Kacheln“ den Text ändern. Über „Meine Aussagen“ denselben geänderten Satz samt Foto öffnen. In Phrases den Satz antippen: Die Ausgabe startet, kein Editor öffnet sich. Anschließend die Kachel in Settings von Home nehmen: Der Satz bleibt mit Bild in Phrases, Home enthält ihn nicht mehr.

## 6. Abnahme und Übergabe

Alle neuen Texte einschließlich zugänglicher Namen in `src/lib/sprechhilfe-texte/{de,en,es,fr,it,nl,pl,pt,sv}.ts` pflegen. Bei 320 px und vergrößerter Schrift prüfen. Mit Tastatur Sprechen, Merken, Erstellen, Verschieben und Rückkehr durchspielen. Mobil mit frischem Profil und alter personalisierter Liste samt Foto prüfen. Nach erstem Online-Aufruf offline neu laden, sprechen bzw. vorhandene Ausgabe anzeigen, bearbeiten, schließen und erneut öffnen. Sprachverfügbarkeit des Geräts getrennt vom Erfolg der lokalen Speicherung bewerten.

**Vier Pflichtprüfungen** im Projektverzeichnis ausführen und die Ergebnisse einzeln berichten:

```sh
ASTRO_TELEMETRY_DISABLED=1 npm run check
npm run lint
ASTRO_TELEMETRY_DISABLED=1 npm run build
npm run test
```

**Lokale Abnahme bereitstellen.** Starte die gebaute Anwendung mit `npm run preview -- --host 127.0.0.1`. Prüfe die tatsächliche lokale URL und eine Sprachroute im Browser. Verwende für Tests mit persönlichen Daten ein separates Browserprofil und fiktiven Inhalt. Für Offline- und Wiederherstellungsprüfungen den lokalen Produktionsbuild verwenden.

Übergebe Marc die erreichbare Vorschau-URL, eine kurze Klickfolge für frische und bereits personalisierte Daten sowie mobile Screenshots von Home, kurzer Liste, Vorlagenansicht, Settings, gemeinsamer Verwaltung und Satzeditor. Nenne geänderte Dateien, Testergebnisse und tatsächlich ungeprüfte Fälle. Aktualisiere `CHANGELOG.md` und die relevante Architekturdokumentation. Die lokale Vorführung schließt den Auftrag ab. Eine Veröffentlichung braucht Marcs ausdrückliche Freigabe.
