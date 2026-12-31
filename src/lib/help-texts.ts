/**
 * Texts of the help area (Settings > Help). German is the reference for content.
 * Placeholders in curly braces are labels of the app: this way a button is never called differently in the help than on screen.
 */
import type { Language } from './bases';
import { appContent } from './app';
import { fillProvider } from './find-word';
import { WORD_FIND_ACTIVE } from './word-provider';
import { BOARD_TEXTS } from './board-texts';
import { TERMS } from './terms';
import { HOME_TEXTS } from './home-texts';
import { CARD_TEXTS } from './card-texts';
import { DRAW_TEXTS } from './draw-texts';
import { DATA_TEXTS } from './data-texts';
import { RECORDING_TEXTS } from './recording-texts';
import { DICTATION_TEXTS } from './dictation-texts';
import { SORT_TEXTS } from './sort-texts';
import { SETTINGS_TEXTS } from './settings-texts';
import { TILE_SHARE_TEXTS } from './tile-share-texts';
import { TOPIC_TEXTS } from './topic-texts';

export const TOPICS = ['hilfeKacheln', 'hilfeEigene', 'hilfeThemen', 'hilfeSchreiben', 'hilfeZeichnen', 'hilfeKarte', 'angehoerige'] as const;
export type Topic = (typeof TOPICS)[number];

export interface Section {
  /** Where possible the label of the app that the section is about. */
  titel?: string;
  steps?: string[];
  saetze?: string[];
}

export interface HelpTexts {
  nav: Record<'hilfe' | 'kacheln' | 'schreiben' | 'zeichnen' | 'wort' | 'karte' | 'ton' | 'install' | 'angehoerige', string>;
  beschreibung: string;
  wort: { intro: string; so: string; steps: string[]; ruecklinks: string[]; important: string; notices: string[] };
  ton: { notices: string[]; testen: string };
  install: { intro: string[]; iphone: string[]; android: string[]; fertig: string; symbol: string };
  topics: Record<Topic, Section[]>;
}

const RAW: Record<Language, HelpTexts> = {
  de: {
    nav: { hilfe: 'Hilfe', kacheln: 'Mit Kacheln sprechen', schreiben: 'Schreiben', zeichnen: 'Zeichnen', wort: 'Ein Wort finden', karte: 'Mein Aphasie-Ausweis', ton: 'Kein Ton?', install: 'App installieren', angehoerige: 'Für Angehörige' },
    beschreibung: 'Hilfe für Tap for Words: Kacheln, Themen, Text schreiben, Wörter finden, Aphasie-Ausweis und Ton.',
    wort: {
      intro: 'Sie beschreiben ein Wort. {anbieter} öffnet sich in einem anderen Fenster und schlägt Wörter vor.',
      so: 'So geht es',
      steps: ['Tippen Sie auf „{schreiben}“, dann auf „{wort}“.', 'Beschreiben Sie das Wort, das Sie suchen.', 'Tippen Sie auf „{wordButton}“.', '{anbieter} schlägt Ihnen passende Wörter vor.'],
      ruecklinks: ['Wenn ein Wort als Link angezeigt wird, können Sie darauf tippen.', 'Tap for Words öffnet sich dann mit diesem Wort.', 'Sie können es vorlesen lassen oder als Kachel speichern.'],
      important: 'Wichtig',
      notices: ['Sie brauchen dafür Internet.', 'Ihre Beschreibung wird an {anbieter} gesendet, wenn Sie auf „{wordButton}“ tippen.', 'Sie kann auch im Browserverlauf erscheinen.', 'Geben Sie keine Namen, Adressen oder Gesundheitsdaten ein.', 'Die Vorschläge können falsch sein.', '{anbieter} kann eine Anmeldung oder die Zustimmung zu Cookies verlangen.', 'Alle anderen Funktionen von Tap for Words können Sie auch ohne diesen KI-Dienst nutzen.'],
    },
    ton: { notices: ['Prüfen Sie die Lautstärke Ihres Geräts.', 'Prüfen Sie, ob Kopfhörer oder ein anderes Audiogerät verbunden sind.', 'Tippen Sie unten auf „{testen}“.', 'Hören Sie nichts? Tippen Sie auf „{moreVoices}“ und wählen Sie eine andere Stimme.'], testen: 'Stimme testen' },
    install: {
      intro: ['Sie können Tap for Words direkt über ein Symbol auf Ihrem Startbildschirm öffnen.', 'So finden Sie die App schneller wieder.'],
      iphone: ['Öffnen Sie Tap for Words in Safari.', 'Tippen Sie auf „Teilen“. Bei neueren iPhones zuerst auf die drei Punkte.', 'Wählen Sie „Zum Home-Bildschirm“.', 'Tippen Sie auf „Hinzufügen“.'],
      android: ['Öffnen Sie Tap for Words in Ihrem Browser.', 'Öffnen Sie das Browser-Menü.', 'Wählen Sie „App installieren“ oder „Zum Startbildschirm hinzufügen“.'],
      fertig: 'Tap for Words ist bereits installiert.',
      symbol: 'Auf vielen Android-Geräten geht es noch schneller: Halten Sie das Symbol von Tap for Words gedrückt. Dann können Sie zum Beispiel „{card}“ oder „{zeichnen}“ direkt öffnen.',
    },
    topics: {
      hilfeKacheln: [
        { saetze: ['Tippen Sie auf eine Kachel. Die App zeigt den Inhalt groß an und liest den Text vor.', 'Sie können den Text noch einmal vorlesen lassen. Sie können den Bildschirm auch jemandem zeigen.', 'Mit „Zurück“ und „Weiter“ unter den Kacheln wechseln Sie zwischen den Seiten.'] },
        { titel: '{boards}', steps: ['Tippen Sie oben auf „{boards}“.', 'Wählen Sie zum Beispiel „{hospital}“.', 'Tippen Sie auf ein Bild. Die App zeigt den Satz groß und liest ihn vor.', 'Zurück zur Startseite kommen Sie über „{boards}“ und dann „{back}“.'], saetze: ['Ihre eigenen Kacheln bleiben erhalten.', 'Mit „{toHome}“ steht die Kachel auch auf Ihrer Startseite.'] },
        { titel: '{printBoard}', steps: ['Tippen Sie in den Einstellungen auf „{printBoard}“.', 'Wählen Sie „{printMine}“ oder eine der fertigen Tafeln.', 'Drucken Sie die Tafel.'], saetze: ['Auf jedem PDF steht ein QR-Code. Er öffnet die passende Tafel auf dem Smartphone.'] },
      ],
      hilfeEigene: [
        { titel: 'Eigene Kacheln erstellen', steps: ['Tippen Sie unten auf das Zahnrad „{settings}“ und dann auf „{myHome}“.', 'Tippen Sie auf „{neu}“.', 'Schreiben Sie ein Wort oder einen Satz. Sie können auch ein Foto auswählen.', 'Tippen Sie auf „{speichern}“.'], saetze: ['Mit „{aufnehmen}“ können Sie oder ein vertrauter Mensch den Text selbst sprechen.'] },
        { titel: '{imageAdd}', saetze: ['Sie können eigene Fotos oder die Bilder der App verwenden.', 'Ein Foto kann auch ohne Text als Kachel gespeichert werden.', 'Am Computer können Sie ein kopiertes Bild auch einfügen: mit Strg + V, am Mac mit Cmd + V.'] },
        { titel: 'Kachel ändern oder löschen', steps: ['Tippen Sie auf der Startseite auf die Kachel.', 'Tippen Sie oben auf „{edit}“.', 'Ändern Sie den Text oder das Bild.', 'Tippen Sie auf „{speichern}“.'], saetze: ['Eigene Kacheln können Sie dort auch löschen. Die Kacheln der App können Sie ausblenden.', 'Ausgeblendete Kacheln holen Sie unter „{myHome}“ zurück.', 'Mit „{homeReset}“ zeigt die Startseite wieder die ersten sechs Kacheln. Eigene Kacheln bleiben.'] },
        { titel: 'Kacheln anordnen', saetze: ['{swapTiles} {dragTiles}', 'Unter „{perPage}“ wählen Sie, wie groß die Kacheln sind.', 'Die Reihenfolge ändert sich nie von selbst.'] },
        { titel: 'Änderungen speichern', saetze: ['„{fertig}“ speichert Reihenfolge und Größe. Neue Kacheln sind sofort gespeichert.', '„{undo}“ nimmt die letzte Änderung zurück.'] },
        { titel: '{myData}', saetze: ['Ihre eigenen Kacheln bleiben auf diesem Gerät. In den Einstellungen unter „{myData}“ können Sie sie sichern und wiederherstellen.'] },
      ],
      hilfeThemen: [
        { titel: 'Themen auswählen und anordnen', steps: ['Tippen Sie unten auf das Zahnrad „{settings}“ und dann auf „{myTopics}“.', 'Mit dem Schalter zeigen Sie ein Thema an oder blenden es aus.', '{swapTopics} {dragTopics}', 'Tippen Sie auf „{fertig}“, um Ihre Änderungen zu speichern.'], saetze: ['Die angezeigten Themen finden Sie auf der Startseite unter „{boards}“.', '„{undo}“ nimmt die letzte Änderung zurück.', 'Die Reihenfolge ändert sich nie von selbst. Ein ausgeblendetes Thema behält seinen Platz.'] },
        { titel: 'Eigenes Thema erstellen', steps: ['Tippen Sie auf „{newTopic}“.', 'Geben Sie einen Namen ein und wählen Sie ein Bild.', 'Tippen Sie auf „{addTiles}“. Wählen Sie Kacheln aus und bestätigen Sie unten.', 'Tippen Sie auf „{apply}“ und dann auf „{fertig}“.'] },
        { titel: 'Kacheln in einem Thema anordnen', steps: ['Tippen Sie in der Liste auf ein Thema.', '{swapTiles} {dragTiles}', 'Mit dem Schalter blenden Sie eine Kachel aus. Zum Entfernen tippen Sie auf die Kachel und dann auf „{removeTile}“.', 'Tippen Sie auf „{apply}“ und dann auf „{fertig}“.'] },
        { titel: '{sets}', saetze: ['Eine Vorlage ist eine vorbereitete Auswahl für „{myTopics}“.'] },
        { steps: ['Tippen Sie auf „{chooseSet}“ und dann auf eine Vorlage. Sie kommen zurück zu Ihrer Liste.', 'Passen Sie die Auswahl an. Mit „{undo}“ nehmen Sie die Vorlage zurück.', 'Erst „{fertig}“ speichert die neue Auswahl.'], saetze: ['Ihre Reihenfolge, eigene Themen und eigene Kacheln bleiben erhalten.'] },
      ],
      hilfeSchreiben: [
        { steps: ['Tippen Sie unten auf „{schreiben}“.', 'Schreiben Sie, was Sie sagen möchten.', 'Tippen Sie auf „{showSpeak}“. Die App zeigt den Text groß und liest ihn vor.'], saetze: ['„{largeKeys}“ zeigt große Buchstaben statt der normalen Tastatur.', 'Steht am Textfeld „{dictate}“? Dann können Sie auch sprechen, statt zu tippen. Ihr Gerät schreibt mit.', 'Fehlt Ihnen ein Wort? Tippen Sie auf „{wort}“.'] },
        { titel: 'Text ändern', saetze: ['„{leeren}“ macht das Feld leer. Haben Sie aus Versehen geleert, tippen Sie auf „{undo}“.'] },
        { titel: 'Text aus einem Foto', saetze: ['Steht der Text auf einem Schild oder Zettel? Viele Smartphones können Text aus einem Foto kopieren. Fügen Sie ihn dann in das Textfeld ein.'] },
      ],
      hilfeZeichnen: [
        { steps: ['Tippen Sie unten auf „{zeichnen}“.', 'Zeichnen oder schreiben Sie mit dem Finger auf die Fläche.', 'Zeigen Sie die Zeichnung Ihrem Gegenüber.'], saetze: ['Die Zeichnung bleibt, auch wenn Sie die Seite verlassen. Die Zeichnung wird nur auf diesem Gerät gespeichert.'] },
        { titel: '{photo}', saetze: ['Mit „{photo}“ können Sie auch auf einem eigenen Foto zeichnen. So können Sie zeigen, welchen Gegenstand oder welche Stelle Sie meinen.', 'Am Computer können Sie ein kopiertes Bild auch einfügen: mit Strg + V, am Mac mit Cmd + V.'] },
        { titel: 'Zeichnung ändern', saetze: ['„{undo}“ entfernt den letzten Strich.', '„{restart}“ gibt Ihnen eine leere Fläche. War das ein Versehen, tippen Sie auf „{undo}“.'] },
      ],
      hilfeKarte: [
        { saetze: ['Der Aphasie-Ausweis erklärt anderen Menschen, dass Sie Aphasie haben.'] },
        { steps: ['Tippen Sie auf der Startseite oben auf „{card}“.', 'Zeigen Sie den Bildschirm.'] },
        { titel: 'Ausweis ändern, drucken oder speichern', steps: ['Tippen Sie unten auf das Zahnrad „{settings}“ und dann auf „{mineCard}“.', 'Zum Ändern tippen Sie auf „{editCard}“. Zum Speichern, Teilen oder Drucken tippen Sie auf „{saveShare}“.'], saetze: ['Name, Kontaktperson und Telefonnummer sind freiwillig. Im Bild und auf dem Ausdruck stehen sie nur, wenn Sie es auswählen.', 'Tragen Sie nur Informationen ein, die Sie anderen Menschen zeigen möchten.'] },
        { titel: 'Aussagen auswählen und anordnen', saetze: ['Unter „{editCard}“ schalten Sie Aussagen ein oder aus.', '{swapStatements} {dragStatements}', 'Jede Aussage bleibt in ihrer Gruppe. Auswahl und Reihenfolge sind sofort gespeichert.'] },
      ],
      angehoerige: [
        { titel: 'Gemeinsam einrichten', saetze: ['Wählen Sie gemeinsam Themen, Wörter und Sätze aus, die im Alltag wichtig sind.', 'Verwenden Sie persönliche Fotos, zum Beispiel von Menschen, Orten oder Gegenständen.', 'Sie können auch gemeinsam Sprachaufnahmen für persönliche Kacheln erstellen.', 'Legen Sie häufig benötigte Kacheln an gut erreichbare Stellen.', 'Probieren Sie gemeinsam aus, welche Kachelgröße und welche Stimme angenehm sind.'] },
        { titel: 'Im Gespräch', saetze: ['Geben Sie der Person Zeit.', 'Stellen Sie eine Frage nach der anderen.', 'Sprechen Sie in kurzen, natürlichen Sätzen.', 'Schreiben Sie wichtige Wörter auf, zum Beispiel zwei oder drei zur Auswahl.', 'Lassen Sie die Person selbst entscheiden, was sie zeigen oder sagen möchte.', 'Auch Schreiben, Zeichnen, ein Foto oder eine Geste können helfen, sich zu verständigen.'] },
        { titel: 'Gemeinsam auswählen', saetze: ['Fragen Sie, worüber die Person sprechen möchte. Geben Sie ihr Zeit.', 'Wenn das Zeigen schwerfällt, vereinbaren Sie zuerst ein Zeichen für Ja und Nein. Zeigen Sie dann nacheinander auf die Bilder.', 'Fragen Sie nach, ob Sie die Aussage richtig verstanden haben. Lassen Sie auch eine andere Antwort zu.', 'Wenn nichts passt, schreiben oder zeichnen Sie gemeinsam, was gemeint ist.', 'Öffnen Sie vor einem Termin gemeinsam das Thema „{doctor}“. Probieren Sie aus, ob die passenden Aussagen zu finden sind.'] },
        { titel: '{giveTiles}', saetze: ['Sie können Kacheln auch auf Ihrem eigenen Handy vorbereiten. Unter „{myData}“ finden Sie „{giveTiles}“. Auf dem anderen Gerät wählt die Person aus, was sie davon haben möchte.'] },
        { titel: 'Bedienung erleichtern', saetze: ['Smartphones haben eigene Bedienungshilfen, zum Beispiel größere Schrift, Vorlesen oder die Steuerung mit einem Schalter. Sie finden sie in den Einstellungen des Geräts unter „Bedienungshilfen“.', 'Tap for Words lässt sich auch mit einer Tastatur oder einem externen Schalter bedienen.'] },
        { titel: 'Wichtig', saetze: ['Jeder Mensch mit Aphasie hat unterschiedliche Fähigkeiten und Bedürfnisse.', 'Passen Sie die App gemeinsam an diese Bedürfnisse an.', 'Tap for Words unterstützt die Kommunikation im Alltag. Die App ersetzt keine Sprachtherapie.'] },
      ],
    },
  },
  en: {
    nav: { hilfe: 'Help', kacheln: 'Communicate with tiles', schreiben: 'Write', zeichnen: 'Draw', wort: 'Find a word', karte: 'My aphasia card', ton: 'No sound?', install: 'Install the app', angehoerige: 'For family and friends' },
    beschreibung: 'Help for Tap for Words: tiles, topics, writing text, finding words, aphasia card and sound.',
    wort: {
      intro: 'You describe a word. {anbieter} opens in another window and suggests words.',
      so: 'How it works',
      steps: ['Tap “{schreiben}”, then “{wort}”.', 'Describe the word you are looking for.', 'Tap “{wordButton}”.', '{anbieter} suggests matching words.'],
      ruecklinks: ['If a word is shown as a link, you can tap it.', 'Tap for Words then opens with that word.', 'You can have it read aloud or save it as a tile.'],
      important: 'Important',
      notices: ['You need the internet for this.', 'Your description is sent to {anbieter} when you tap “{wordButton}”.', 'It may also appear in your browser history.', 'Do not enter names, addresses or health information.', 'The suggestions can be wrong.', '{anbieter} may ask you to sign in or accept cookies.', 'You can use all other features of Tap for Words without this AI service.'],
    },
    ton: { notices: ['Check the volume of your device.', 'Check whether headphones or another audio device are connected.', 'Tap “{testen}” below.', 'Still no sound? Tap “{moreVoices}” and choose another voice.'], testen: 'Test voice' },
    install: {
      intro: ['You can open Tap for Words with an icon on your Home Screen.', 'This way you find the app faster.'],
      iphone: ['Open Tap for Words in Safari.', 'Tap “Share”. On newer iPhones tap the three dots first.', 'Choose “Add to Home Screen”.', 'Tap “Add”.'],
      android: ['Open Tap for Words in your browser.', 'Open the browser menu.', 'Choose “Install app” or “Add to Home screen”.'],
      fertig: 'Tap for Words is already installed.',
      symbol: 'On many Android devices there is an even quicker way: press and hold the Tap for Words icon. You can then open “{card}” or “{zeichnen}” directly, for example.',
    },
    topics: {
      hilfeKacheln: [
        { saetze: ['Tap a tile. The app shows it large and reads the text aloud.', 'You can have the text read again. You can also show the screen to someone.', 'Use “Previous” and “Next” below the tiles to move between your pages.'] },
        { titel: '{boards}', steps: ['Tap “{boards}” at the top.', 'Choose “{hospital}”, for example.', 'Tap a picture. The app shows the sentence large and reads it aloud.', 'To return to Home, tap “{boards}” and then “{back}”.'], saetze: ['Your own tiles stay as they are.', '“{toHome}” also puts the tile on Home.'] },
        { titel: '{printBoard}', steps: ['In the settings, tap “{printBoard}”.', 'Choose “{printMine}” or one of the ready-to-use boards.', 'Print the board.'], saetze: ['Every PDF has a QR code. It opens the matching board on a smartphone.'] },
      ],
      hilfeEigene: [
        { titel: 'Create your own tiles', steps: ['Tap the gear “{settings}” at the bottom, then tap “{myHome}”.', 'Tap “{neu}”.', 'Write a word or a sentence. You can also choose a photo.', 'Tap “{speichern}”.'], saetze: ['With “{aufnehmen}”, you or someone close to you can speak the text yourselves.'] },
        { titel: '{imageAdd}', saetze: ['You can use your own photos or the pictures in the app.', 'A photo can also be saved as a tile without any text.', 'On a computer, you can also paste a copied picture: with Ctrl + V, or Cmd + V on a Mac.'] },
        { titel: 'Edit or delete a tile', steps: ['Tap the tile on Home.', 'Tap “{edit}” at the top.', 'Change the text or the picture.', 'Tap “{speichern}”.'], saetze: ['You can also delete your own tiles there. You can hide the tiles of the app.', 'Bring hidden tiles back under “{myHome}”.', '“{homeReset}” shows the first six tiles on Home again. Your own tiles stay.'] },
        { titel: 'Arrange tiles', saetze: ['{swapTiles} {dragTiles}', 'Under “{perPage}” you choose how large the tiles are.', 'The order never changes by itself.'] },
        { titel: 'Save your changes', saetze: ['“{fertig}” saves the order and the size. New tiles are saved straight away.', '“{undo}” takes back the last change.'] },
        { titel: '{myData}', saetze: ['Your own tiles stay on this device. You can back them up and restore them in the settings under “{myData}”.'] },
      ],
      hilfeThemen: [
        { titel: 'Choose and arrange topics', steps: ['Tap the gear “{settings}” at the bottom, then tap “{myTopics}”.', 'Use the switch to show or hide a topic.', '{swapTopics} {dragTopics}', 'Tap “{fertig}” to save your changes.'], saetze: ['You will find the topics you show on Home, under “{boards}”.', '“{undo}” takes back the last change.', 'The order never changes by itself. A hidden topic keeps its place.'] },
        { titel: 'Create your own topic', steps: ['Tap “{newTopic}”.', 'Enter a name and choose a picture.', 'Tap “{addTiles}”. Choose tiles and confirm at the bottom.', 'Tap “{apply}”, then “{fertig}”.'] },
        { titel: 'Arrange tiles in a topic', steps: ['Tap a topic in the list.', '{swapTiles} {dragTiles}', 'Use the switch to hide a tile. To remove it, tap the tile, then “{removeTile}”.', 'Tap “{apply}”, then “{fertig}”.'] },
        { titel: '{sets}', saetze: ['A template is a prepared selection for “{myTopics}”.'] },
        { steps: ['Tap “{chooseSet}”, then tap a template. You return to your list.', 'Adapt the selection. “{undo}” takes the template back.', 'Only “{fertig}” saves the new selection.'], saetze: ['Your order, your own topics and your own tiles stay as they are.'] },
      ],
      hilfeSchreiben: [
        { steps: ['Tap “{schreiben}” at the bottom.', 'Write what you want to say.', 'Tap “{showSpeak}”. The app shows the text large and reads it aloud.'], saetze: ['“{largeKeys}” shows large letters instead of the standard keyboard.', 'Is there a “{dictate}” button at the text field? Then you can speak instead of typing. Your device writes it down.', 'Can’t think of a word? Tap “{wort}”.'] },
        { titel: 'Changing the text', saetze: ['“{leeren}” empties the field. If you cleared it by mistake, tap “{undo}”.'] },
        { titel: 'Text from a photo', saetze: ['Is the text on a sign or a note? Many smartphones can copy text from a photo. Then paste it into the text field.'] },
      ],
      hilfeZeichnen: [
        { steps: ['Tap “{zeichnen}” at the bottom.', 'Draw or write with your finger on the area.', 'Show the drawing to the other person.'], saetze: ['The drawing stays, even when you leave the page. The drawing is saved only on this device.'] },
        { titel: '{photo}', saetze: ['With “{photo}”, you can also draw on a photo of your own. This way you can show which object or which spot you mean.', 'On a computer, you can also paste a copied picture: with Ctrl + V, or Cmd + V on a Mac.'] },
        { titel: 'Changing the drawing', saetze: ['“{undo}” removes the last line.', '“{restart}” gives you an empty area. If you did this by mistake, tap “{undo}”.'] },
      ],
      hilfeKarte: [
        { saetze: ['The aphasia card tells other people that you have aphasia.'] },
        { steps: ['On Home, tap “{card}” at the top.', 'Show the screen.'] },
        { titel: 'Edit, print or save the card', steps: ['Tap the gear “{settings}” at the bottom, then tap “{mineCard}”.', 'To change it, tap “{editCard}”. To save, share or print it, tap “{saveShare}”.'], saetze: ['Name, contact person and phone number are optional. They are in the picture and on the printout only if you choose it.', 'Only enter information that you want other people to see.'] },
        { titel: 'Choose and arrange statements', saetze: ['Under “{editCard}”, you switch statements on or off.', '{swapStatements} {dragStatements}', 'Each statement stays in its group. Your choice and the order are saved straight away.'] },
      ],
      angehoerige: [
        { titel: 'Set it up together', saetze: ['Together, choose topics, words and sentences that matter in daily life.', 'Use personal photos, for example of people, places or objects.', 'You can also make voice recordings for personal tiles together.', 'Put the tiles that are used often where they are easy to reach.', 'Try out together which tile size and which voice feel right.'] },
        { titel: 'In conversation', saetze: ['Give the person time.', 'Ask one question at a time.', 'Speak in short, natural sentences.', 'Write down key words, for example two or three to choose from.', 'Let the person decide what to show or say.', 'Writing, drawing, a photo or a gesture can also help you understand each other.'] },
        { titel: 'Choosing together', saetze: ['Ask what the person would like to talk about. Give them time.', 'If pointing is difficult, first agree on a sign for yes and no. Then point to the pictures one after another.', 'Check whether you have understood correctly. Allow for a different answer too.', 'If nothing fits, write or draw together what is meant.', 'Before an appointment, open the topic “{doctor}” together. Try out whether you can find the right sentences.'] },
        { titel: '{giveTiles}', saetze: ['You can also prepare tiles on your own phone. Under “{myData}” you will find “{giveTiles}”. On the other device, the person chooses which ones they want.'] },
        { titel: 'Making it easier to use', saetze: ['Smartphones have their own accessibility features, such as larger text, reading aloud or control with a switch. You can find them in the settings of the device under “Accessibility”.', 'Tap for Words can also be used with a keyboard or an external switch.'] },
        { titel: 'Important', saetze: ['Every person with aphasia has different abilities and needs.', 'Adapt the app to these needs together.', 'Tap for Words supports everyday communication. The app does not replace speech therapy.'] },
      ],
    },
  },
  fr: {
    nav: { hilfe: 'Aide', kacheln: 'Communiquer avec les cases', schreiben: 'Écrire', zeichnen: 'Dessiner', wort: 'Trouver un mot', karte: 'Ma carte d’aphasie', ton: 'Pas de son ?', install: 'Installer l’app', angehoerige: 'Pour les proches' },
    beschreibung: 'Aide pour Tap for Words : les cases, les thèmes, écrire un texte, trouver un mot, la carte d’aphasie et le son.',
    wort: {
      intro: 'Vous décrivez un mot. {anbieter} s’ouvre dans une autre fenêtre et propose des mots.',
      so: 'Comment faire',
      steps: ['Touchez « {schreiben} », puis « {wort} ».', 'Décrivez le mot que vous cherchez.', 'Touchez « {wordButton} ».', '{anbieter} vous propose des mots.'],
      ruecklinks: ['Si un mot apparaît comme lien, vous pouvez le toucher.', 'Tap for Words s’ouvre alors avec ce mot.', 'Vous pouvez le faire lire ou l’enregistrer comme case.'],
      important: 'Important',
      notices: ['Il vous faut Internet.', 'Votre description est envoyée à {anbieter} quand vous touchez « {wordButton} ».', 'Elle peut aussi apparaître dans l’historique du navigateur.', 'N’écrivez pas de noms, d’adresses ni d’informations de santé.', 'Les propositions peuvent être fausses.', '{anbieter} peut demander une connexion ou l’accord pour les cookies.', 'Toutes les autres fonctions de Tap for Words marchent sans ce service d’IA.'],
    },
    ton: { notices: ['Vérifiez le volume de votre appareil.', 'Vérifiez si un casque ou un autre appareil audio est connecté.', 'Touchez « {testen} » ci-dessous.', 'Toujours pas de son ? Touchez « {moreVoices} » et choisissez une autre voix.'], testen: 'Tester la voix' },
    install: {
      intro: ['Vous pouvez ouvrir Tap for Words avec une icône sur votre écran d’accueil.', 'Vous retrouvez ainsi l’application plus vite.'],
      iphone: ['Ouvrez Tap for Words dans Safari.', 'Touchez « Partager ». Sur les iPhone récents, touchez d’abord les trois points.', 'Choisissez « Sur l’écran d’accueil ».', 'Touchez « Ajouter ».'],
      android: ['Ouvrez Tap for Words dans votre navigateur.', 'Ouvrez le menu du navigateur.', 'Choisissez « Installer l’application » ou « Ajouter à l’écran d’accueil ».'],
      fertig: 'Tap for Words est déjà installé.',
      symbol: 'Sur beaucoup d’appareils Android, c’est encore plus rapide : gardez le doigt sur l’icône de Tap for Words. Vous pouvez alors ouvrir directement « {card} » ou « {zeichnen} », par exemple.',
    },
    topics: {
      hilfeKacheln: [
        { saetze: ['Touchez une case. L’application l’affiche en grand et lit le texte.', 'Vous pouvez faire relire le texte. Vous pouvez aussi montrer l’écran à quelqu’un.', 'Avec « Précédent » et « Suivant » sous les cases, vous changez de page.'] },
        { titel: '{boards}', steps: ['Touchez « {boards} » en haut.', 'Choisissez par exemple « {hospital} ».', 'Touchez une image. L’application affiche la phrase en grand et la lit.', 'Pour revenir à l’accueil, touchez « {boards} », puis « {back} ».'], saetze: ['Vos propres cases sont conservées.', '« {toHome} » place aussi la case sur l’accueil.'] },
        { titel: '{printBoard}', steps: ['Dans les réglages, touchez « {printBoard} ».', 'Choisissez « {printMine} » ou l’un des tableaux prêts à l’emploi.', 'Imprimez le tableau.'], saetze: ['Chaque PDF contient un code QR. Il ouvre le tableau correspondant sur un smartphone.'] },
      ],
      hilfeEigene: [
        { titel: 'Créer ses propres cases', steps: ['Touchez la roue dentée « {settings} » en bas, puis « {myHome} ».', 'Touchez « {neu} ».', 'Écrivez un mot ou une phrase. Vous pouvez aussi choisir une photo.', 'Touchez « {speichern} ».'], saetze: ['Avec « {aufnehmen} », vous ou un proche pouvez enregistrer le texte de votre propre voix.'] },
        { titel: '{imageAdd}', saetze: ['Vous pouvez utiliser vos photos ou les images de l’application.', 'Une photo sans texte peut aussi être une case.', 'Sur un ordinateur, vous pouvez aussi coller une image copiée : avec Ctrl + V, ou Cmd + V sur un Mac.'] },
        { titel: 'Modifier ou supprimer une case', steps: ['Touchez la case sur l’accueil.', 'Touchez « {edit} » en haut.', 'Changez le texte ou l’image.', 'Touchez « {speichern} ».'], saetze: ['Vous pouvez aussi y supprimer vos propres cases. Les cases de l’application peuvent être masquées.', 'Vous retrouvez les cases masquées sous « {myHome} ».', '« {homeReset} » affiche de nouveau les six premières cases sur l’accueil. Vos propres cases restent.'] },
        { titel: 'Disposer les cases', saetze: ['{swapTiles} {dragTiles}', 'Sous « {perPage} », vous choisissez la taille des cases.', 'L’ordre ne change jamais tout seul.'] },
        { titel: 'Enregistrer les changements', saetze: ['« {fertig} » enregistre l’ordre et la taille. Les nouvelles cases sont enregistrées aussitôt.', '« {undo} » annule le dernier changement.'] },
        { titel: '{myData}', saetze: ['Vos propres cases restent sur cet appareil. Vous pouvez les sauvegarder et les restaurer dans les réglages, sous « {myData} ».'] },
      ],
      hilfeThemen: [
        { titel: 'Choisir et disposer les thèmes', steps: ['Touchez la roue dentée « {settings} » en bas, puis « {myTopics} ».', 'Avec l’interrupteur, vous affichez ou masquez un thème.', '{swapTopics} {dragTopics}', 'Touchez « {fertig} » pour enregistrer vos changements.'], saetze: ['Vous trouvez les thèmes affichés sur l’accueil, sous « {boards} ».', '« {undo} » annule le dernier changement.', 'L’ordre ne change jamais tout seul. Un thème masqué garde sa place.'] },
        { titel: 'Créer son propre thème', steps: ['Touchez « {newTopic} ».', 'Écrivez un nom et choisissez une image.', 'Touchez « {addTiles} ». Choisissez des cases et confirmez en bas.', 'Touchez « {apply} », puis « {fertig} ».'] },
        { titel: 'Disposer les cases d’un thème', steps: ['Touchez un thème dans la liste.', '{swapTiles} {dragTiles}', 'Avec l’interrupteur, vous masquez une case. Pour la retirer, touchez la case, puis « {removeTile} ».', 'Touchez « {apply} », puis « {fertig} ».'] },
        { titel: '{sets}', saetze: ['Un modèle est une sélection préparée pour « {myTopics} ».'] },
        { steps: ['Touchez « {chooseSet} », puis un modèle. Vous revenez à votre liste.', 'Adaptez la sélection. « {undo} » retire le modèle.', 'Seul « {fertig} » enregistre la nouvelle sélection.'], saetze: ['Votre ordre, vos propres thèmes et vos propres cases sont conservés.'] },
      ],
      hilfeSchreiben: [
        { steps: ['Touchez « {schreiben} » en bas.', 'Écrivez ce que vous voulez dire.', 'Touchez « {showSpeak} ». L’application affiche le texte en grand et le lit.'], saetze: ['« {largeKeys} » affiche de grandes lettres à la place du clavier normal.', 'Voyez-vous « {dictate} » près du champ de texte ? Vous pouvez alors parler au lieu d’écrire. Votre appareil écrit pour vous.', 'Un mot vous manque ? Touchez « {wort} ».'] },
        { titel: 'Modifier le texte', saetze: ['« {leeren} » vide le champ. Si vous l’avez vidé par erreur, touchez « {undo} ».'] },
        { titel: 'Texte d’une photo', saetze: ['Le texte est sur un panneau ou un papier ? Beaucoup de smartphones peuvent copier le texte d’une photo. Collez-le ensuite dans le champ de texte.'] },
      ],
      hilfeZeichnen: [
        { steps: ['Touchez « {zeichnen} » en bas.', 'Dessinez ou écrivez avec le doigt sur la zone.', 'Montrez le dessin à votre interlocuteur.'], saetze: ['Le dessin reste, même si vous quittez la page. Le dessin est enregistré seulement sur cet appareil.'] },
        { titel: '{photo}', saetze: ['Avec « {photo} », vous pouvez aussi dessiner sur une de vos photos. Vous pouvez ainsi montrer de quel objet ou de quel endroit vous parlez.', 'Sur un ordinateur, vous pouvez aussi coller une image copiée : avec Ctrl + V, ou Cmd + V sur un Mac.'] },
        { titel: 'Modifier le dessin', saetze: ['« {undo} » enlève le dernier trait.', '« {restart} » vous donne une zone vide. Si c’était une erreur, touchez « {undo} ».'] },
      ],
      hilfeKarte: [
        { saetze: ['La carte d’aphasie explique aux autres que vous êtes aphasique.'] },
        { steps: ['Sur l’accueil, touchez « {card} » en haut.', 'Montrez l’écran.'] },
        { titel: 'Modifier, imprimer ou enregistrer la carte', steps: ['Touchez la roue dentée « {settings} » en bas, puis « {mineCard} ».', 'Pour la modifier, touchez « {editCard} ». Pour l’enregistrer, la partager ou l’imprimer, touchez « {saveShare} ».'], saetze: ['Le nom, la personne à contacter et le numéro de téléphone sont facultatifs. Ils figurent sur l’image et la feuille imprimée seulement si vous le choisissez.', 'Indiquez seulement les informations que vous voulez montrer.'] },
        { titel: 'Choisir et disposer les phrases', saetze: ['Sous « {editCard} », vous activez ou désactivez des phrases.', '{swapStatements} {dragStatements}', 'Chaque phrase reste dans son groupe. Votre choix et l’ordre sont enregistrés aussitôt.'] },
      ],
      angehoerige: [
        { titel: 'Préparer ensemble', saetze: ['Choisissez ensemble les thèmes, les mots et les phrases utiles au quotidien.', 'Utilisez des photos personnelles, par exemple de personnes, de lieux ou d’objets.', 'Vous pouvez aussi enregistrer ensemble des voix pour les cases personnelles.', 'Placez les cases utiles là où elles sont faciles à toucher.', 'Essayez ensemble quelle taille de case et quelle voix conviennent.'] },
        { titel: 'Dans la conversation', saetze: ['Laissez du temps à la personne.', 'Posez une seule question à la fois.', 'Parlez avec des phrases courtes et naturelles.', 'Écrivez les mots importants, par exemple deux ou trois mots au choix.', 'Laissez la personne décider ce qu’elle veut montrer ou dire.', 'Écrire, dessiner, une photo ou un geste peuvent aussi aider à se comprendre.'] },
        { titel: 'Choisir ensemble', saetze: ['Demandez de quoi la personne veut parler. Laissez-lui du temps.', 'Si montrer est difficile, convenez d’abord d’un signe pour oui et pour non. Montrez ensuite les images l’une après l’autre.', 'Vérifiez si vous avez bien compris. Acceptez aussi une autre réponse.', 'Si rien ne convient, écrivez ou dessinez ensemble ce que la personne veut dire.', 'Avant un rendez-vous, ouvrez ensemble le thème « {doctor} ». Essayez de trouver les phrases utiles.'] },
        { titel: '{giveTiles}', saetze: ['Vous pouvez aussi préparer des cases sur votre propre téléphone. Sous « {myData} », vous trouvez « {giveTiles} ». Sur l’autre appareil, la personne choisit celles qu’elle veut.'] },
        { titel: 'Faciliter l’utilisation', saetze: ['Les smartphones ont leurs propres aides, par exemple un texte plus grand, la lecture à voix haute ou la commande avec un contacteur. Vous les trouvez dans les réglages de l’appareil, sous « Accessibilité ».', 'Tap for Words s’utilise aussi avec un clavier ou un contacteur externe.'] },
        { titel: 'Important', saetze: ['Chaque personne aphasique a des capacités et des besoins différents.', 'Adaptez ensemble l’application à ces besoins.', 'Tap for Words aide à communiquer au quotidien. L’application ne remplace pas l’orthophonie.'] },
      ],
    },
  },
  it: {
    nav: { hilfe: 'Aiuto', kacheln: 'Comunicare con le caselle', schreiben: 'Scrivere', zeichnen: 'Disegnare', wort: 'Trovare una parola', karte: 'La mia scheda afasia', ton: 'Nessun audio?', install: 'Installare l’app', angehoerige: 'Per i familiari' },
    beschreibung: 'Aiuto per Tap for Words: caselle, temi, scrivere un testo, trovare parole, scheda afasia e audio.',
    wort: {
      intro: 'Lei descrive una parola. {anbieter} si apre in un’altra finestra e propone delle parole.',
      so: 'Come si fa',
      steps: ['Tocchi «{schreiben}», poi «{wort}».', 'Descriva la parola che cerca.', 'Tocchi «{wordButton}».', '{anbieter} Le propone delle parole.'],
      ruecklinks: ['Se una parola appare come link, può toccarla.', 'Tap for Words si apre con quella parola.', 'Può farla leggere o salvarla come casella.'],
      important: 'Importante',
      notices: ['Serve Internet.', 'La Sua descrizione viene inviata a {anbieter} quando tocca «{wordButton}».', 'Può comparire anche nella cronologia del browser.', 'Non scriva nomi, indirizzi o dati sulla salute.', 'Le proposte possono essere sbagliate.', '{anbieter} può chiedere di accedere o di accettare i cookie.', 'Tutte le altre funzioni di Tap for Words si usano anche senza questo servizio di IA.'],
    },
    ton: { notices: ['Controlli il volume del dispositivo.', 'Controlli se sono collegate cuffie o un altro dispositivo audio.', 'Tocchi «{testen}» qui sotto.', 'Ancora nessun suono? Tocchi «{moreVoices}» e scelga un’altra voce.'], testen: 'Provare la voce' },
    install: {
      intro: ['Può aprire Tap for Words con un’icona sulla schermata Home.', 'Così ritrova l’app più in fretta.'],
      iphone: ['Apra Tap for Words in Safari.', 'Tocchi «Condividi». Sugli iPhone più recenti prima i tre puntini.', 'Scelga «Aggiungi alla schermata Home».', 'Tocchi «Aggiungi».'],
      android: ['Apra Tap for Words nel browser.', 'Apra il menu del browser.', 'Scelga «Installa app» o «Aggiungi a schermata Home».'],
      fertig: 'Tap for Words è già installata.',
      symbol: 'Su molti dispositivi Android è ancora più veloce: tenga premuta l’icona di Tap for Words. Così può aprire direttamente, per esempio, «{card}» o «{zeichnen}».',
    },
    topics: {
      hilfeKacheln: [
        { saetze: ['Tocchi una casella. L’app la mostra in grande e legge il testo.', 'Può far leggere di nuovo il testo. Può anche mostrare lo schermo a qualcuno.', 'Con «Indietro» e «Avanti» sotto le caselle cambia pagina.'] },
        { titel: '{boards}', steps: ['Tocchi «{boards}» in alto.', 'Scelga per esempio «{hospital}».', 'Tocchi un’immagine. L’app mostra la frase in grande e la legge.', 'Per tornare alla pagina iniziale tocchi «{boards}» e poi «{back}».'], saetze: ['Le Sue caselle restano come sono.', 'Con «{toHome}» la casella appare anche nella Sua pagina iniziale.'] },
        { titel: '{printBoard}', steps: ['Nelle impostazioni tocchi «{printBoard}».', 'Scelga «{printMine}» o una delle tavole pronte all’uso.', 'Stampi la tavola.'], saetze: ['Ogni PDF ha un codice QR. Apre la tavola corrispondente sullo smartphone.'] },
      ],
      hilfeEigene: [
        { titel: 'Creare caselle proprie', steps: ['Tocchi in basso l’ingranaggio «{settings}» e poi «{myHome}».', 'Tocchi «{neu}».', 'Scriva una parola o una frase. Può anche scegliere una foto.', 'Tocchi «{speichern}».'], saetze: ['Con «{aufnehmen}» Lei o una persona cara potete dire il testo con la vostra voce.'] },
        { titel: '{imageAdd}', saetze: ['Può usare le Sue foto o le immagini dell’app.', 'Anche una foto senza testo può diventare una casella.', 'Al computer può anche incollare un’immagine copiata: con Ctrl + V, sul Mac con Cmd + V.'] },
        { titel: 'Modificare o eliminare una casella', steps: ['Tocchi la casella nella pagina iniziale.', 'Tocchi «{edit}» in alto.', 'Cambi il testo o l’immagine.', 'Tocchi «{speichern}».'], saetze: ['Lì può anche eliminare le Sue caselle. Le caselle dell’app si possono nascondere.', 'Ritrova le caselle nascoste in «{myHome}».', '«{homeReset}» mostra di nuovo le prime sei caselle nella pagina iniziale. Le Sue caselle restano.'] },
        { titel: 'Disporre le caselle', saetze: ['{swapTiles} {dragTiles}', 'In «{perPage}» sceglie quanto sono grandi le caselle.', 'L’ordine non cambia mai da solo.'] },
        { titel: 'Salvare le modifiche', saetze: ['«{fertig}» salva l’ordine e la dimensione. Le nuove caselle sono salvate subito.', '«{undo}» annulla l’ultima modifica.'] },
        { titel: '{myData}', saetze: ['Le Sue caselle restano su questo dispositivo. Può farne una copia e ripristinarla nelle impostazioni, in «{myData}».'] },
      ],
      hilfeThemen: [
        { titel: 'Scegliere e ordinare i temi', steps: ['Tocchi in basso l’ingranaggio «{settings}» e poi «{myTopics}».', 'Con l’interruttore mostra o nasconde un tema.', '{swapTopics} {dragTopics}', 'Tocchi «{fertig}» per salvare le modifiche.'], saetze: ['Trova i temi mostrati nella pagina iniziale, in «{boards}».', '«{undo}» annulla l’ultima modifica.', 'L’ordine non cambia mai da solo. Un tema nascosto mantiene il suo posto.'] },
        { titel: 'Creare un tema proprio', steps: ['Tocchi «{newTopic}».', 'Scriva un nome e scelga un’immagine.', 'Tocchi «{addTiles}». Scelga le caselle e confermi in basso.', 'Tocchi «{apply}» e poi «{fertig}».'] },
        { titel: 'Ordinare le caselle in un tema', steps: ['Tocchi un tema nell’elenco.', '{swapTiles} {dragTiles}', 'Con l’interruttore nasconde una casella. Per toglierla, tocchi la casella e poi «{removeTile}».', 'Tocchi «{apply}» e poi «{fertig}».'] },
        { titel: '{sets}', saetze: ['Un modello è una scelta già pronta per «{myTopics}».'] },
        { steps: ['Tocchi «{chooseSet}» e poi un modello. Torna al Suo elenco.', 'Adatti la scelta. Con «{undo}» toglie di nuovo il modello.', 'Solo «{fertig}» salva la nuova scelta.'], saetze: ['Il Suo ordine, i Suoi temi e le Sue caselle restano.'] },
      ],
      hilfeSchreiben: [
        { steps: ['Tocchi «{schreiben}» in basso.', 'Scriva quello che vuole dire.', 'Tocchi «{showSpeak}». L’app mostra il testo in grande e lo legge.'], saetze: ['«{largeKeys}» mostra lettere grandi al posto della tastiera normale.', 'Vede «{dictate}» accanto al campo di testo? Allora può parlare invece di scrivere. Il dispositivo scrive per Lei.', 'Le manca una parola? Tocchi «{wort}».'] },
        { titel: 'Modificare il testo', saetze: ['«{leeren}» svuota il campo. Se l’ha svuotato per errore, tocchi «{undo}».'] },
        { titel: 'Testo da una foto', saetze: ['Il testo è su un cartello o su un foglio? Molti smartphone possono copiare il testo da una foto. Poi lo incolli nel campo di testo.'] },
      ],
      hilfeZeichnen: [
        { steps: ['Tocchi «{zeichnen}» in basso.', 'Disegni o scriva con il dito sull’area.', 'Mostri il disegno all’altra persona.'], saetze: ['Il disegno resta, anche se esce dalla pagina. Il disegno è salvato solo su questo dispositivo.'] },
        { titel: '{photo}', saetze: ['Con «{photo}» può disegnare anche su una Sua foto. Così può mostrare quale oggetto o quale punto intende.', 'Al computer può anche incollare un’immagine copiata: con Ctrl + V, sul Mac con Cmd + V.'] },
        { titel: 'Modificare il disegno', saetze: ['«{undo}» toglie l’ultimo tratto.', '«{restart}» Le dà un’area vuota. Se è stato un errore, tocchi «{undo}».'] },
      ],
      hilfeKarte: [
        { saetze: ['La scheda spiega agli altri che Lei ha l’afasia.'] },
        { steps: ['Nella pagina iniziale tocchi «{card}» in alto.', 'Mostri lo schermo.'] },
        { titel: 'Modificare, stampare o salvare la scheda', steps: ['Tocchi in basso l’ingranaggio «{settings}» e poi «{mineCard}».', 'Per modificarla, tocchi «{editCard}». Per salvarla, condividerla o stamparla, tocchi «{saveShare}».'], saetze: ['Nome, persona da contattare e numero di telefono sono facoltativi. Compaiono nell’immagine e sul foglio stampato solo se lo sceglie.', 'Inserisca solo informazioni che vuole mostrare agli altri.'] },
        { titel: 'Scegliere e ordinare le frasi', saetze: ['In «{editCard}» attiva o disattiva le frasi.', '{swapStatements} {dragStatements}', 'Ogni frase resta nel suo gruppo. La scelta e l’ordine sono salvati subito.'] },
      ],
      angehoerige: [
        { titel: 'Preparare insieme', saetze: ['Scegliete insieme temi, parole e frasi importanti nella vita di ogni giorno.', 'Usate foto personali, per esempio di persone, luoghi o oggetti.', 'Potete anche registrare insieme la voce per le caselle personali.', 'Mettete le caselle usate spesso dove si toccano facilmente.', 'Provate insieme quale grandezza e quale voce vanno bene.'] },
        { titel: 'Nella conversazione', saetze: ['Dia tempo alla persona.', 'Faccia una domanda alla volta.', 'Parli con frasi brevi e naturali.', 'Scriva le parole importanti, per esempio due o tre tra cui scegliere.', 'Lasci che la persona decida cosa mostrare o dire.', 'Anche scrivere, disegnare, una foto o un gesto aiutano a capirsi.'] },
        { titel: 'Scegliere insieme', saetze: ['Chieda di che cosa vuole parlare la persona. Le dia tempo.', 'Se indicare è difficile, concordate prima un segno per sì e per no. Poi indichi le immagini una dopo l’altra.', 'Chieda se ha capito bene. Accetti anche una risposta diversa.', 'Se niente va bene, scrivete o disegnate insieme ciò che si intende.', 'Prima di una visita aprite insieme il tema «{doctor}». Provate a trovare le frasi adatte.'] },
        { titel: '{giveTiles}', saetze: ['Può anche preparare caselle sul Suo telefono. In «{myData}» trova «{giveTiles}». Sull’altro dispositivo è la persona a scegliere quali vuole.'] },
        { titel: 'Rendere più facile l’uso', saetze: ['Gli smartphone hanno le loro funzioni di aiuto, per esempio testo più grande, lettura ad alta voce o controllo con un interruttore. Le trova nelle impostazioni del dispositivo, in «Accessibilità».', 'Tap for Words si può usare anche con una tastiera o un interruttore esterno.'] },
        { titel: 'Importante', saetze: ['Ogni persona con afasia ha capacità e bisogni diversi.', 'Adattate insieme l’app a questi bisogni.', 'Tap for Words aiuta a comunicare ogni giorno. L’app non sostituisce la logopedia.'] },
      ],
    },
  },
  es: {
    nav: { hilfe: 'Ayuda', kacheln: 'Comunicarse con las casillas', schreiben: 'Escribir', zeichnen: 'Dibujar', wort: 'Encontrar una palabra', karte: 'Mi tarjeta de afasia', ton: '¿Sin sonido?', install: 'Instalar la app', angehoerige: 'Para familiares' },
    beschreibung: 'Ayuda de Tap for Words: casillas, temas, escribir texto, encontrar palabras, tarjeta de afasia y sonido.',
    wort: {
      intro: 'Usted describe una palabra. {anbieter} se abre en otra ventana y propone palabras.',
      so: 'Cómo se hace',
      steps: ['Toque «{schreiben}» y después «{wort}».', 'Describa la palabra que busca.', 'Toque «{wordButton}».', '{anbieter} le propone palabras.'],
      ruecklinks: ['Si una palabra aparece como enlace, puede tocarla.', 'Tap for Words se abre entonces con esa palabra.', 'Puede hacer que se lea o guardarla como casilla.'],
      important: 'Importante',
      notices: ['Necesita Internet.', 'Su descripción se envía a {anbieter} cuando toca «{wordButton}».', 'También puede aparecer en el historial del navegador.', 'No escriba nombres, direcciones ni datos de salud.', 'Las propuestas pueden ser incorrectas.', '{anbieter} puede pedir que inicie sesión o acepte cookies.', 'Todas las demás funciones de Tap for Words funcionan sin este servicio de IA.'],
    },
    ton: { notices: ['Compruebe el volumen del dispositivo.', 'Compruebe si hay auriculares u otro aparato de audio conectado.', 'Toque «{testen}» abajo.', '¿Sigue sin oír nada? Toque «{moreVoices}» y elija otra voz.'], testen: 'Probar la voz' },
    install: {
      intro: ['Puede abrir Tap for Words con un icono en la pantalla de inicio.', 'Así encuentra la app más rápido.'],
      iphone: ['Abra Tap for Words en Safari.', 'Toque «Compartir». En los iPhone recientes, primero los tres puntos.', 'Elija «Añadir a pantalla de inicio».', 'Toque «Añadir».'],
      android: ['Abra Tap for Words en su navegador.', 'Abra el menú del navegador.', 'Elija «Instalar aplicación» o «Añadir a pantalla de inicio».'],
      fertig: 'Tap for Words ya está instalada.',
      symbol: 'En muchos dispositivos Android es aún más rápido: mantenga pulsado el icono de Tap for Words. Así puede abrir directamente, por ejemplo, «{card}» o «{zeichnen}».',
    },
    topics: {
      hilfeKacheln: [
        { saetze: ['Toque una casilla. La app la muestra en grande y lee el texto en voz alta.', 'Puede pedir que lea el texto otra vez. También puede enseñar la pantalla a alguien.', 'Con «Anterior» y «Siguiente», debajo de las casillas, cambia de página.'] },
        { titel: '{boards}', steps: ['Toque «{boards}» arriba.', 'Elija, por ejemplo, «{hospital}».', 'Toque una imagen. La app muestra la frase en grande y la lee en voz alta.', 'Para volver a la página de inicio, toque «{boards}» y después «{back}».'], saetze: ['Sus propias casillas se conservan.', 'Con «{toHome}» la casilla aparece también en su página de inicio.'] },
        { titel: '{printBoard}', steps: ['En los ajustes, toque «{printBoard}».', 'Elija «{printMine}» o uno de los tableros listos para usar.', 'Imprima el tablero.'], saetze: ['Cada PDF tiene un código QR. Abre el tablero correspondiente en el teléfono.'] },
      ],
      hilfeEigene: [
        { titel: 'Crear sus propias casillas', steps: ['Toque abajo la rueda dentada «{settings}» y luego «{myHome}».', 'Toque «{neu}».', 'Escriba una palabra o una frase. También puede elegir una foto.', 'Toque «{speichern}».'], saetze: ['Con «{aufnehmen}», usted o una persona cercana puede decir el texto con su voz.'] },
        { titel: '{imageAdd}', saetze: ['Puede usar sus fotos o las imágenes de la app.', 'Una foto sin texto también puede ser una casilla.', 'En un ordenador también puede pegar una imagen copiada: con Ctrl + V, o Cmd + V en un Mac.'] },
        { titel: 'Editar o eliminar una casilla', steps: ['Toque la casilla en la página de inicio.', 'Toque «{edit}» arriba.', 'Cambie el texto o la imagen.', 'Toque «{speichern}».'], saetze: ['Allí también puede eliminar sus propias casillas. Las casillas de la app se pueden ocultar.', 'Recupere las casillas ocultas en «{myHome}».', '«{homeReset}» muestra de nuevo las seis primeras casillas en la página de inicio. Sus casillas propias se conservan.'] },
        { titel: 'Ordenar las casillas', saetze: ['{swapTiles} {dragTiles}', 'En «{perPage}» elige el tamaño de las casillas.', 'El orden nunca cambia por sí solo.'] },
        { titel: 'Guardar los cambios', saetze: ['«{fertig}» guarda el orden y el tamaño. Las casillas nuevas se guardan enseguida.', '«{undo}» deshace el último cambio.'] },
        { titel: '{myData}', saetze: ['Sus propias casillas se quedan en este dispositivo. Puede hacer una copia y restaurarla en los ajustes, en «{myData}».'] },
      ],
      hilfeThemen: [
        { titel: 'Elegir y ordenar los temas', steps: ['Toque abajo la rueda dentada «{settings}» y luego «{myTopics}».', 'Con el interruptor muestra u oculta un tema.', '{swapTopics} {dragTopics}', 'Toque «{fertig}» para guardar los cambios.'], saetze: ['Encontrará los temas visibles en la página de inicio, en «{boards}».', '«{undo}» deshace el último cambio.', 'El orden nunca cambia por sí solo. Un tema oculto conserva su lugar.'] },
        { titel: 'Crear un tema propio', steps: ['Toque «{newTopic}».', 'Escriba un nombre y elija una imagen.', 'Toque «{addTiles}». Elija casillas y confirme abajo.', 'Toque «{apply}» y luego «{fertig}».'] },
        { titel: 'Ordenar las casillas de un tema', steps: ['Toque un tema de la lista.', '{swapTiles} {dragTiles}', 'Con el interruptor oculta una casilla. Para quitarla, toque la casilla y luego «{removeTile}».', 'Toque «{apply}» y luego «{fertig}».'] },
        { titel: '{sets}', saetze: ['Una plantilla es una selección preparada para «{myTopics}».'] },
        { steps: ['Toque «{chooseSet}» y luego una plantilla. Volverá a su lista.', 'Adapte la selección. Con «{undo}» retira la plantilla.', 'Solo «{fertig}» guarda la nueva selección.'], saetze: ['Su orden, sus temas propios y sus casillas propias se conservan.'] },
      ],
      hilfeSchreiben: [
        { steps: ['Toque «{schreiben}» abajo.', 'Escriba lo que quiere decir.', 'Toque «{showSpeak}». La app muestra el texto en grande y lo lee.'], saetze: ['«{largeKeys}» muestra letras grandes en lugar del teclado normal.', '¿Ve «{dictate}» junto al campo de texto? Entonces puede hablar en lugar de escribir. Su dispositivo lo escribe.', '¿Le falta una palabra? Toque «{wort}».'] },
        { titel: 'Cambiar el texto', saetze: ['«{leeren}» vacía el campo. Si lo vació por error, toque «{undo}».'] },
        { titel: 'Texto de una foto', saetze: ['¿El texto está en un cartel o en un papel? Muchos teléfonos pueden copiar el texto de una foto. Después, péguelo en el campo de texto.'] },
      ],
      hilfeZeichnen: [
        { steps: ['Toque «{zeichnen}» abajo.', 'Dibuje o escriba con el dedo en la zona.', 'Enseñe el dibujo a la otra persona.'], saetze: ['El dibujo se queda, aunque salga de la página. El dibujo se guarda solo en este dispositivo.'] },
        { titel: '{photo}', saetze: ['Con «{photo}» también puede dibujar en una foto suya. Así puede mostrar a qué objeto o a qué lugar se refiere.', 'En un ordenador también puede pegar una imagen copiada: con Ctrl + V, o Cmd + V en un Mac.'] },
        { titel: 'Cambiar el dibujo', saetze: ['«{undo}» quita el último trazo.', '«{restart}» le da una zona vacía. Si fue un error, toque «{undo}».'] },
      ],
      hilfeKarte: [
        { saetze: ['La tarjeta explica a otras personas que usted tiene afasia.'] },
        { steps: ['En la página de inicio, toque «{card}» arriba.', 'Enseñe la pantalla.'] },
        { titel: 'Editar, imprimir o guardar la tarjeta', steps: ['Toque abajo la rueda dentada «{settings}» y luego «{mineCard}».', 'Para cambiarla, toque «{editCard}». Para guardarla, compartirla o imprimirla, toque «{saveShare}».'], saetze: ['El nombre, la persona de contacto y el teléfono son opcionales. Aparecen en la imagen y en la hoja impresa solo si usted lo elige.', 'Escriba solo información que quiera mostrar a otras personas.'] },
        { titel: 'Elegir y ordenar las frases', saetze: ['En «{editCard}» activa o desactiva las frases.', '{swapStatements} {dragStatements}', 'Cada frase permanece en su grupo. La selección y el orden se guardan enseguida.'] },
      ],
      angehoerige: [
        { titel: 'Prepararlo juntos', saetze: ['Elijan juntos temas, palabras y frases importantes para el día a día.', 'Usen fotos personales, por ejemplo de personas, lugares u objetos.', 'También pueden hacer juntos grabaciones de voz para casillas personales.', 'Pongan las casillas que se usan mucho donde sea fácil tocarlas.', 'Prueben juntos qué tamaño de casilla y qué voz resultan cómodos.'] },
        { titel: 'En la conversación', saetze: ['Dé tiempo a la persona.', 'Haga una pregunta cada vez.', 'Hable con frases cortas y naturales.', 'Escriba las palabras importantes, por ejemplo dos o tres para elegir.', 'Deje que la persona decida qué quiere mostrar o decir.', 'Escribir, dibujar, una foto o un gesto también ayudan a entenderse.'] },
        { titel: 'Elegir juntos', saetze: ['Pregunte de qué quiere hablar la persona. Dele tiempo.', 'Si le cuesta señalar, acuerden primero una señal para sí y para no. Después señale las imágenes una tras otra.', 'Pregunte si ha entendido bien. Acepte también otra respuesta.', 'Si nada encaja, escriban o dibujen juntos lo que se quiere decir.', 'Antes de una cita, abran juntos el tema «{doctor}». Prueben si encuentran las frases adecuadas.'] },
        { titel: '{giveTiles}', saetze: ['También puede preparar casillas en su propio teléfono. En «{myData}» encontrará «{giveTiles}». En el otro dispositivo, la persona elige cuáles quiere.'] },
        { titel: 'Facilitar el uso', saetze: ['Los teléfonos tienen sus propias ayudas, por ejemplo texto más grande, lectura en voz alta o control con un pulsador. Las encontrará en los ajustes del dispositivo, en «Accesibilidad».', 'Tap for Words también se puede usar con un teclado o un pulsador externo.'] },
        { titel: 'Importante', saetze: ['Cada persona con afasia tiene capacidades y necesidades distintas.', 'Adapten juntos la app a estas necesidades.', 'Tap for Words apoya la comunicación diaria. La app no sustituye a la terapia del lenguaje.'] },
      ],
    },
  },
  pt: {
    nav: { hilfe: 'Ajuda', kacheln: 'Comunicar com os blocos', schreiben: 'Escrever', zeichnen: 'Desenhar', wort: 'Encontrar uma palavra', karte: 'Meu cartão de afasia', ton: 'Sem som?', install: 'Instalar o app', angehoerige: 'Para familiares' },
    beschreibung: 'Ajuda do Tap for Words: blocos, temas, escrever texto, encontrar palavras, cartão de afasia e som.',
    wort: {
      intro: 'Você descreve uma palavra. {anbieter} se abre em outra janela e sugere palavras.',
      so: 'Como fazer',
      steps: ['Toque em «{schreiben}» e depois em «{wort}».', 'Descreva a palavra que você procura.', 'Toque em «{wordButton}».', '{anbieter} sugere palavras.'],
      ruecklinks: ['Se uma palavra aparecer como link, você pode tocar nela.', 'O Tap for Words abre então com essa palavra.', 'Você pode ouvi-la ou salvá-la como bloco.'],
      important: 'Importante',
      notices: ['Você precisa de internet.', 'Sua descrição é enviada para {anbieter} quando você toca em «{wordButton}».', 'Ela também pode aparecer no histórico do navegador.', 'Não escreva nomes, endereços nem dados de saúde.', 'As sugestões podem estar erradas.', '{anbieter} pode pedir login ou a aceitação de cookies.', 'Todas as outras funções do Tap for Words funcionam sem esse serviço de IA.'],
    },
    ton: { notices: ['Verifique o volume do dispositivo.', 'Verifique se há fones ou outro aparelho de áudio conectado.', 'Toque em «{testen}» abaixo.', 'Ainda sem som? Toque em «{moreVoices}» e escolha outra voz.'], testen: 'Testar a voz' },
    install: {
      intro: ['Você pode abrir o Tap for Words por um ícone na tela inicial.', 'Assim você encontra o app mais rápido.'],
      iphone: ['Abra o Tap for Words no Safari.', 'Toque em «Compartilhar». Em iPhones recentes, primeiro nos três pontos.', 'Escolha «Adicionar à Tela de Início».', 'Toque em «Adicionar».'],
      android: ['Abra o Tap for Words no seu navegador.', 'Abra o menu do navegador.', 'Escolha «Instalar aplicativo» ou «Adicionar à tela inicial».'],
      fertig: 'O Tap for Words já está instalado.',
      symbol: 'Em muitos aparelhos Android é ainda mais rápido: mantenha o dedo no ícone do Tap for Words. Assim você pode abrir direto, por exemplo, «{card}» ou «{zeichnen}».',
    },
    topics: {
      hilfeKacheln: [
        { saetze: ['Toque em um bloco. O app mostra o conteúdo grande e lê o texto.', 'Você pode pedir para ler o texto de novo. Você também pode mostrar a tela a alguém.', 'Com «Anterior» e «Próxima», abaixo dos blocos, você muda de página.'] },
        { titel: '{boards}', steps: ['Toque em «{boards}» no alto da tela.', 'Escolha, por exemplo, «{hospital}».', 'Toque em uma imagem. O app mostra a frase grande e lê em voz alta.', 'Para voltar à página inicial, toque em «{boards}» e depois em «{back}».'], saetze: ['Seus próprios blocos continuam guardados.', 'Com «{toHome}», o bloco aparece também na sua página inicial.'] },
        { titel: '{printBoard}', steps: ['Nos ajustes, toque em «{printBoard}».', 'Escolha «{printMine}» ou uma das pranchas prontas.', 'Imprima a prancha.'], saetze: ['Cada PDF tem um código QR. Ele abre a prancha correspondente no celular.'] },
      ],
      hilfeEigene: [
        { titel: 'Criar seus próprios blocos', steps: ['Toque na engrenagem «{settings}» na parte de baixo e depois em «{myHome}».', 'Toque em «{neu}».', 'Escreva uma palavra ou uma frase. Você também pode escolher uma foto.', 'Toque em «{speichern}».'], saetze: ['Com «{aufnehmen}», você ou alguém próximo pode dizer o texto com a própria voz.'] },
        { titel: '{imageAdd}', saetze: ['Você pode usar suas fotos ou as imagens do app.', 'Uma foto sem texto também pode ser um bloco.', 'No computador, você também pode colar uma imagem copiada: com Ctrl + V, ou Cmd + V no Mac.'] },
        { titel: 'Editar ou apagar um bloco', steps: ['Toque no bloco na página inicial.', 'Toque em «{edit}» no alto.', 'Mude o texto ou a imagem.', 'Toque em «{speichern}».'], saetze: ['Ali você também pode apagar os seus próprios blocos. Os blocos do app podem ser ocultados.', 'Recupere os blocos ocultos em «{myHome}».', '«{homeReset}» mostra de novo os seis primeiros blocos na página inicial. Seus próprios blocos continuam.'] },
        { titel: 'Organizar os blocos', saetze: ['{swapTiles} {dragTiles}', 'Em «{perPage}» você escolhe o tamanho dos blocos.', 'A ordem nunca muda sozinha.'] },
        { titel: 'Salvar as mudanças', saetze: ['«{fertig}» salva a ordem e o tamanho. Os blocos novos são salvos na hora.', '«{undo}» desfaz a última mudança.'] },
        { titel: '{myData}', saetze: ['Seus próprios blocos ficam neste dispositivo. Você pode fazer backup e restaurá-los nos ajustes, em «{myData}».'] },
      ],
      hilfeThemen: [
        { titel: 'Escolher e organizar os temas', steps: ['Toque na engrenagem «{settings}» na parte de baixo e depois em «{myTopics}».', 'Com o botão liga/desliga, você mostra ou oculta um tema.', '{swapTopics} {dragTopics}', 'Toque em «{fertig}» para salvar as mudanças.'], saetze: ['Os temas visíveis ficam na página inicial, em «{boards}».', '«{undo}» desfaz a última mudança.', 'A ordem nunca muda sozinha. Um tema oculto mantém o seu lugar.'] },
        { titel: 'Criar um tema próprio', steps: ['Toque em «{newTopic}».', 'Escreva um nome e escolha uma imagem.', 'Toque em «{addTiles}». Escolha os blocos e confirme embaixo.', 'Toque em «{apply}» e depois em «{fertig}».'] },
        { titel: 'Organizar os blocos de um tema', steps: ['Toque em um tema da lista.', '{swapTiles} {dragTiles}', 'Com o botão liga/desliga, você oculta um bloco. Para retirar, toque no bloco e depois em «{removeTile}».', 'Toque em «{apply}» e depois em «{fertig}».'] },
        { titel: '{sets}', saetze: ['Um modelo é uma seleção já preparada para «{myTopics}».'] },
        { steps: ['Toque em «{chooseSet}» e depois em um modelo. Você volta para a sua lista.', 'Adapte a seleção. Com «{undo}», você retira o modelo.', 'Só «{fertig}» salva a nova seleção.'], saetze: ['A sua ordem, os seus temas próprios e os seus blocos próprios continuam.'] },
      ],
      hilfeSchreiben: [
        { steps: ['Toque em «{schreiben}» embaixo.', 'Escreva o que você quer dizer.', 'Toque em «{showSpeak}». O app mostra o texto grande e lê em voz alta.'], saetze: ['«{largeKeys}» mostra letras grandes no lugar do teclado normal.', 'Aparece «{dictate}» no campo de texto? Então você pode falar em vez de digitar. O seu aparelho escreve.', 'Falta uma palavra? Toque em «{wort}».'] },
        { titel: 'Mudar o texto', saetze: ['«{leeren}» limpa o campo. Se limpou por engano, toque em «{undo}».'] },
        { titel: 'Texto de uma foto', saetze: ['O texto está em uma placa ou em um papel? Muitos celulares podem copiar o texto de uma foto. Depois, cole no campo de texto.'] },
      ],
      hilfeZeichnen: [
        { steps: ['Toque em «{zeichnen}» embaixo.', 'Desenhe ou escreva com o dedo na área.', 'Mostre o desenho à outra pessoa.'], saetze: ['O desenho fica, mesmo se sair da página. O desenho fica salvo só neste dispositivo.'] },
        { titel: '{photo}', saetze: ['Com «{photo}», você também pode desenhar em uma foto sua. Assim, pode mostrar de que objeto ou de que lugar está falando.', 'No computador, você também pode colar uma imagem copiada: com Ctrl + V, ou Cmd + V no Mac.'] },
        { titel: 'Mudar o desenho', saetze: ['«{undo}» tira o último traço.', '«{restart}» dá uma área vazia. Se foi sem querer, toque em «{undo}».'] },
      ],
      hilfeKarte: [
        { saetze: ['O cartão explica a outras pessoas que você tem afasia.'] },
        { steps: ['Na página inicial, toque em «{card}» no alto.', 'Mostre a tela.'] },
        { titel: 'Editar, imprimir ou salvar o cartão', steps: ['Toque na engrenagem «{settings}» na parte de baixo e depois em «{mineCard}».', 'Para alterar, toque em «{editCard}». Para salvar, compartilhar ou imprimir, toque em «{saveShare}».'], saetze: ['Nome, pessoa de contato e telefone são opcionais. Eles aparecem na imagem e na folha impressa só se você escolher.', 'Escreva só informações que você quer mostrar a outras pessoas.'] },
        { titel: 'Escolher e organizar as frases', saetze: ['Em «{editCard}», você ativa ou desativa as frases.', '{swapStatements} {dragStatements}', 'Cada frase fica no seu grupo. A escolha e a ordem são salvas na hora.'] },
      ],
      angehoerige: [
        { titel: 'Preparar juntos', saetze: ['Escolham juntos temas, palavras e frases importantes no dia a dia.', 'Usem fotos pessoais, por exemplo de pessoas, lugares ou objetos.', 'Vocês também podem fazer juntos gravações de voz para blocos pessoais.', 'Coloquem os blocos mais usados onde são fáceis de tocar.', 'Experimentem juntos qual tamanho de bloco e qual voz agradam.'] },
        { titel: 'Na conversa', saetze: ['Dê tempo à pessoa.', 'Faça uma pergunta de cada vez.', 'Fale com frases curtas e naturais.', 'Escreva as palavras importantes, por exemplo duas ou três para escolher.', 'Deixe a pessoa decidir o que quer mostrar ou dizer.', 'Escrever, desenhar, uma foto ou um gesto também ajudam a se entender.'] },
        { titel: 'Escolher juntos', saetze: ['Pergunte sobre o que a pessoa quer falar. Dê tempo a ela.', 'Se for difícil apontar, combinem primeiro um sinal para sim e para não. Depois aponte para as imagens, uma de cada vez.', 'Pergunte se você entendeu bem. Aceite também outra resposta.', 'Se nada servir, escrevam ou desenhem juntos o que se quer dizer.', 'Antes de uma consulta, abram juntos o tema «{doctor}». Vejam se conseguem encontrar as frases certas.'] },
        { titel: '{giveTiles}', saetze: ['Você também pode preparar blocos no seu próprio celular. Em «{myData}» está «{giveTiles}». No outro dispositivo, a pessoa escolhe quais quer.'] },
        { titel: 'Facilitar o uso', saetze: ['Os celulares têm recursos próprios de ajuda, por exemplo texto maior, leitura em voz alta ou controle com um acionador. Você os encontra nas configurações do aparelho, em «Acessibilidade».', 'O Tap for Words também pode ser usado com um teclado ou um acionador externo.'] },
        { titel: 'Importante', saetze: ['Cada pessoa com afasia tem capacidades e necessidades diferentes.', 'Adaptem juntos o app a essas necessidades.', 'O Tap for Words apoia a comunicação diária. O app não substitui a fonoterapia.'] },
      ],
    },
  },
  nl: {
    nav: { hilfe: 'Hulp', kacheln: 'Praten met tegels', schreiben: 'Schrijven', zeichnen: 'Tekenen', wort: 'Een woord zoeken', karte: 'Mijn afasiekaart', ton: 'Geen geluid?', install: 'App installeren', angehoerige: 'Voor naasten' },
    beschreibung: 'Hulp bij Tap for Words: tegels, onderwerpen, tekst schrijven, woorden zoeken, afasiekaart en geluid.',
    wort: {
      intro: 'U beschrijft een woord. {anbieter} gaat open in een ander venster en stelt woorden voor.',
      so: 'Zo werkt het',
      steps: ['Tik op ‘{schreiben}’ en dan op ‘{wort}’.', 'Beschrijf het woord dat u zoekt.', 'Tik op ‘{wordButton}’.', '{anbieter} stelt woorden voor.'],
      ruecklinks: ['Ziet u een woord als link? Dan kunt u erop tikken.', 'Tap for Words opent dan met dit woord.', 'U kunt het laten voorlezen of opslaan als tegel.'],
      important: 'Belangrijk',
      notices: ['U hebt hiervoor internet nodig.', 'Uw beschrijving wordt naar {anbieter} gestuurd als u op ‘{wordButton}’ tikt.', 'Zij kan ook in de browsergeschiedenis staan.', 'Typ geen namen, adressen of gezondheidsgegevens.', 'De voorstellen kunnen fout zijn.', '{anbieter} kan vragen om in te loggen of cookies te accepteren.', 'Alle andere functies van Tap for Words werken ook zonder deze AI-dienst.'],
    },
    ton: { notices: ['Controleer het volume van uw apparaat.', 'Controleer of een koptelefoon of ander geluidsapparaat is verbonden.', 'Tik hieronder op ‘{testen}’.', 'Nog steeds geen geluid? Tik op ‘{moreVoices}’ en kies een andere stem.'], testen: 'Stem testen' },
    install: {
      intro: ['U kunt Tap for Words openen met een icoon op uw beginscherm.', 'Zo vindt u de app sneller terug.'],
      iphone: ['Open Tap for Words in Safari.', 'Tik op ‘Deel’. Op nieuwere iPhones eerst op de drie puntjes.', 'Kies ‘Zet op beginscherm’.', 'Tik op ‘Voeg toe’.'],
      android: ['Open Tap for Words in uw browser.', 'Open het menu van de browser.', 'Kies ‘App installeren’ of ‘Toevoegen aan startscherm’.'],
      fertig: 'Tap for Words is al geïnstalleerd.',
      symbol: 'Op veel Android-apparaten gaat het nog sneller: houd het icoon van Tap for Words ingedrukt. Dan kunt u bijvoorbeeld ‘{card}’ of ‘{zeichnen}’ direct openen.',
    },
    topics: {
      hilfeKacheln: [
        { saetze: ['Tik op een tegel. De app toont de inhoud groot en leest de tekst voor.', 'U kunt de tekst nog eens laten voorlezen. U kunt het scherm ook aan iemand laten zien.', 'Met ‘Vorige’ en ‘Volgende’ onder de tegels gaat u naar een andere pagina.'] },
        { titel: '{boards}', steps: ['Tik bovenaan op ‘{boards}’.', 'Kies bijvoorbeeld ‘{hospital}’.', 'Tik op een plaatje. De app toont de zin groot en leest hem voor.', 'Terug naar de startpagina gaat u via ‘{boards}’ en dan ‘{back}’.'], saetze: ['Uw eigen tegels blijven bewaard.', 'Met ‘{toHome}’ staat de tegel ook op uw startpagina.'] },
        { titel: '{printBoard}', steps: ['Tik in de instellingen op ‘{printBoard}’.', 'Kies ‘{printMine}’ of een van de kant-en-klare borden.', 'Print het bord.'], saetze: ['Op elke pdf staat een QR-code. Die opent het juiste bord op de smartphone.'] },
      ],
      hilfeEigene: [
        { titel: 'Eigen tegels maken', steps: ['Tik onderaan op het tandwiel ‘{settings}’ en dan op ‘{myHome}’.', 'Tik op ‘{neu}’.', 'Schrijf een woord of een zin. U kunt ook een foto kiezen.', 'Tik op ‘{speichern}’.'], saetze: ['Met ‘{aufnehmen}’ kunt u of een naaste de tekst zelf inspreken.'] },
        { titel: '{imageAdd}', saetze: ['U kunt eigen foto’s of de plaatjes van de app gebruiken.', 'Een foto zonder tekst kan ook een tegel zijn.', 'Op een computer kunt u een gekopieerd plaatje ook plakken: met Ctrl + V, op een Mac met Cmd + V.'] },
        { titel: 'Een tegel wijzigen of verwijderen', steps: ['Tik op de startpagina op de tegel.', 'Tik bovenaan op ‘{edit}’.', 'Wijzig de tekst of de afbeelding.', 'Tik op ‘{speichern}’.'], saetze: ['Daar kunt u uw eigen tegels ook verwijderen. De tegels van de app kunt u verbergen.', 'Verborgen tegels haalt u terug bij ‘{myHome}’.', '‘{homeReset}’ toont weer de eerste zes tegels op de startpagina. Uw eigen tegels blijven.'] },
        { titel: 'Tegels ordenen', saetze: ['{swapTiles} {dragTiles}', 'Bij ‘{perPage}’ kiest u hoe groot de tegels zijn.', 'De volgorde verandert nooit vanzelf.'] },
        { titel: 'Wijzigingen opslaan', saetze: ['‘{fertig}’ slaat de volgorde en de grootte op. Nieuwe tegels zijn meteen opgeslagen.', '‘{undo}’ draait de laatste wijziging terug.'] },
        { titel: '{myData}', saetze: ['Uw eigen tegels blijven op dit apparaat. In de instellingen kunt u bij ‘{myData}’ een back-up maken en terugzetten.'] },
      ],
      hilfeThemen: [
        { titel: 'Onderwerpen kiezen en ordenen', steps: ['Tik onderaan op het tandwiel ‘{settings}’ en dan op ‘{myTopics}’.', 'Met de schakelaar toont of verbergt u een onderwerp.', '{swapTopics} {dragTopics}', 'Tik op ‘{fertig}’ om uw wijzigingen op te slaan.'], saetze: ['De getoonde onderwerpen vindt u op de startpagina bij ‘{boards}’.', '‘{undo}’ draait de laatste wijziging terug.', 'De volgorde verandert nooit vanzelf. Een verborgen onderwerp houdt zijn plaats.'] },
        { titel: 'Een eigen onderwerp maken', steps: ['Tik op ‘{newTopic}’.', 'Vul een naam in en kies een afbeelding.', 'Tik op ‘{addTiles}’. Kies tegels en bevestig onderaan.', 'Tik op ‘{apply}’ en dan op ‘{fertig}’.'] },
        { titel: 'Tegels in een onderwerp ordenen', steps: ['Tik in de lijst op een onderwerp.', '{swapTiles} {dragTiles}', 'Met de schakelaar verbergt u een tegel. Wilt u de tegel weghalen, tik dan op de tegel en op ‘{removeTile}’.', 'Tik op ‘{apply}’ en dan op ‘{fertig}’.'] },
        { titel: '{sets}', saetze: ['Een sjabloon is een voorbereide keuze voor ‘{myTopics}’.'] },
        { steps: ['Tik op ‘{chooseSet}’ en dan op een sjabloon. U komt terug bij uw lijst.', 'Pas de keuze aan. Met ‘{undo}’ haalt u het sjabloon weer weg.', 'Pas ‘{fertig}’ slaat de nieuwe keuze op.'], saetze: ['Uw volgorde, eigen onderwerpen en eigen tegels blijven bewaard.'] },
      ],
      hilfeSchreiben: [
        { steps: ['Tik onderaan op ‘{schreiben}’.', 'Schrijf wat u wilt zeggen.', 'Tik op ‘{showSpeak}’. De app toont de tekst groot en leest hem voor.'], saetze: ['‘{largeKeys}’ toont grote letters in plaats van het gewone toetsenbord.', 'Ziet u ‘{dictate}’ bij het tekstveld? Dan kunt u ook spreken in plaats van typen. Uw apparaat schrijft mee.', 'Kunt u niet op een woord komen? Tik op ‘{wort}’.'] },
        { titel: 'De tekst wijzigen', saetze: ['‘{leeren}’ maakt het veld leeg. Per ongeluk leeggemaakt? Tik dan op ‘{undo}’.'] },
        { titel: 'Tekst van een foto', saetze: ['Staat de tekst op een bord of briefje? Veel smartphones kunnen tekst uit een foto kopiëren. Plak de tekst daarna in het tekstveld.'] },
      ],
      hilfeZeichnen: [
        { steps: ['Tik onderaan op ‘{zeichnen}’.', 'Teken of schrijf met uw vinger op het vlak.', 'Laat de tekening aan de ander zien.'], saetze: ['De tekening blijft staan, ook als u de pagina verlaat. De tekening wordt alleen op dit apparaat opgeslagen.'] },
        { titel: '{photo}', saetze: ['Met ‘{photo}’ kunt u ook op een eigen foto tekenen. Zo kunt u laten zien welk voorwerp of welke plek u bedoelt.', 'Op een computer kunt u een gekopieerd plaatje ook plakken: met Ctrl + V, op een Mac met Cmd + V.'] },
        { titel: 'De tekening wijzigen', saetze: ['‘{undo}’ haalt de laatste lijn weg.', '‘{restart}’ geeft u een leeg vlak. Per ongeluk? Tik dan op ‘{undo}’.'] },
      ],
      hilfeKarte: [
        { saetze: ['De afasiekaart legt anderen uit dat u afasie hebt.'] },
        { steps: ['Tik op de startpagina bovenaan op ‘{card}’.', 'Laat het scherm zien.'] },
        { titel: 'De kaart wijzigen, printen of opslaan', steps: ['Tik onderaan op het tandwiel ‘{settings}’ en dan op ‘{mineCard}’.', 'Tik op ‘{editCard}’ om de kaart te wijzigen. Tik op ‘{saveShare}’ om de kaart op te slaan, te delen of te printen.'], saetze: ['Naam, contactpersoon en telefoonnummer zijn vrijwillig. Ze staan alleen op de afbeelding en de afdruk als u dat kiest.', 'Vul alleen gegevens in die anderen mogen zien.'] },
        { titel: 'Zinnen kiezen en ordenen', saetze: ['Bij ‘{editCard}’ zet u zinnen aan of uit.', '{swapStatements} {dragStatements}', 'Elke zin blijft in zijn groep. Uw keuze en de volgorde zijn meteen opgeslagen.'] },
      ],
      angehoerige: [
        { titel: 'Samen instellen', saetze: ['Kies samen onderwerpen, woorden en zinnen die in het dagelijks leven belangrijk zijn.', 'Gebruik eigen foto’s, bijvoorbeeld van mensen, plaatsen of dingen.', 'U kunt ook samen stemopnamen maken voor persoonlijke tegels.', 'Zet veelgebruikte tegels op een makkelijke plek.', 'Probeer samen welke tegelgrootte en welke stem prettig zijn.'] },
        { titel: 'In het gesprek', saetze: ['Geef de persoon tijd.', 'Stel één vraag tegelijk.', 'Spreek in korte, natuurlijke zinnen.', 'Schrijf belangrijke woorden op, bijvoorbeeld twee of drie om uit te kiezen.', 'Laat de persoon zelf kiezen wat hij of zij wil laten zien of zeggen.', 'Ook schrijven, tekenen, een foto of een gebaar kan helpen om elkaar te begrijpen.'] },
        { titel: 'Samen kiezen', saetze: ['Vraag waarover de persoon wil praten. Geef de persoon tijd.', 'Is aanwijzen moeilijk? Spreek dan eerst een teken af voor ja en nee. Wijs daarna de plaatjes een voor een aan.', 'Vraag of u het goed hebt begrepen. Laat ook een ander antwoord toe.', 'Past er niets? Schrijf of teken dan samen wat er bedoeld wordt.', 'Open voor een afspraak samen het onderwerp ‘{doctor}’. Probeer of de juiste zinnen te vinden zijn.'] },
        { titel: '{giveTiles}', saetze: ['U kunt ook tegels voorbereiden op uw eigen telefoon. Onder ‘{myData}’ vindt u ‘{giveTiles}’. Op het andere apparaat kiest de persoon zelf welke hij of zij wil.'] },
        { titel: 'Makkelijker bedienen', saetze: ['Smartphones hebben eigen hulpfuncties, zoals grotere tekst, voorlezen of bediening met een schakelaar. U vindt ze in de instellingen van het apparaat onder ‘Toegankelijkheid’.', 'Tap for Words werkt ook met een toetsenbord of een externe schakelaar.'] },
        { titel: 'Belangrijk', saetze: ['Ieder mens met afasie heeft andere mogelijkheden en behoeften.', 'Pas de app samen aan die behoeften aan.', 'Tap for Words helpt bij het dagelijkse contact. De app vervangt geen logopedie.'] },
      ],
    },
  },
  sv: {
    nav: { hilfe: 'Hjälp', kacheln: 'Prata med rutor', schreiben: 'Skriv', zeichnen: 'Rita', wort: 'Hitta ett ord', karte: 'Mitt afasikort', ton: 'Inget ljud?', install: 'Installera appen', angehoerige: 'För anhöriga' },
    beschreibung: 'Hjälp för Tap for Words: rutor, ämnen, skriva text, hitta ord, afasikort och ljud.',
    wort: {
      intro: 'Du beskriver ett ord. {anbieter} öppnas i ett annat fönster och föreslår ord.',
      so: 'Så gör du',
      steps: ['Tryck på ”{schreiben}” och sedan på ”{wort}”.', 'Beskriv ordet som du söker.', 'Tryck på ”{wordButton}”.', '{anbieter} föreslår ord.'],
      ruecklinks: ['Visas ett ord som länk kan du trycka på det.', 'Då öppnas Tap for Words med det ordet.', 'Du kan få det uppläst eller spara det som ruta.'],
      important: 'Viktigt',
      notices: ['Du behöver internet för detta.', 'Din beskrivning skickas till {anbieter} när du trycker på ”{wordButton}”.', 'Den kan också synas i webbläsarens historik.', 'Skriv inga namn, adresser eller uppgifter om hälsa.', 'Förslagen kan vara fel.', '{anbieter} kan be dig logga in eller godkänna kakor.', 'Alla andra funktioner i Tap for Words fungerar utan den här AI-tjänsten.'],
    },
    ton: { notices: ['Kontrollera volymen på enheten.', 'Kontrollera om hörlurar eller en annan ljudenhet är anslutna.', 'Tryck på ”{testen}” nedan.', 'Hörs fortfarande inget? Tryck på ”{moreVoices}” och välj en annan röst.'], testen: 'Testa rösten' },
    install: {
      intro: ['Du kan öppna Tap for Words med en ikon på hemskärmen.', 'Då hittar du appen snabbare.'],
      iphone: ['Öppna Tap for Words i Safari.', 'Tryck på ”Dela”. På nyare iPhone trycker du först på de tre prickarna.', 'Välj ”Lägg till på hemskärmen”.', 'Tryck på ”Lägg till”.'],
      android: ['Öppna Tap for Words i webbläsaren.', 'Öppna webbläsarens meny.', 'Välj ”Installera appen” eller ”Lägg till på startskärmen”.'],
      fertig: 'Tap for Words är redan installerad.',
      symbol: 'På många Android-enheter går det ännu snabbare: håll fingret på ikonen för Tap for Words. Då kan du till exempel öppna ”{card}” eller ”{zeichnen}” direkt.',
    },
    topics: {
      hilfeKacheln: [
        { saetze: ['Tryck på en ruta. Appen visar innehållet stort och läser upp texten.', 'Du kan få texten uppläst igen. Du kan också visa skärmen för någon.', 'Med ”Förra” och ”Nästa” nedanför rutorna byter du sida.'] },
        { titel: '{boards}', steps: ['Tryck på ”{boards}” högst upp.', 'Välj till exempel ”{hospital}”.', 'Tryck på en bild. Appen visar meningen stort och läser upp den.', 'Du kommer tillbaka till startsidan med ”{boards}” och sedan ”{back}”.'], saetze: ['Dina egna rutor finns kvar.', 'Med ”{toHome}” finns rutan också på din startsida.'] },
        { titel: '{printBoard}', steps: ['Tryck på ”{printBoard}” i inställningarna.', 'Välj ”{printMine}” eller någon av de färdiga tavlorna.', 'Skriv ut tavlan.'], saetze: ['Varje PDF har en QR-kod. Den öppnar rätt tavla i telefonen.'] },
      ],
      hilfeEigene: [
        { titel: 'Skapa egna rutor', steps: ['Tryck på kugghjulet ”{settings}” längst ner och sedan på ”{myHome}”.', 'Tryck på ”{neu}”.', 'Skriv ett ord eller en mening. Du kan också välja ett foto.', 'Tryck på ”{speichern}”.'], saetze: ['Med ”{aufnehmen}” kan du eller en närstående själv läsa in texten.'] },
        { titel: '{imageAdd}', saetze: ['Du kan använda egna foton eller bilderna i appen.', 'Ett foto utan text kan också vara en ruta.', 'På en dator kan du också klistra in en kopierad bild: med Ctrl + V, på en Mac med Cmd + V.'] },
        { titel: 'Ändra eller ta bort en ruta', steps: ['Tryck på rutan på startsidan.', 'Tryck på ”{edit}” högst upp.', 'Ändra texten eller bilden.', 'Tryck på ”{speichern}”.'], saetze: ['Där kan du också ta bort dina egna rutor. Appens rutor kan du dölja.', 'Dolda rutor hämtar du tillbaka under ”{myHome}”.', '”{homeReset}” visar de första sex rutorna på startsidan igen. Dina egna rutor finns kvar.'] },
        { titel: 'Ordna rutor', saetze: ['{swapTiles} {dragTiles}', 'Under ”{perPage}” väljer du hur stora rutorna är.', 'Ordningen ändras aldrig av sig själv.'] },
        { titel: 'Spara ändringarna', saetze: ['”{fertig}” sparar ordningen och storleken. Nya rutor sparas direkt.', '”{undo}” tar tillbaka den senaste ändringen.'] },
        { titel: '{myData}', saetze: ['Dina egna rutor stannar på den här enheten. I inställningarna under ”{myData}” kan du säkerhetskopiera och återställa dem.'] },
      ],
      hilfeThemen: [
        { titel: 'Välja och ordna ämnen', steps: ['Tryck på kugghjulet ”{settings}” längst ner och sedan på ”{myTopics}”.', 'Med reglaget visar eller döljer du ett ämne.', '{swapTopics} {dragTopics}', 'Tryck på ”{fertig}” för att spara ändringarna.'], saetze: ['Ämnena som visas hittar du på startsidan under ”{boards}”.', '”{undo}” tar tillbaka den senaste ändringen.', 'Ordningen ändras aldrig av sig själv. Ett dolt ämne behåller sin plats.'] },
        { titel: 'Skapa ett eget ämne', steps: ['Tryck på ”{newTopic}”.', 'Skriv ett namn och välj en bild.', 'Tryck på ”{addTiles}”. Välj rutor och bekräfta längst ner.', 'Tryck på ”{apply}” och sedan på ”{fertig}”.'] },
        { titel: 'Ordna rutor i ett ämne', steps: ['Tryck på ett ämne i listan.', '{swapTiles} {dragTiles}', 'Med reglaget döljer du en ruta. För att ta bort den trycker du på rutan och sedan på ”{removeTile}”.', 'Tryck på ”{apply}” och sedan på ”{fertig}”.'] },
        { titel: '{sets}', saetze: ['En mall är ett förberett urval för ”{myTopics}”.'] },
        { steps: ['Tryck på ”{chooseSet}” och sedan på en mall. Du kommer tillbaka till din lista.', 'Anpassa urvalet. Med ”{undo}” tar du tillbaka mallen.', 'Först ”{fertig}” sparar det nya urvalet.'], saetze: ['Din ordning, dina egna ämnen och dina egna rutor finns kvar.'] },
      ],
      hilfeSchreiben: [
        { steps: ['Tryck på ”{schreiben}” längst ner.', 'Skriv det du vill säga.', 'Tryck på ”{showSpeak}”. Appen visar texten stort och läser upp den.'], saetze: ['”{largeKeys}” visar stora bokstäver i stället för det vanliga tangentbordet.', 'Finns ”{dictate}” vid textfältet? Då kan du tala i stället för att skriva. Din enhet skriver åt dig.', 'Saknar du ett ord? Tryck på ”{wort}”.'] },
        { titel: 'Ändra texten', saetze: ['”{leeren}” tömmer fältet. Har du tömt det av misstag, tryck på ”{undo}”.'] },
        { titel: 'Text från ett foto', saetze: ['Står texten på en skylt eller en lapp? Många telefoner kan kopiera text från ett foto. Klistra sedan in den i textfältet.'] },
      ],
      hilfeZeichnen: [
        { steps: ['Tryck på ”{zeichnen}” längst ner.', 'Rita eller skriv med fingret på ytan.', 'Visa teckningen för den andra personen.'], saetze: ['Teckningen finns kvar, även om du lämnar sidan. Teckningen sparas bara på den här enheten.'] },
        { titel: '{photo}', saetze: ['Med ”{photo}” kan du också rita på ett eget foto. Då kan du visa vilket föremål eller vilket ställe du menar.', 'På en dator kan du också klistra in en kopierad bild: med Ctrl + V, på en Mac med Cmd + V.'] },
        { titel: 'Ändra teckningen', saetze: ['”{undo}” tar bort det senaste strecket.', '”{restart}” ger dig en tom yta. Var det ett misstag, tryck på ”{undo}”.'] },
      ],
      hilfeKarte: [
        { saetze: ['Afasikortet förklarar för andra att du har afasi.'] },
        { steps: ['Tryck på ”{card}” högst upp på startsidan.', 'Visa skärmen.'] },
        { titel: 'Ändra, skriva ut eller spara kortet', steps: ['Tryck på kugghjulet ”{settings}” längst ner och sedan på ”{mineCard}”.', 'Tryck på ”{editCard}” för att ändra kortet. Tryck på ”{saveShare}” för att spara, dela eller skriva ut det.'], saetze: ['Namn, kontaktperson och telefonnummer är frivilliga. De finns på bilden och utskriften bara om du väljer det.', 'Skriv bara uppgifter som du vill visa för andra.'] },
        { titel: 'Välja och ordna meningar', saetze: ['Under ”{editCard}” slår du på eller av meningar.', '{swapStatements} {dragStatements}', 'Varje mening stannar i sin grupp. Ditt val och ordningen sparas direkt.'] },
      ],
      angehoerige: [
        { titel: 'Ställ in tillsammans', saetze: ['Välj tillsammans ämnen, ord och meningar som är viktiga i vardagen.', 'Använd egna foton, till exempel av människor, platser eller saker.', 'Ni kan också spela in röster till personliga rutor tillsammans.', 'Lägg rutor som används ofta så att de är lätta att nå.', 'Prova tillsammans vilken storlek och vilken röst som känns bra.'] },
        { titel: 'I samtalet', saetze: ['Ge personen tid.', 'Ställ en fråga i taget.', 'Tala i korta, naturliga meningar.', 'Skriv ner viktiga ord, till exempel två eller tre att välja mellan.', 'Låt personen själv bestämma vad hen vill visa eller säga.', 'Att skriva, rita, visa ett foto eller en gest kan också hjälpa er att förstå varandra.'] },
        { titel: 'Välj tillsammans', saetze: ['Fråga vad personen vill prata om. Ge personen tid.', 'Om det är svårt att peka, kom först överens om ett tecken för ja och nej. Peka sedan på bilderna en i taget.', 'Fråga om du har förstått rätt. Låt också personen svara något annat.', 'Om inget passar, skriv eller rita tillsammans vad som menas.', 'Öppna ämnet ”{doctor}” tillsammans före ett besök. Prova om ni hittar rätt meningar.'] },
        { titel: '{giveTiles}', saetze: ['Du kan också förbereda rutor på din egen telefon. Under ”{myData}” finns ”{giveTiles}”. På den andra enheten väljer personen själv vilka hen vill ha.'] },
        { titel: 'Göra det lättare att använda', saetze: ['Telefoner har egna hjälpfunktioner, till exempel större text, uppläsning eller styrning med ett reglage. Du hittar dem i enhetens inställningar under ”Hjälpmedel” eller ”Tillgänglighet”.', 'Tap for Words går också att använda med ett tangentbord eller ett externt reglage.'] },
        { titel: 'Viktigt', saetze: ['Alla med afasi har olika förmågor och behov.', 'Anpassa appen tillsammans efter de behoven.', 'Tap for Words stödjer kommunikationen i vardagen. Appen ersätter inte logopedi.'] },
      ],
    },
  },
  pl: {
    nav: { hilfe: 'Pomoc', kacheln: 'Rozmowa za pomocą kafelków', schreiben: 'Pisanie', zeichnen: 'Rysowanie', wort: 'Znajdź słowo', karte: 'Moja karta afazji', ton: 'Brak dźwięku?', install: 'Zainstaluj aplikację', angehoerige: 'Dla bliskich' },
    beschreibung: 'Pomoc do Tap for Words: kafelki, tematy, pisanie tekstu, szukanie słów, karta afazji i dźwięk.',
    wort: {
      intro: 'Opisujesz słowo. {anbieter} otwiera się w innym oknie i proponuje słowa.',
      so: 'Jak to działa',
      steps: ['Dotknij „{schreiben}”, a potem „{wort}”.', 'Opisz słowo, którego szukasz.', 'Dotknij „{wordButton}”.', '{anbieter} proponuje słowa.'],
      ruecklinks: ['Jeśli słowo jest linkiem, możesz go dotknąć.', 'Tap for Words otworzy się z tym słowem.', 'Możesz je odsłuchać lub zapisać jako kafelek.'],
      important: 'Ważne',
      notices: ['Potrzebny jest internet.', 'Twój opis zostanie wysłany do {anbieter}, gdy dotkniesz „{wordButton}”.', 'Może też pojawić się w historii przeglądarki.', 'Nie wpisuj imion i nazwisk, adresów ani danych o zdrowiu.', 'Propozycje mogą być błędne.', '{anbieter} może poprosić o zalogowanie lub zgodę na pliki cookie.', 'Wszystkie inne funkcje Tap for Words działają bez tej usługi AI.'],
    },
    ton: { notices: ['Sprawdź głośność urządzenia.', 'Sprawdź, czy podłączone są słuchawki lub inne urządzenie audio.', 'Dotknij poniżej „{testen}”.', 'Nadal nic nie słychać? Dotknij „{moreVoices}” i wybierz inny głos.'], testen: 'Sprawdź głos' },
    install: {
      intro: ['Możesz otwierać Tap for Words ikoną na ekranie początkowym.', 'Dzięki temu szybciej znajdziesz aplikację.'],
      iphone: ['Otwórz Tap for Words w Safari.', 'Dotknij „Udostępnij”. Na nowszych iPhone’ach najpierw trzech kropek.', 'Wybierz „Do ekranu początkowego”.', 'Dotknij „Dodaj”.'],
      android: ['Otwórz Tap for Words w przeglądarce.', 'Otwórz menu przeglądarki.', 'Wybierz „Zainstaluj aplikację” lub „Dodaj do ekranu głównego”.'],
      fertig: 'Tap for Words jest już zainstalowana.',
      symbol: 'Na wielu urządzeniach z Androidem jest jeszcze szybciej: przytrzymaj ikonę Tap for Words. Możesz wtedy od razu otworzyć na przykład „{card}” lub „{zeichnen}”.',
    },
    topics: {
      hilfeKacheln: [
        { saetze: ['Dotknij kafelka. Aplikacja pokazuje go dużym drukiem i czyta tekst.', 'Możesz odsłuchać tekst jeszcze raz. Możesz też pokazać ekran innej osobie.', 'Przyciskami „Wstecz” i „Dalej” pod kafelkami zmieniasz strony.'] },
        { titel: '{boards}', steps: ['Dotknij „{boards}” u góry.', 'Wybierz na przykład „{hospital}”.', 'Dotknij obrazka. Aplikacja pokaże zdanie dużym drukiem i je przeczyta.', 'Do strony startowej wrócisz przez „{boards}”, a potem „{back}”.'], saetze: ['Twoje własne kafelki zostają bez zmian.', '„{toHome}” umieszcza kafelek także na Twojej stronie startowej.'] },
        { titel: '{printBoard}', steps: ['W ustawieniach dotknij „{printBoard}”.', 'Wybierz „{printMine}” lub jedną z gotowych tablic.', 'Wydrukuj tablicę.'], saetze: ['W każdym pliku PDF jest kod QR. Otwiera on właściwą tablicę na smartfonie.'] },
      ],
      hilfeEigene: [
        { titel: 'Tworzenie własnych kafelków', steps: ['Dotknij na dole koła zębatego „{settings}”, a potem „{myHome}”.', 'Dotknij „{neu}”.', 'Napisz słowo lub zdanie. Możesz też wybrać zdjęcie.', 'Dotknij „{speichern}”.'], saetze: ['Przyciskiem „{aufnehmen}” Ty lub bliska osoba możecie sami nagrać tekst.'] },
        { titel: '{imageAdd}', saetze: ['Możesz użyć własnych zdjęć lub obrazków z aplikacji.', 'Zdjęcie bez tekstu też może być kafelkiem.', 'Na komputerze możesz też wkleić skopiowany obrazek: Ctrl + V, a na Macu Cmd + V.'] },
        { titel: 'Jak zmienić lub usunąć kafelek', steps: ['Dotknij kafelka na stronie startowej.', 'Dotknij „{edit}” u góry.', 'Zmień tekst lub obrazek.', 'Dotknij „{speichern}”.'], saetze: ['Tam możesz też usunąć własne kafelki. Kafelki aplikacji można ukryć.', 'Ukryte kafelki przywrócisz w „{myHome}”.', '„{homeReset}” znów pokazuje na stronie startowej pierwsze sześć kafelków. Własne kafelki zostają.'] },
        { titel: 'Układanie kafelków', saetze: ['{swapTiles} {dragTiles}', 'W „{perPage}” wybierasz wielkość kafelków.', 'Kolejność nigdy nie zmienia się sama.'] },
        { titel: 'Zapisywanie zmian', saetze: ['„{fertig}” zapisuje kolejność i wielkość. Nowe kafelki są zapisywane od razu.', '„{undo}” cofa ostatnią zmianę.'] },
        { titel: '{myData}', saetze: ['Twoje własne kafelki zostają na tym urządzeniu. W ustawieniach, w „{myData}”, możesz utworzyć ich kopię i je przywrócić.'] },
      ],
      hilfeThemen: [
        { titel: 'Jak wybrać i ułożyć tematy', steps: ['Dotknij na dole koła zębatego „{settings}”, a potem „{myTopics}”.', 'Przełącznikiem pokazujesz lub ukrywasz temat.', '{swapTopics} {dragTopics}', 'Dotknij „{fertig}”, aby zapisać zmiany.'], saetze: ['Widoczne tematy znajdziesz na stronie startowej w „{boards}”.', '„{undo}” cofa ostatnią zmianę.', 'Kolejność nigdy nie zmienia się sama. Ukryty temat zachowuje swoje miejsce.'] },
        { titel: 'Jak utworzyć własny temat', steps: ['Dotknij „{newTopic}”.', 'Wpisz nazwę i wybierz obrazek.', 'Dotknij „{addTiles}”. Wybierz kafelki i potwierdź na dole.', 'Dotknij „{apply}”, a potem „{fertig}”.'] },
        { titel: 'Jak ułożyć kafelki w temacie', steps: ['Dotknij tematu na liście.', '{swapTiles} {dragTiles}', 'Przełącznikiem ukrywasz kafelek. Aby go usunąć, dotknij kafelka, a potem „{removeTile}”.', 'Dotknij „{apply}”, a potem „{fertig}”.'] },
        { titel: '{sets}', saetze: ['Szablon to przygotowany wybór dla „{myTopics}”.'] },
        { steps: ['Dotknij „{chooseSet}”, a potem szablonu. Wrócisz do swojej listy.', 'Dopasuj wybór. „{undo}” wycofuje szablon.', 'Dopiero „{fertig}” zapisuje nowy wybór.'], saetze: ['Twoja kolejność, własne tematy i własne kafelki zostają.'] },
      ],
      hilfeSchreiben: [
        { steps: ['Dotknij „{schreiben}” na dole.', 'Napisz to, co chcesz powiedzieć.', 'Dotknij „{showSpeak}”. Aplikacja pokaże tekst w dużym rozmiarze i go odczyta.'], saetze: ['„{largeKeys}” pokazuje duże litery zamiast zwykłej klawiatury.', 'Czy przy polu tekstowym jest „{dictate}”? Wtedy możesz mówić zamiast pisać. Urządzenie zapisze Twoje słowa.', 'Brakuje Ci słowa? Dotknij „{wort}”.'] },
        { titel: 'Zmiana tekstu', saetze: ['„{leeren}” czyści pole. Jeśli wyczyścisz je przez pomyłkę, dotknij „{undo}”.'] },
        { titel: 'Tekst ze zdjęcia', saetze: ['Tekst jest na tabliczce lub kartce? Wiele smartfonów potrafi skopiować tekst ze zdjęcia. Potem wklej go w pole tekstowe.'] },
      ],
      hilfeZeichnen: [
        { steps: ['Dotknij „{zeichnen}” na dole.', 'Rysuj lub pisz palcem na polu.', 'Pokaż rysunek rozmówcy.'], saetze: ['Rysunek zostaje, nawet gdy wyjdziesz ze strony. Rysunek jest zapisywany tylko na tym urządzeniu.'] },
        { titel: '{photo}', saetze: ['Dzięki „{photo}” możesz też rysować na własnym zdjęciu. Tak pokażesz, o który przedmiot lub które miejsce ci chodzi.', 'Na komputerze możesz też wkleić skopiowany obrazek: Ctrl + V, a na Macu Cmd + V.'] },
        { titel: 'Zmiana rysunku', saetze: ['„{undo}” usuwa ostatnią linię.', '„{restart}” daje puste pole. Jeśli to pomyłka, dotknij „{undo}”.'] },
      ],
      hilfeKarte: [
        { saetze: ['Karta afazji wyjaśnia innym, że masz afazję.'] },
        { steps: ['Na stronie startowej dotknij u góry „{card}”.', 'Pokaż ekran.'] },
        { titel: 'Jak zmienić, wydrukować lub zapisać kartę', steps: ['Dotknij na dole koła zębatego „{settings}”, a potem „{mineCard}”.', 'Aby zmienić kartę, dotknij „{editCard}”. Aby ją zapisać, udostępnić lub wydrukować, dotknij „{saveShare}”.'], saetze: ['Imię, osoba do kontaktu i numer telefonu są opcjonalne. Są na obrazie i wydruku tylko wtedy, gdy to wybierzesz.', 'Wpisuj tylko informacje, które chcesz pokazać innym.'] },
        { titel: 'Jak wybrać i ułożyć zdania', saetze: ['W „{editCard}” włączasz lub wyłączasz zdania.', '{swapStatements} {dragStatements}', 'Każde zdanie zostaje w swojej grupie. Wybór i kolejność są zapisywane od razu.'] },
      ],
      angehoerige: [
        { titel: 'Ustawcie razem', saetze: ['Wybierzcie razem tematy, słowa i zdania ważne na co dzień.', 'Użyjcie własnych zdjęć, na przykład osób, miejsc lub przedmiotów.', 'Możecie też razem nagrać głos do własnych kafelków.', 'Często używane kafelki połóżcie tam, gdzie łatwo ich dotknąć.', 'Sprawdźcie razem, która wielkość kafelków i który głos są wygodne.'] },
        { titel: 'W rozmowie', saetze: ['Daj tej osobie czas.', 'Zadawaj po jednym pytaniu.', 'Mów krótkimi, naturalnymi zdaniami.', 'Zapisuj ważne słowa, na przykład dwa lub trzy do wyboru.', 'Pozwól, by sama zdecydowała, co chce pokazać lub powiedzieć.', 'Pisanie, rysowanie, zdjęcie lub gest też pomagają się porozumieć.'] },
        { titel: 'Wybierajcie razem', saetze: ['Zapytaj, o czym ta osoba chce rozmawiać. Daj jej czas.', 'Jeśli wskazywanie jest trudne, ustalcie najpierw znak na tak i nie. Potem wskazuj obrazki po kolei.', 'Upewnij się, że dobrze rozumiesz. Dopuść też inną odpowiedź.', 'Jeśli nic nie pasuje, napiszcie lub narysujcie razem, o co chodzi.', 'Przed wizytą otwórzcie razem temat „{doctor}”. Sprawdźcie, czy łatwo znaleźć potrzebne zdania.'] },
        { titel: '{giveTiles}', saetze: ['Możesz też przygotować kafelki na własnym telefonie. W „{myData}” znajdziesz „{giveTiles}”. Na drugim urządzeniu osoba z afazją sama wybiera, które chce mieć.'] },
        { titel: 'Łatwiejsza obsługa', saetze: ['Smartfony mają własne ułatwienia, na przykład większy tekst, czytanie na głos lub sterowanie przyciskiem. Znajdziesz je w ustawieniach urządzenia, w „Dostępność” lub „Ułatwienia dostępu”.', 'Tap for Words można też obsługiwać klawiaturą lub zewnętrznym przyciskiem.'] },
        { titel: 'Ważne', saetze: ['Każda osoba z afazją ma inne możliwości i potrzeby.', 'Razem dopasujcie aplikację do tych potrzeb.', 'Tap for Words wspiera codzienną komunikację. Aplikacja nie zastępuje terapii logopedycznej.'] },
      ],
    },
  },
  tr: {
    nav: { hilfe: 'Yardım', kacheln: 'Kutucuklarla iletişim', schreiben: 'Yazmak', zeichnen: 'Çizmek', wort: 'Kelime bul', karte: 'Afazi kartım', ton: 'Ses yok mu?', install: 'Uygulamayı kur', angehoerige: 'Yakınlar için' },
    beschreibung: 'Tap for Words için yardım: kutucuklar, konular, yazmak, kelime bulmak, afazi kartı ve ses.',
    wort: {
      intro: 'Bir kelimeyi tarif edersiniz. {anbieter} başka bir pencerede açılır ve kelimeler önerir.',
      so: 'Nasıl çalışır',
      steps: ['“{schreiben}”, sonra “{wort}” düğmesine dokunun.', 'Aradığınız kelimeyi tarif edin.', '“{wordButton}” düğmesine dokunun.', '{anbieter} uygun kelimeler önerir.'],
      ruecklinks: ['Bir kelime bağlantı olarak görünüyorsa ona dokunabilirsiniz.', 'O zaman Tap for Words bu kelimeyle açılır.', 'Kelimeyi sesli okutabilir ya da kutucuk olarak kaydedebilirsiniz.'],
      important: 'Önemli',
      notices: ['Bunun için internet gerekir.', '“{wordButton}” düğmesine dokunduğunuzda tarifiniz {anbieter} hizmetine gönderilir.', 'Tarif, tarayıcı geçmişinizde de görünebilir.', 'Ad, adres ya da sağlık bilgisi yazmayın.', 'Öneriler yanlış olabilir.', '{anbieter} oturum açmanızı ya da çerezleri kabul etmenizi isteyebilir.', 'Tap for Words uygulamasının diğer tüm özelliklerini bu yapay zekâ hizmeti olmadan kullanabilirsiniz.'],
    },
    ton: { notices: ['Cihazınızın ses düzeyini kontrol edin.', 'Kulaklık ya da başka bir ses cihazı bağlı mı, kontrol edin.', 'Aşağıdaki “{testen}” düğmesine dokunun.', 'Hâlâ ses yok mu? “{moreVoices}” satırına dokunun ve başka bir ses seçin.'], testen: 'Sesi dene' },
    install: {
      intro: ['Tap for Words uygulamasını ana ekranınızdaki bir simgeyle açabilirsiniz.', 'Böylece uygulamayı daha hızlı bulursunuz.'],
      iphone: ['Tap for Words sayfasını Safari ile açın.', '“Paylaş” düğmesine dokunun. Yeni iPhone’larda önce üç noktaya dokunun.', '“Ana Ekrana Ekle” seçeneğini seçin.', '“Ekle” düğmesine dokunun.'],
      android: ['Tap for Words sayfasını tarayıcınızda açın.', 'Tarayıcı menüsünü açın.', '“Uygulamayı yükle” ya da “Ana ekrana ekle” seçeneğini seçin.'],
      fertig: 'Tap for Words zaten kurulu.',
      symbol: 'Birçok Android cihazda daha da hızlı: Tap for Words simgesine basılı tutun. Örneğin “{card}” ya da “{zeichnen}” sayfasını doğrudan açabilirsiniz.',
    },
    topics: {
      hilfeKacheln: [
        { saetze: ['Bir kutucuğa dokunun. Uygulama onu büyük gösterir ve yazıyı sesli okur.', 'Yazıyı tekrar okutabilirsiniz. Ekranı birine de gösterebilirsiniz.', 'Sayfalar arasında geçmek için kutucukların altındaki “Önceki” ve “Sonraki” düğmelerini kullanın.'] },
        { titel: '{boards}', steps: ['Yukarıdaki “{boards}” düğmesine dokunun.', 'Örneğin “{hospital}” seçin.', 'Bir resme dokunun. Uygulama cümleyi büyük gösterir ve sesli okur.', 'Başlangıç sayfasına dönmek için önce “{boards}”, sonra “{back}” düğmesine dokunun.'], saetze: ['Kendi kutucuklarınız olduğu gibi kalır.', '“{toHome}” ile kutucuk başlangıç sayfanızda da görünür.'] },
        { titel: '{printBoard}', steps: ['Ayarlarda “{printBoard}” satırına dokunun.', '“{printMine}” satırını ya da hazır panolardan birini seçin.', 'Panoyu yazdırın.'], saetze: ['Her PDF’de bir QR kod var. Bu kod, ilgili panoyu akıllı telefonda açar.'] },
      ],
      hilfeEigene: [
        { titel: 'Kendi kutucuklarınızı oluşturun', steps: ['Alttaki dişliye (“{settings}”), sonra “{myHome}” satırına dokunun.', '“{neu}” düğmesine dokunun.', 'Bir kelime ya da cümle yazın. Fotoğraf da seçebilirsiniz.', '“{speichern}” düğmesine dokunun.'], saetze: ['“{aufnehmen}” ile yazıyı siz ya da bir yakınınız kendi sesinizle okuyabilirsiniz.'] },
        { titel: '{imageAdd}', saetze: ['Kendi fotoğraflarınızı ya da uygulamadaki resimleri kullanabilirsiniz.', 'Bir fotoğrafı yazı olmadan da kutucuk olarak kaydedebilirsiniz.', 'Bilgisayarda kopyaladığınız bir resmi yapıştırabilirsiniz: Ctrl + V ile, Mac’te Cmd + V ile.'] },
        { titel: 'Kutucuğu değiştirme veya silme', steps: ['Başlangıç sayfasında kutucuğa dokunun.', 'Üstteki “{edit}” düğmesine dokunun.', 'Yazıyı ya da resmi değiştirin.', '“{speichern}” düğmesine dokunun.'], saetze: ['Kendi kutucuklarınızı orada silebilirsiniz. Uygulamanın kutucuklarını gizleyebilirsiniz.', 'Gizli kutucukları “{myHome}” altında geri getirirsiniz.', '“{homeReset}” başlangıç sayfasında yeniden ilk altı kutucuğu gösterir. Kendi kutucuklarınız kalır.'] },
        { titel: 'Kutucukları sıralama', saetze: ['{swapTiles} {dragTiles}', '“{perPage}” altında kutucukların büyüklüğünü seçersiniz.', 'Sıra hiçbir zaman kendiliğinden değişmez.'] },
        { titel: 'Değişiklikleri kaydetme', saetze: ['“{fertig}” sırayı ve büyüklüğü kaydeder. Yeni kutucuklar hemen kaydedilir.', '“{undo}” son değişikliği geri alır.'] },
        { titel: '{myData}', saetze: ['Kendi kutucuklarınız bu cihazda kalır. Ayarlarda “{myData}” bölümünde yedekleyebilir ve geri yükleyebilirsiniz.'] },
      ],
      hilfeThemen: [
        { titel: 'Konuları seçme ve sıralama', steps: ['Alttaki dişliye (“{settings}”), sonra “{myTopics}” satırına dokunun.', 'Anahtarla bir konuyu gösterir veya gizlersiniz.', '{swapTopics} {dragTopics}', 'Değişiklikleri kaydetmek için “{fertig}” düğmesine dokunun.'], saetze: ['Gösterilen konuları başlangıç sayfasında “{boards}” altında bulursunuz.', '“{undo}” son değişikliği geri alır.', 'Sıra hiçbir zaman kendiliğinden değişmez. Gizli bir konu yerini korur.'] },
        { titel: 'Kendi konunuzu oluşturma', steps: ['“{newTopic}” satırına dokunun.', 'Bir ad yazın ve bir resim seçin.', '“{addTiles}” düğmesine dokunun. Kutucukları seçin ve altta onaylayın.', '“{apply}”, sonra “{fertig}” düğmesine dokunun.'] },
        { titel: 'Bir konudaki kutucukları sıralama', steps: ['Listede bir konuya dokunun.', '{swapTiles} {dragTiles}', 'Anahtarla bir kutucuğu gizlersiniz. Çıkarmak için kutucuğa, sonra “{removeTile}” düğmesine dokunun.', '“{apply}”, sonra “{fertig}” düğmesine dokunun.'] },
        { titel: '{sets}', saetze: ['Şablon, “{myTopics}” için hazırlanmış bir seçimdir.'] },
        { steps: ['“{chooseSet}” satırına, sonra bir şablona dokunun. Listenize geri dönersiniz.', 'Seçimi uyarlayın. “{undo}” şablonu geri alır.', 'Yeni seçimi yalnızca “{fertig}” kaydeder.'], saetze: ['Sıranız, kendi konularınız ve kendi kutucuklarınız kalır.'] },
      ],
      hilfeSchreiben: [
        { steps: ['Aşağıdaki “{schreiben}” düğmesine dokunun.', 'Söylemek istediğinizi yazın.', '“{showSpeak}” düğmesine dokunun. Uygulama yazıyı büyük gösterir ve sesli okur.'], saetze: ['“{largeKeys}” standart klavye yerine büyük harfler gösterir.', 'Metin alanında “{dictate}” düğmesi var mı? O zaman yazmak yerine konuşabilirsiniz. Cihazınız sizin için yazar.', 'Aklınıza bir kelime gelmiyor mu? “{wort}” düğmesine dokunun.'] },
        { titel: 'Metni değiştirme', saetze: ['“{leeren}” alanı boşaltır. Yanlışlıkla olduysa “{undo}” düğmesine dokunun.'] },
        { titel: 'Fotoğraftaki metin', saetze: ['Yazı bir tabelada ya da kâğıtta mı? Birçok akıllı telefon fotoğraftaki yazıyı kopyalayabilir. Sonra metin alanına yapıştırın.'] },
      ],
      hilfeZeichnen: [
        { steps: ['Aşağıdaki “{zeichnen}” düğmesine dokunun.', 'Alana parmağınızla çizin ya da yazın.', 'Çizimi karşınızdaki kişiye gösterin.'], saetze: ['Sayfadan çıksanız da çizim kalır. Çizim yalnızca bu cihazda kayıtlıdır.'] },
        { titel: '{photo}', saetze: ['“{photo}” ile kendi fotoğrafınızın üzerine de çizebilirsiniz. Böylece hangi nesneyi ya da hangi yeri kastettiğinizi gösterebilirsiniz.', 'Bilgisayarda kopyaladığınız bir resmi yapıştırabilirsiniz: Ctrl + V ile, Mac’te Cmd + V ile.'] },
        { titel: 'Çizimi değiştirme', saetze: ['“{undo}” son çizgiyi siler.', '“{restart}” size boş bir alan verir. Yanlışlıkla olduysa “{undo}” düğmesine dokunun.'] },
      ],
      hilfeKarte: [
        { saetze: ['Afazi kartı, başkalarına afaziniz olduğunu anlatır.'] },
        { steps: ['Başlangıç sayfasının üstündeki “{card}” düğmesine dokunun.', 'Ekranı gösterin.'] },
        { titel: 'Kartı değiştirme, yazdırma veya kaydetme', steps: ['Alttaki dişliye (“{settings}”), sonra “{mineCard}” satırına dokunun.', 'Değiştirmek için “{editCard}” satırına dokunun. Kaydetmek, paylaşmak veya yazdırmak için “{saveShare}” satırına dokunun.'], saetze: ['Ad, aranacak kişi ve telefon numarası isteğe bağlıdır. Resimde ve çıktıda yalnızca siz seçerseniz yer alırlar.', 'Yalnızca başkalarının görmesini istediğiniz bilgileri yazın.'] },
        { titel: 'Cümleleri seçme ve sıralama', saetze: ['“{editCard}” altında cümleleri açar veya kapatırsınız.', '{swapStatements} {dragStatements}', 'Her cümle kendi grubunda kalır. Seçiminiz ve sıra hemen kaydedilir.'] },
      ],
      angehoerige: [
        { titel: 'Birlikte hazırlayın', saetze: ['Günlük hayatta önemli olan konuları, kelimeleri ve cümleleri birlikte seçin.', 'Kişisel fotoğraflar kullanın, örneğin kişilerin, yerlerin ya da eşyaların fotoğraflarını.', 'Kişisel kutucuklar için birlikte ses kaydı da yapabilirsiniz.', 'Sık kullanılan kutucukları kolay ulaşılan yerlere koyun.', 'Hangi kutucuk boyunun ve hangi sesin iyi geldiğini birlikte deneyin.'] },
        { titel: 'Konuşurken', saetze: ['Kişiye zaman tanıyın.', 'Her seferinde tek bir soru sorun.', 'Kısa ve doğal cümlelerle konuşun.', 'Önemli kelimeleri yazın, örneğin seçmesi için iki ya da üç kelime.', 'Ne göstereceğine ya da söyleyeceğine kişi kendisi karar versin.', 'Yazmak, çizmek, bir fotoğraf ya da el hareketi de anlaşmaya yardım edebilir.'] },
        { titel: 'Birlikte seçin', saetze: ['Kişiye ne hakkında konuşmak istediğini sorun. Ona zaman tanıyın.', 'Göstermek zorsa önce evet ve hayır için bir işaret kararlaştırın. Sonra resimleri tek tek gösterin.', 'Doğru anlayıp anlamadığınızı sorun. Başka bir yanıta da izin verin.', 'Hiçbiri uymuyorsa, ne demek istendiğini birlikte yazın veya çizin.', 'Randevudan önce “{doctor}” konusunu birlikte açın. Uygun cümleleri bulup bulamadığınızı deneyin.'] },
        { titel: '{giveTiles}', saetze: ['Kutucukları kendi telefonunuzda da hazırlayabilirsiniz. “{myData}” altında “{giveTiles}” bulunur. Diğer cihazda hangilerini istediğini kişi kendisi seçer.'] },
        { titel: 'Kullanımı kolaylaştırma', saetze: ['Akıllı telefonların kendi yardımcı özellikleri vardır: örneğin daha büyük yazı, sesli okuma ya da düğmeyle kontrol. Bunları cihazın ayarlarında “Erişilebilirlik” bölümünde bulabilirsiniz.', 'Tap for Words klavyeyle ya da harici bir düğmeyle de kullanılabilir.'] },
        { titel: 'Önemli', saetze: ['Afazisi olan her kişinin becerileri ve ihtiyaçları farklıdır.', 'Uygulamayı bu ihtiyaçlara göre birlikte düzenleyin.', 'Tap for Words günlük iletişimi destekler. Uygulama, dil ve konuşma terapisinin yerini tutmaz.'] },
      ],
    },
  },
  uk: {
    nav: { hilfe: 'Довідка', kacheln: 'Спілкуватися за допомогою плиток', schreiben: 'Писати', zeichnen: 'Малювати', wort: 'Знайти слово', karte: 'Моя картка афазії', ton: 'Немає звуку?', install: 'Установити застосунок', angehoerige: 'Для близьких' },
    beschreibung: 'Довідка для Tap for Words: плитки, теми, письмо, пошук слів, картка афазії та звук.',
    wort: {
      intro: 'Ви описуєте слово. {anbieter} відкривається в іншому вікні й пропонує слова.',
      so: 'Як це працює',
      steps: ['Торкніться «{schreiben}», потім «{wort}».', 'Опишіть слово, яке шукаєте.', 'Торкніться «{wordButton}».', '{anbieter} запропонує відповідні слова.'],
      ruecklinks: ['Якщо слово показано як посилання, його можна торкнутися.', 'Тоді Tap for Words відкриється з цим словом.', 'Його можна озвучити або зберегти як плитку.'],
      important: 'Важливо',
      notices: ['Для цього потрібен інтернет.', 'Ваш опис буде надіслано до {anbieter}, коли Ви торкнетеся «{wordButton}».', 'Він може залишитися і в історії браузера.', 'Не вводьте імен, адрес чи даних про здоров’я.', 'Пропозиції можуть бути хибними.', '{anbieter} може попросити увійти або прийняти файли cookie.', 'Усіма іншими функціями Tap for Words можна користуватися без цього сервісу.'],
    },
    ton: { notices: ['Перевірте гучність пристрою.', 'Перевірте, чи не підключено навушники або інший аудіопристрій.', 'Торкніться нижче «{testen}».', 'Досі нічого не чути? Торкніться «{moreVoices}» і виберіть інший голос.'], testen: 'Перевірити голос' },
    install: {
      intro: ['Tap for Words можна відкривати значком на початковому екрані.', 'Так Ви швидше знайдете застосунок.'],
      iphone: ['Відкрийте Tap for Words у Safari.', 'Торкніться «Поширити». На новіших iPhone спершу торкніться трьох крапок.', 'Виберіть «На Початковий екран».', 'Торкніться «Додати».'],
      android: ['Відкрийте Tap for Words у браузері.', 'Відкрийте меню браузера.', 'Виберіть «Установити додаток» або «Додати на головний екран».'],
      fertig: 'Tap for Words уже встановлено.',
      symbol: 'На багатьох пристроях Android можна ще швидше: натисніть і утримуйте значок Tap for Words. Так можна одразу відкрити, наприклад, «{card}» або «{zeichnen}».',
    },
    topics: {
      hilfeKacheln: [
        { saetze: ['Торкніться плитки. Застосунок покаже її великою й озвучить текст.', 'Текст можна озвучити ще раз. Екран можна комусь показати.', 'Кнопки «Назад» і «Далі» під плитками відкривають інші сторінки.'] },
        { titel: '{boards}', steps: ['Торкніться «{boards}» угорі.', 'Виберіть, наприклад, «{hospital}».', 'Торкніться малюнка. Застосунок покаже речення великим і озвучить його.', 'Щоб повернутися на початкову сторінку, торкніться «{boards}», а потім «{back}».'], saetze: ['Ваші власні плитки збережуться.', '«{toHome}» додає плитку також на вашу початкову сторінку.'] },
        { titel: '{printBoard}', steps: ['У налаштуваннях торкніться «{printBoard}».', 'Виберіть «{printMine}» або одну з готових дошок.', 'Надрукуйте дошку.'], saetze: ['У кожному PDF є QR-код. Він відкриває потрібну дошку на смартфоні.'] },
      ],
      hilfeEigene: [
        { titel: 'Створити власні плитки', steps: ['Торкніться шестерні «{settings}» унизу, потім «{myHome}».', 'Торкніться «{neu}».', 'Напишіть слово або речення. Можна також вибрати фото.', 'Торкніться «{speichern}».'], saetze: ['За допомогою «{aufnehmen}» Ви або хтось із близьких можете самі озвучити текст.'] },
        { titel: '{imageAdd}', saetze: ['Можна використовувати власні фото або малюнки із застосунку.', 'Фото можна зберегти як плитку і без тексту.', 'На комп’ютері можна також вставити скопійований малюнок: Ctrl + V, а на Mac Cmd + V.'] },
        { titel: 'Змінити або видалити плитку', steps: ['Торкніться плитки на початковій сторінці.', 'Торкніться «{edit}» угорі.', 'Змініть текст або малюнок.', 'Торкніться «{speichern}».'], saetze: ['Там можна також видалити власні плитки. Плитки застосунку можна приховати.', 'Приховані плитки можна повернути в розділі «{myHome}».', '«{homeReset}» знову показує на початковій сторінці перші шість плиток. Ваші власні плитки залишаються.'] },
        { titel: 'Упорядкувати плитки', saetze: ['{swapTiles} {dragTiles}', 'У розділі «{perPage}» Ви вибираєте розмір плиток.', 'Порядок ніколи не змінюється сам.'] },
        { titel: 'Зберегти зміни', saetze: ['«{fertig}» зберігає порядок і розмір. Нові плитки зберігаються одразу.', '«{undo}» скасовує останню зміну.'] },
        { titel: '{myData}', saetze: ['Ваші плитки залишаються на цьому пристрої. Зберегти копію та відновити її можна в налаштуваннях, у розділі «{myData}».'] },
      ],
      hilfeThemen: [
        { titel: 'Вибрати й упорядкувати теми', steps: ['Торкніться шестерні «{settings}» унизу, потім «{myTopics}».', 'Перемикачем Ви показуєте або приховуєте тему.', '{swapTopics} {dragTopics}', 'Торкніться «{fertig}», щоб зберегти зміни.'], saetze: ['Видимі теми є на початковій сторінці в розділі «{boards}».', '«{undo}» скасовує останню зміну.', 'Порядок ніколи не змінюється сам. Прихована тема зберігає своє місце.'] },
        { titel: 'Створити власну тему', steps: ['Торкніться «{newTopic}».', 'Напишіть назву й виберіть малюнок.', 'Торкніться «{addTiles}». Виберіть плитки й підтвердьте внизу.', 'Торкніться «{apply}», а потім «{fertig}».'] },
        { titel: 'Упорядкувати плитки в темі', steps: ['Торкніться теми у списку.', '{swapTiles} {dragTiles}', 'Перемикачем Ви приховуєте плитку. Щоб прибрати її, торкніться плитки, а потім «{removeTile}».', 'Торкніться «{apply}», а потім «{fertig}».'] },
        { titel: '{sets}', saetze: ['Шаблон містить підготовлений вибір для розділу «{myTopics}».'] },
        { steps: ['Торкніться «{chooseSet}», а потім шаблону. Ви повернетеся до свого списку.', 'Змініть вибір під себе. «{undo}» скасовує шаблон.', 'Лише «{fertig}» зберігає новий вибір.'], saetze: ['Ваш порядок, власні теми та власні плитки залишаються.'] },
      ],
      hilfeSchreiben: [
        { steps: ['Торкніться «{schreiben}» унизу.', 'Напишіть, що хочете сказати.', 'Торкніться «{showSpeak}». Застосунок покаже текст великим і озвучить його.'], saetze: ['«{largeKeys}» показує великі літери замість звичайної клавіатури.', 'Біля поля є кнопка «{dictate}»? Тоді можна говорити замість того, щоб писати. Ваш пристрій запише слова.', 'Бракує слова? Торкніться «{wort}».'] },
        { titel: 'Змінити текст', saetze: ['«{leeren}» очищає поле. Якщо це сталося випадково, торкніться «{undo}».'] },
        { titel: 'Текст із фото', saetze: ['Текст на вивісці чи папірці? Багато смартфонів можуть скопіювати текст із фото. Потім вставте його в текстове поле.'] },
      ],
      hilfeZeichnen: [
        { steps: ['Торкніться «{zeichnen}» унизу.', 'Малюйте або пишіть пальцем на полі.', 'Покажіть малюнок співрозмовнику.'], saetze: ['Малюнок залишиться, навіть якщо Ви закриєте сторінку. Малюнок збережено лише на цьому пристрої.'] },
        { titel: '{photo}', saetze: ['За допомогою «{photo}» Ви можете малювати й на власному фото. Так Ви можете показати, який предмет або яке місце маєте на увазі.', 'На комп’ютері можна також вставити скопійований малюнок: Ctrl + V, а на Mac Cmd + V.'] },
        { titel: 'Змінити малюнок', saetze: ['«{undo}» прибирає останню лінію.', '«{restart}» дає порожнє поле. Якщо це сталося випадково, торкніться «{undo}».'] },
      ],
      hilfeKarte: [
        { saetze: ['Картка афазії пояснює іншим, що у Вас афазія.'] },
        { steps: ['На початковій сторінці торкніться вгорі «{card}».', 'Покажіть екран.'] },
        { titel: 'Змінити, надрукувати або зберегти картку', steps: ['Торкніться шестерні «{settings}» унизу, потім «{mineCard}».', 'Щоб змінити картку, торкніться «{editCard}». Щоб зберегти її, поділитися нею або надрукувати, торкніться «{saveShare}».'], saetze: ['Ім’я, контактна особа і номер телефону необов’язкові. Вони є на картинці й роздруківці, лише якщо ви це виберете.', 'Вказуйте лише те, що можуть бачити інші.'] },
        { titel: 'Вибрати й упорядкувати фрази', saetze: ['У розділі «{editCard}» Ви вмикаєте або вимикаєте фрази.', '{swapStatements} {dragStatements}', 'Кожна фраза залишається у своїй групі. Вибір і порядок зберігаються одразу.'] },
      ],
      angehoerige: [
        { titel: 'Налаштуйте разом', saetze: ['Разом виберіть теми, слова й речення, важливі у щоденному житті.', 'Використовуйте особисті фото, наприклад людей, місць або речей.', 'Для власних плиток можна разом записати голос.', 'Поставте плитки, які часто потрібні, туди, де їх легко дістати.', 'Разом спробуйте, який розмір плиток і який голос підходять.'] },
        { titel: 'У розмові', saetze: ['Дайте людині час.', 'Ставте по одному запитанню.', 'Говоріть короткими, природними реченнями.', 'Записуйте важливі слова, наприклад два або три на вибір.', 'Нехай людина сама вирішує, що показати чи сказати.', 'Письмо, малюнок, фото або жест теж можуть допомогти порозумітися.'] },
        { titel: 'Вибирайте разом', saetze: ['Запитайте, про що людина хоче поговорити. Дайте їй час.', 'Якщо показувати важко, спершу домовтеся про знак для «так» і «ні». Потім показуйте на малюнки один за одним.', 'Уточніть, чи Ви правильно зрозуміли. Прийміть і іншу відповідь.', 'Якщо нічого не підходить, разом напишіть або намалюйте, що мається на увазі.', 'Перед візитом разом відкрийте тему «{doctor}». Спробуйте, чи вдається знайти потрібні речення.'] },
        { titel: '{giveTiles}', saetze: ['Плитки можна підготувати й на своєму телефоні. У розділі «{myData}» є «{giveTiles}». На іншому пристрої людина сама вибирає, які з них хоче мати.'] },
        { titel: 'Полегшити користування', saetze: ['Смартфони мають власні допоміжні функції: наприклад, більший текст, читання вголос або керування кнопкою. Вони є в налаштуваннях пристрою, у розділі «Доступність» або «Спеціальні можливості».', 'Tap for Words можна користуватися також із клавіатурою або зовнішньою кнопкою.'] },
        { titel: 'Важливо', saetze: ['Кожна людина з афазією має свої можливості й потреби.', 'Разом пристосуйте застосунок до цих потреб.', 'Tap for Words підтримує щоденне спілкування. Застосунок не замінює логопедичної терапії.'] },
      ],
    },
  },
  ru: {
    nav: { hilfe: 'Справка', kacheln: 'Общаться с помощью плиток', schreiben: 'Писать', zeichnen: 'Рисовать', wort: 'Найти слово', karte: 'Моя карточка афазии', ton: 'Нет звука?', install: 'Установить приложение', angehoerige: 'Для близких' },
    beschreibung: 'Справка для Tap for Words: плитки, темы, письмо, поиск слов, карточка афазии и звук.',
    wort: {
      intro: 'Вы описываете слово. {anbieter} открывается в другом окне и предлагает слова.',
      so: 'Как это работает',
      steps: ['Коснитесь «{schreiben}», затем «{wort}».', 'Опишите слово, которое ищете.', 'Коснитесь «{wordButton}».', '{anbieter} предложит подходящие слова.'],
      ruecklinks: ['Если слово показано как ссылка, его можно коснуться.', 'Тогда Tap for Words откроется с этим словом.', 'Его можно озвучить или сохранить как плитку.'],
      important: 'Важно',
      notices: ['Для этого нужен интернет.', 'Ваше описание будет отправлено в {anbieter}, когда вы коснётесь «{wordButton}».', 'Оно может остаться и в истории браузера.', 'Не вводите имён, адресов или данных о здоровье.', 'Предложения могут быть ошибочными.', '{anbieter} может попросить войти или принять файлы cookie.', 'Всеми другими функциями Tap for Words можно пользоваться без этого сервиса.'],
    },
    ton: { notices: ['Проверьте громкость устройства.', 'Проверьте, не подключены ли наушники или другое аудиоустройство.', 'Коснитесь ниже «{testen}».', 'Всё ещё ничего не слышно? Коснитесь «{moreVoices}» и выберите другой голос.'], testen: 'Проверить голос' },
    install: {
      intro: ['Tap for Words можно открывать значком на главном экране.', 'Так вы быстрее найдёте приложение.'],
      iphone: ['Откройте Tap for Words в Safari.', 'Коснитесь «Поделиться». На новых iPhone сначала коснитесь трёх точек.', 'Выберите «На экран „Домой“».', 'Коснитесь «Добавить».'],
      android: ['Откройте Tap for Words в браузере.', 'Откройте меню браузера.', 'Выберите «Установить приложение» или «Добавить на главный экран».'],
      fertig: 'Tap for Words уже установлено.',
      symbol: 'На многих устройствах Android можно ещё быстрее: нажмите и удерживайте значок Tap for Words. Так можно сразу открыть, например, «{card}» или «{zeichnen}».',
    },
    topics: {
      hilfeKacheln: [
        { saetze: ['Коснитесь плитки. Приложение покажет её крупно и озвучит текст.', 'Текст можно озвучить ещё раз. Экран можно кому-нибудь показать.', 'Кнопки «Назад» и «Дальше» под плитками открывают другие страницы.'] },
        { titel: '{boards}', steps: ['Нажмите «{boards}» вверху.', 'Выберите, например, «{hospital}».', 'Нажмите на картинку. Приложение покажет фразу крупно и озвучит её.', 'Чтобы вернуться на главную страницу, нажмите «{boards}», а затем «{back}».'], saetze: ['Ваши собственные плитки сохранятся.', '«{toHome}» добавляет плитку и на вашу главную страницу.'] },
        { titel: '{printBoard}', steps: ['В настройках коснитесь «{printBoard}».', 'Выберите «{printMine}» или одну из готовых досок.', 'Распечатайте доску.'], saetze: ['В каждом PDF есть QR-код. Он открывает нужную доску на смартфоне.'] },
      ],
      hilfeEigene: [
        { titel: 'Создать свои плитки', steps: ['Коснитесь шестерёнки «{settings}» внизу, затем «{myHome}».', 'Коснитесь «{neu}».', 'Напишите слово или предложение. Можно также выбрать фото.', 'Коснитесь «{speichern}».'], saetze: ['С помощью «{aufnehmen}» вы или кто-то из близких можете сами озвучить текст.'] },
        { titel: '{imageAdd}', saetze: ['Можно использовать свои фото или картинки из приложения.', 'Фото можно сохранить как плитку и без текста.', 'На компьютере можно также вставить скопированную картинку: Ctrl + V, а на Mac Cmd + V.'] },
        { titel: 'Изменить или удалить плитку', steps: ['Коснитесь плитки на главной странице.', 'Коснитесь «{edit}» вверху.', 'Измените текст или картинку.', 'Коснитесь «{speichern}».'], saetze: ['Там можно также удалить свои плитки. Плитки приложения можно скрыть.', 'Скрытые плитки можно вернуть в разделе «{myHome}».', '«{homeReset}» снова показывает на главной странице первые шесть плиток. Ваши собственные плитки остаются.'] },
        { titel: 'Упорядочить плитки', saetze: ['{swapTiles} {dragTiles}', 'В разделе «{perPage}» вы выбираете размер плиток.', 'Порядок никогда не меняется сам.'] },
        { titel: 'Сохранить изменения', saetze: ['«{fertig}» сохраняет порядок и размер. Новые плитки сохраняются сразу.', '«{undo}» отменяет последнее изменение.'] },
        { titel: '{myData}', saetze: ['Ваши плитки остаются на этом устройстве. Сохранить копию и восстановить её можно в настройках, в разделе «{myData}».'] },
      ],
      hilfeThemen: [
        { titel: 'Выбрать и упорядочить темы', steps: ['Коснитесь шестерёнки «{settings}» внизу, затем «{myTopics}».', 'Переключателем вы показываете или скрываете тему.', '{swapTopics} {dragTopics}', 'Коснитесь «{fertig}», чтобы сохранить изменения.'], saetze: ['Видимые темы есть на главной странице в разделе «{boards}».', '«{undo}» отменяет последнее изменение.', 'Порядок никогда не меняется сам. Скрытая тема сохраняет своё место.'] },
        { titel: 'Создать свою тему', steps: ['Коснитесь «{newTopic}».', 'Напишите название и выберите картинку.', 'Коснитесь «{addTiles}». Выберите плитки и подтвердите внизу.', 'Коснитесь «{apply}», а затем «{fertig}».'] },
        { titel: 'Упорядочить плитки в теме', steps: ['Коснитесь темы в списке.', '{swapTiles} {dragTiles}', 'Переключателем вы скрываете плитку. Чтобы убрать её, коснитесь плитки, а затем «{removeTile}».', 'Коснитесь «{apply}», а затем «{fertig}».'] },
        { titel: '{sets}', saetze: ['Шаблон содержит подготовленный выбор для раздела «{myTopics}».'] },
        { steps: ['Коснитесь «{chooseSet}», а затем шаблона. Вы вернётесь к своему списку.', 'Измените выбор под себя. «{undo}» отменяет шаблон.', 'Только «{fertig}» сохраняет новый выбор.'], saetze: ['Ваш порядок, свои темы и свои плитки остаются.'] },
      ],
      hilfeSchreiben: [
        { steps: ['Коснитесь «{schreiben}» внизу.', 'Напишите, что хотите сказать.', 'Коснитесь «{showSpeak}». Приложение покажет текст крупно и озвучит его.'], saetze: ['«{largeKeys}» показывает большие буквы вместо обычной клавиатуры.', 'Рядом с полем есть кнопка «{dictate}»? Тогда можно говорить, а не писать. Ваше устройство запишет слова.', 'Не хватает слова? Коснитесь «{wort}».'] },
        { titel: 'Изменить текст', saetze: ['«{leeren}» очищает поле. Если это вышло случайно, коснитесь «{undo}».'] },
        { titel: 'Текст с фото', saetze: ['Текст на вывеске или листке? Многие смартфоны умеют копировать текст с фото. Затем вставьте его в текстовое поле.'] },
      ],
      hilfeZeichnen: [
        { steps: ['Коснитесь «{zeichnen}» внизу.', 'Рисуйте или пишите пальцем на поле.', 'Покажите рисунок собеседнику.'], saetze: ['Рисунок останется, даже если вы закроете страницу. Рисунок сохранён только на этом устройстве.'] },
        { titel: '{photo}', saetze: ['С помощью «{photo}» вы можете рисовать и на своём фото. Так вы можете показать, какой предмет или какое место вы имеете в виду.', 'На компьютере можно также вставить скопированную картинку: Ctrl + V, а на Mac Cmd + V.'] },
        { titel: 'Изменить рисунок', saetze: ['«{undo}» убирает последнюю линию.', '«{restart}» даёт пустое поле. Если это вышло случайно, коснитесь «{undo}».'] },
      ],
      hilfeKarte: [
        { saetze: ['Карточка афазии объясняет другим, что у вас афазия.'] },
        { steps: ['На главной странице коснитесь вверху «{card}».', 'Покажите экран.'] },
        { titel: 'Изменить, распечатать или сохранить карточку', steps: ['Коснитесь шестерёнки «{settings}» внизу, затем «{mineCard}».', 'Чтобы изменить карточку, коснитесь «{editCard}». Чтобы сохранить её, поделиться ею или распечатать, коснитесь «{saveShare}».'], saetze: ['Имя, контактное лицо и номер телефона необязательны. Они есть на картинке и распечатке, только если вы это выберете.', 'Указывайте только то, что могут видеть другие.'] },
        { titel: 'Выбрать и упорядочить фразы', saetze: ['В разделе «{editCard}» вы включаете или выключаете фразы.', '{swapStatements} {dragStatements}', 'Каждая фраза остаётся в своей группе. Выбор и порядок сохраняются сразу.'] },
      ],
      angehoerige: [
        { titel: 'Настройте вместе', saetze: ['Вместе выберите темы, слова и предложения, важные в повседневной жизни.', 'Используйте личные фото, например людей, мест или вещей.', 'Для своих плиток можно вместе записать голос.', 'Поставьте плитки, которые часто нужны, туда, где их легко достать.', 'Вместе попробуйте, какой размер плиток и какой голос подходят.'] },
        { titel: 'В разговоре', saetze: ['Дайте человеку время.', 'Задавайте по одному вопросу.', 'Говорите короткими, естественными предложениями.', 'Записывайте важные слова, например два или три на выбор.', 'Пусть человек сам решает, что показать или сказать.', 'Письмо, рисунок, фото или жест тоже могут помочь понять друг друга.'] },
        { titel: 'Выбирайте вместе', saetze: ['Спросите, о чём человек хочет поговорить. Дайте ему время.', 'Если показывать трудно, сначала договоритесь о знаке для «да» и «нет». Затем показывайте на картинки по очереди.', 'Уточните, правильно ли вы поняли. Примите и другой ответ.', 'Если ничего не подходит, вместе напишите или нарисуйте, что имеется в виду.', 'Перед приёмом вместе откройте тему «{doctor}». Проверьте, удаётся ли найти нужные фразы.'] },
        { titel: '{giveTiles}', saetze: ['Плитки можно подготовить и на своём телефоне. В разделе «{myData}» есть «{giveTiles}». На другом устройстве человек сам выбирает, какие из них хочет получить.'] },
        { titel: 'Сделать использование проще', saetze: ['У смартфонов есть свои вспомогательные функции: например, крупный текст, чтение вслух или управление кнопкой. Они находятся в настройках устройства, в разделе «Универсальный доступ» или «Специальные возможности».', 'Tap for Words можно пользоваться и с клавиатурой или внешней кнопкой.'] },
        { titel: 'Важно', saetze: ['У каждого человека с афазией свои возможности и потребности.', 'Вместе настройте приложение под эти потребности.', 'Tap for Words помогает в повседневном общении. Приложение не заменяет занятий с логопедом.'] },
      ],
    },
  },
  zh: {
    nav: { hilfe: '帮助', kacheln: '用图卡沟通', schreiben: '写字', zeichnen: '画画', wort: '找词', karte: '我的失语症卡片', ton: '没有声音？', install: '安装应用', angehoerige: '给家人' },
    beschreibung: 'Tap for Words 的帮助：图卡、主题、写字、找词、失语症卡片和声音。',
    wort: {
      intro: '您描述一个词，{anbieter} 会在另一个窗口打开，并给出一些词。',
      so: '怎么用',
      steps: ['点“{schreiben}”，然后点“{wort}”。', '描述您要找的词。', '点“{wordButton}”。', '{anbieter} 会给出合适的词。'],
      ruecklinks: ['如果词显示为链接，可以点它。', 'Tap for Words 会打开并显示这个词。', '可以读出来，或存成图卡。'],
      important: '请注意',
      notices: ['这需要网络。', '点“{wordButton}”时，您的描述会发送到 {anbieter}。', '描述也可能留在浏览器历史记录里。', '不要写姓名、地址或健康信息。', '建议的词可能不对。', '{anbieter} 可能会要求登录或接受 Cookie。', '不用这个服务，也能使用 Tap for Words 的所有其他功能。'],
    },
    ton: { notices: ['检查设备的音量。', '检查是否连着耳机或其他音频设备。', '点下面的“{testen}”。', '还是没有声音？点“{moreVoices}”，换一个声音。'], testen: '试听声音' },
    install: {
      intro: ['可以从主屏幕的图标打开 Tap for Words。', '这样更容易找到应用。'],
      iphone: ['用 Safari 打开 Tap for Words。', '点“共享”。新款 iPhone 上请先点三个点。', '选“添加到主屏幕”。', '点“添加”。'],
      android: ['用浏览器打开 Tap for Words。', '打开浏览器菜单。', '选“安装应用”或“添加到主屏幕”。'],
      fertig: 'Tap for Words 已经安装。',
      symbol: '在很多安卓设备上还有更快的方法：长按 Tap for Words 的图标，就可以直接打开“{card}”或“{zeichnen}”等。',
    },
    topics: {
      hilfeKacheln: [
        { saetze: ['点一张图卡。应用会大字显示，并读出文字。', '可以再读一遍。可以把屏幕给别人看。', '图卡下面的“上一页”和“下一页”会打开其他页面。'] },
        { titel: '{boards}', steps: ['点上方的“{boards}”。', '例如选择“{hospital}”。', '点一张图片。应用会大字显示句子，并读出来。', '要回到首页，先点“{boards}”，再点“{back}”。'], saetze: ['您自己的图卡会保留。', '点“{toHome}”，这张图卡也会出现在您的首页。'] },
        { titel: '{printBoard}', steps: ['在设置里点“{printBoard}”。', '选择“{printMine}”，或选一张现成的沟通板。', '打印沟通板。'], saetze: ['每个 PDF 上都有二维码，用手机扫一扫就能打开对应的沟通板。'] },
      ],
      hilfeEigene: [
        { titel: '制作自己的图卡', steps: ['点下方的齿轮“{settings}”，然后点“{myHome}”。', '点“{neu}”。', '写一个词或一句话。也可以选一张照片。', '点“{speichern}”。'], saetze: ['点“{aufnehmen}”，您或家人可以自己录音。'] },
        { titel: '{imageAdd}', saetze: ['可以用自己的照片，也可以用应用里的图片。', '照片也可以不配文字，直接存成图卡。', '在电脑上，也可以粘贴复制好的图片：按 Ctrl + V，Mac 上按 Cmd + V。'] },
        { titel: '修改或删除图卡', steps: ['在首页上点这张图卡。', '点上方的“{edit}”。', '修改文字或图片。', '点“{speichern}”。'], saetze: ['自己的图卡也可以在那里删除。应用自带的图卡可以隐藏。', '隐藏的图卡可以在“{myHome}”里找回。', '“{homeReset}”会让首页重新显示最初的六张图卡。您自己的图卡会保留。'] },
        { titel: '排列图卡', saetze: ['{swapTiles}{dragTiles}', '在“{perPage}”下选择图卡大小。', '顺序不会自己改变。'] },
        { titel: '保存修改', saetze: ['“{fertig}”会保存顺序和大小。新图卡会立即保存。', '“{undo}”会撤回上一次修改。'] },
        { titel: '{myData}', saetze: ['您的图卡只留在这台设备上。备份和恢复在设置里的“{myData}”。'] },
      ],
      hilfeThemen: [
        { titel: '选择和排列主题', steps: ['点下方的齿轮“{settings}”，然后点“{myTopics}”。', '用开关显示或隐藏一个主题。', '{swapTopics}{dragTopics}', '点“{fertig}”保存修改。'], saetze: ['显示的主题在首页的“{boards}”里。', '“{undo}”会撤回上一次修改。', '顺序不会自己改变。隐藏的主题会保留原来的位置。'] },
        { titel: '创建自己的主题', steps: ['点“{newTopic}”。', '写一个名称，选一张图片。', '点“{addTiles}”。选好图卡，再点下方确认。', '点“{apply}”，然后点“{fertig}”。'] },
        { titel: '排列主题里的图卡', steps: ['在列表中点一个主题。', '{swapTiles}{dragTiles}', '用开关隐藏图卡。要移除，请点这张图卡，再点“{removeTile}”。', '点“{apply}”，然后点“{fertig}”。'] },
        { titel: '{sets}', saetze: ['模板是为“{myTopics}”准备好的一组主题。'] },
        { steps: ['点“{chooseSet}”，再点一个模板。您会回到自己的列表。', '调整选择。点“{undo}”可以撤回模板。', '点“{fertig}”之后，新的选择才会保存。'], saetze: ['您的顺序、自己的主题和自己的图卡都会保留。'] },
      ],
      hilfeSchreiben: [
        { steps: ['点下面的“{schreiben}”。', '写下您想说的话。', '点“{showSpeak}”。应用会把文字放大显示并读出来。'], saetze: ['用设备的键盘输入，拼音或手写都可以。', '输入框旁边有“{dictate}”吗？您也可以说话，不用打字。设备会把您的话写下来。', '想不起某个词？点“{wort}”。'] },
        { titel: '修改文字', saetze: ['“{leeren}”会清空文字。如果点错了，请点“{undo}”。'] },
        { titel: '照片中的文字', saetze: ['文字在牌子或纸条上？很多手机可以从照片里复制文字，然后粘贴到输入框里。'] },
      ],
      hilfeZeichnen: [
        { steps: ['点下面的“{zeichnen}”。', '用手指在画板上画或写。', '把画给对方看。'], saetze: ['离开这一页后，画还在。画只保存在这台设备上。'] },
        { titel: '{photo}', saetze: ['点“{photo}”，您也可以在自己的照片上画。这样可以指出您说的是哪个东西或哪个地方。', '在电脑上，也可以粘贴复制好的图片：按 Ctrl + V，Mac 上按 Cmd + V。'] },
        { titel: '修改图画', saetze: ['“{undo}”会去掉最后一笔。', '“{restart}”会给您一块空白画板。如果点错了，请点“{undo}”。'] },
      ],
      hilfeKarte: [
        { saetze: ['失语症卡片告诉别人您有失语症。'] },
        { steps: ['在首页上方点“{card}”。', '把屏幕给别人看。'] },
        { titel: '修改、打印或保存卡片', steps: ['点下方的齿轮“{settings}”，然后点“{mineCard}”。', '要修改，请点“{editCard}”。要保存、分享或打印，请点“{saveShare}”。'], saetze: ['姓名、联系人和电话号码都可以不填。只有您选择显示时，它们才会出现在图片和打印件上。', '只写可以让别人看到的内容。'] },
        { titel: '选择和排列句子', saetze: ['在“{editCard}”里打开或关闭句子。', '{swapStatements}{dragStatements}', '每句话都留在自己的组里。选择和顺序会立即保存。'] },
      ],
      angehoerige: [
        { titel: '一起设置', saetze: ['一起选出日常生活中重要的主题、词和句子。', '使用自己的照片，例如家人、地方或物品。', '可以一起为自己的图卡录音。', '把常用的图卡放在容易点到的地方。', '一起试试哪种图卡大小和声音合适。'] },
        { titel: '说话的时候', saetze: ['给对方时间。', '一次只问一个问题。', '请用简短、自然的句子说话。', '把重要的词写下来，例如写两三个词让对方选。', '让对方自己决定想给您看什么、说什么。', '写字、画画、照片或手势也能帮助沟通。'] },
        { titel: '一起选择', saetze: ['问问对方想谈什么，给对方时间。', '如果指图有困难，先约定表示“是”和“不是”的动作，然后逐张指图片。', '确认自己有没有理解对，也允许对方给出别的回答。', '如果都不合适，就一起写出来或画出来。', '看医生之前，一起打开“{doctor}”主题，试试能不能找到合适的句子。'] },
        { titel: '{giveTiles}', saetze: ['也可以在您自己的手机上准备图卡。在“{myData}”里有“{giveTiles}”。在另一台设备上，由本人选择想要哪些。'] },
        { titel: '让操作更轻松', saetze: ['手机自带辅助功能，例如放大文字、朗读屏幕或用外接开关控制。可以在设备的设置里找到，名称是“辅助功能”或“无障碍”。', 'Tap for Words 也可以用键盘或外接开关操作。'] },
        { titel: '请注意', saetze: ['每位失语症人士的能力和需要都不一样。', '请一起按这些需要设置应用。', 'Tap for Words 帮助日常沟通，不能代替言语治疗。'] },
      ],
    },
  },
};

function fill<T>(value: T, values: Record<string, string>): T {
  if (typeof value === 'string') return fillProvider(value.replace(/\{(\w+)\}/g, (whole, name: string) => values[name] ?? whole)) as T;
  if (Array.isArray(value)) return value.filter((w) => WORD_FIND_ACTIVE || typeof w !== 'string' || !w.includes('{wort}')).map((w) => fill(w, values)) as T;
  return Object.fromEntries(Object.entries(value as object).map(([k, w]) => [k, fill(w, values)])) as T;
}

export function helpTexts(language: Language): HelpTexts {
  const f = appContent(language);
  const z = DRAW_TEXTS[language];
  const b = BOARD_TEXTS[language];
  const o = TOPIC_TEXTS[language];
  const { tiles, topics, statements } = SORT_TEXTS[language];
  return fill(RAW[language], {
    boards: b.boards,
    back: f.frame.zurueck,
    hospital: b.names.hospital.name,
    doctor: b.names.doctor.name,
    neu: f.myPage.add,
    speichern: f.client.speichern,
    aufnehmen: RECORDING_TEXTS[language].add,
    settings: f.tabs.hilfe,
    fertig: f.client.fertig,
    schreiben: z.schreiben,
    zeichnen: z.zeichnen,
    leeren: z.leeren,
    restart: z.restart,
    photo: z.photo,
    undo: f.myPage.undo,
    myHome: TERMS[language].myHome,
    myTopics: TERMS[language].myTopics,
    newTopic: o.newTopic,
    addTiles: o.addTiles,
    removeTile: o.remove,
    apply: o.apply,
    sets: o.sets,
    chooseSet: o.chooseSet,
    swapTiles: tiles[0],
    dragTiles: tiles[1],
    swapTopics: topics[0],
    dragTopics: topics[1],
    swapStatements: statements[0],
    dragStatements: statements[1],
    myData: DATA_TEXTS[language].titel,
    giveTiles: TILE_SHARE_TEXTS[language].give,
    card: f.boardPage.cardShort,
    printBoard: SETTINGS_TEXTS[language].printBoards,
    imageAdd: f.myPage.imageAdd,
    perPage: f.boardTools.perPage,
    largeKeys: f.writePage.largeKeys,
    dictate: DICTATION_TEXTS[language].dictate,
    wort: f.writePage.wortFinden.titel,
    wordButton: fillProvider(f.writePage.wortFinden.knopf),
    mineCard: f.cardPage.heading,
    editCard: f.cardPage.editTitle,
    saveShare: CARD_TEXTS[language].saveShare,
    edit: f.myPage.listenEdit,
    printMine: TERMS[language].printHome,
    toHome: HOME_TEXTS[language].add,
    homeReset: HOME_TEXTS[language].resetHome,
    showSpeak: f.client.showAndSpeak,
    testen: RAW[language].ton.testen,
    moreVoices: f.helpPage.moreVoices,
  });
}
