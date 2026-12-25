/**
 * Texts of the help area (Settings > Help). German is the reference for content.
 * Placeholders in curly braces are labels of the app: this way a button is never called differently in the help than on screen.
 */
import type { Language } from './bases';
import { appContent } from './app';
import { fillProvider } from './find-word';
import { BOARD_TEXTS } from './board-texts';
import { DRAW_TEXTS } from './draw-texts';
import { DATA_TEXTS } from './data-texts';
import { RECORDING_TEXTS } from './recording-texts';
import { TILE_SHARE_TEXTS } from './tile-share-texts';

export interface HelpTexts {
  nav: Record<'hilfe' | 'kacheln' | 'eigene' | 'anordnen' | 'schreiben' | 'zeichnen' | 'wort' | 'karte' | 'ton' | 'install' | 'angehoerige', string>;
  beschreibung: string;
  kacheln: string[];
  tafeln: { titel: string; steps: string[]; after: string[] };
  eigene: { steps: string[]; after: string[] };
  anordnen: string[];
  schreiben: string[];
  zeichnen: string[];
  karte: string[];
  wort: { so: string; steps: string[]; ruecklinks: string[]; important: string; notices: string[] };
  ton: { notices: string[]; testen: string };
  install: { intro: string[]; iphone: string[]; android: string[]; fertig: string; symbol: string };
  angehoerige: { titel: string; paragraphs: string[] }[];
}

const RAW: Record<Language, HelpTexts> = {
  de: {
    nav: { hilfe: 'Hilfe', kacheln: 'Mit Kacheln sprechen', eigene: 'Eigene Kacheln erstellen', anordnen: 'Kacheln anpassen', schreiben: 'Schreiben', zeichnen: 'Zeichnen', wort: 'Ein Wort finden', karte: 'Meine Aphasiekarte', ton: 'Kein Ton?', install: 'App installieren', angehoerige: 'Für Angehörige' },
    beschreibung: 'Hilfe zu Tap for Words: Kacheln, Text schreiben, Wörter finden, Aphasiekarte und Ton.',
    kacheln: ['Tippen Sie auf eine Kachel.', 'Die App zeigt den Inhalt groß an und liest den Text vor.', 'Sie können den Text noch einmal vorlesen lassen.', 'Sie können den Bildschirm auch jemandem zeigen.', 'Mit „Zurück“ und „Weiter“ unter den Kacheln wechseln Sie zwischen den Seiten.'],
    tafeln: { titel: 'Eine andere Tafel öffnen', steps: ['Tippen Sie oben auf „{boards}“.', 'Wählen Sie zum Beispiel „{hospital}“.', 'Tippen Sie auf ein Bild. Die App zeigt den Satz groß und liest ihn vor.', 'Zurück zu Ihrer eigenen Tafel kommen Sie über „{boards}“ und dann „{back}“.'], after: ['Ihre eigenen Kacheln bleiben erhalten.', 'Zum Ausdrucken tippen Sie in den Einstellungen auf „{printBoard}“. Dort finden Sie „{boardPdfs}“. Wählen Sie die gewünschte Tafel. Sie können das PDF speichern oder ausdrucken.', 'Auf jedem PDF steht ein QR-Code. Er öffnet die passende Tafel auf dem Smartphone.'] },
    eigene: {
      steps: ['Tippen Sie unten auf das Zahnrad „{settings}“ und dann auf „{mineTiles}“.', 'Tippen Sie auf „{neu}“.', 'Schreiben Sie ein Wort oder einen Satz. Sie können auch ein Foto auswählen.', 'Tippen Sie auf „{speichern}“.'],
      after: ['Sie können eigene Fotos oder die Bilder der App verwenden.', 'Ein Foto kann auch ohne Text als Kachel gespeichert werden.', 'Mit „{aufnehmen}“ können Sie oder ein vertrauter Mensch den Text selbst sprechen.', 'Ihre eigenen Kacheln bleiben auf diesem Gerät. In den Einstellungen unter „{myData}“ können Sie sie sichern und wiederherstellen.', 'Am Computer können Sie ein kopiertes Bild auch einfügen: mit Strg + V, am Mac mit Cmd + V.'],
    },
    anordnen: ['Sie können Ihre Kacheln von jeder Seite aus anpassen.', 'Tippen Sie unten auf das Zahnrad „{settings}“.', 'Tippen Sie dann ganz oben auf „{mineTiles}“.', 'Sie können Kacheln verschieben und wählen, wie groß sie sind.', 'Legen Sie häufig benötigte Kacheln an gut erreichbare Stellen.', 'Tippen Sie auf „{fertig}“, um Ihre Änderungen zu speichern.', 'Zum Ausdrucken tippen Sie in den Einstellungen auf „{printBoard}“.'],
    schreiben: ['Tippen Sie unten auf „{schreiben}“.', 'Schreiben Sie, was Sie sagen möchten.', 'Sie können den Text vorlesen lassen oder jemandem zeigen.', '„{largeKeys}“ zeigt große Buchstaben statt der normalen Tastatur.', '„{leeren}“ macht das Feld leer. Haben Sie aus Versehen geleert, tippen Sie auf „{undo}“.', 'Steht der Text auf einem Schild oder Zettel? Viele Smartphones können Text aus einem Foto kopieren. Fügen Sie ihn dann in das Textfeld ein.'],
    zeichnen: ['Tippen Sie unten auf „{zeichnen}“.', 'Zeichnen oder schreiben Sie mit dem Finger auf die Fläche.', 'Zeigen Sie die Zeichnung Ihrem Gegenüber.', 'Mit „{photo}“ können Sie auch auf einem eigenen Foto zeichnen. So können Sie zeigen, welchen Gegenstand oder welche Stelle Sie meinen.', '„{undo}“ entfernt den letzten Strich.', '„{restart}“ gibt Ihnen eine leere Fläche. War das ein Versehen, tippen Sie auf „{undo}“.', 'Die Zeichnung bleibt, auch wenn Sie die Seite verlassen.', 'Die Zeichnung wird nur auf diesem Gerät gespeichert.', 'Am Computer können Sie ein kopiertes Bild auch einfügen: mit Strg + V, am Mac mit Cmd + V.'],
    karte: ['Die Aphasiekarte erklärt anderen Menschen, dass Sie Aphasie haben.', 'Sie können die Karte auf Ihrem Bildschirm zeigen.', 'Mit „{bearbeiten}“ können Sie Ihre persönlichen Angaben ergänzen.', 'Sie können die Karte auch ausdrucken („{drucken}“) oder als Bild speichern („{lockScreen}“).', 'Tragen Sie nur Informationen ein, die Sie anderen Menschen zeigen möchten.'],
    wort: {
      so: 'So geht es',
      steps: ['Tippen Sie auf „{schreiben}“, dann auf „{wort}“.', 'Beschreiben Sie das Wort, das Sie suchen.', 'Tippen Sie auf „{wordButton}“.', '{anbieter} schlägt Ihnen passende Wörter vor.'],
      ruecklinks: ['Wenn ein Wort als Link angezeigt wird, können Sie darauf tippen.', 'Tap for Words öffnet sich dann mit diesem Wort.', 'Sie können es vorlesen lassen oder als Kachel speichern.'],
      important: 'Wichtig',
      notices: ['Sie brauchen dafür Internet.', 'Ihre Beschreibung wird an {anbieter} gesendet, wenn Sie auf „{wordButton}“ tippen.', 'Sie kann auch im Browserverlauf erscheinen.', 'Geben Sie keine Namen, Adressen oder Gesundheitsdaten ein.', 'Die Vorschläge können falsch sein.', '{anbieter} kann eine Anmeldung oder die Zustimmung zu Cookies verlangen.', 'Alle anderen Funktionen von Tap for Words können Sie auch ohne diesen KI-Dienst nutzen.'],
    },
    ton: { notices: ['Prüfen Sie die Lautstärke Ihres Geräts.', 'Prüfen Sie, ob Kopfhörer oder ein anderes Audiogerät verbunden sind.', 'Öffnen Sie in den Einstellungen den Bereich „{stimme}“.', 'Wählen Sie eine andere Stimme und probieren Sie es erneut.'], testen: 'Stimme testen' },
    install: {
      intro: ['Sie können Tap for Words direkt über ein Symbol auf Ihrem Startbildschirm öffnen.', 'So finden Sie die App schneller wieder.'],
      iphone: ['Öffnen Sie Tap for Words in Safari.', 'Tippen Sie auf „Teilen“. Bei neueren iPhones zuerst auf die drei Punkte.', 'Wählen Sie „Zum Home-Bildschirm“.', 'Tippen Sie auf „Hinzufügen“.'],
      android: ['Öffnen Sie Tap for Words in Ihrem Browser.', 'Öffnen Sie das Browser-Menü.', 'Wählen Sie „App installieren“ oder „Zum Startbildschirm hinzufügen“.'],
      fertig: 'Tap for Words ist bereits installiert.',
      symbol: 'Auf vielen Android-Geräten geht es noch schneller: Halten Sie das Symbol von Tap for Words gedrückt. Dann können Sie zum Beispiel „{card}“ oder „{zeichnen}“ direkt öffnen.',
    },
    angehoerige: [
      { titel: 'Gemeinsam einrichten', paragraphs: ['Wählen Sie gemeinsam Wörter und Sätze aus, die im Alltag wichtig sind.', 'Verwenden Sie persönliche Fotos, zum Beispiel von Menschen, Orten oder Gegenständen.', 'Sie können auch gemeinsam Sprachaufnahmen für persönliche Kacheln erstellen.', 'Legen Sie häufig benötigte Kacheln an gut erreichbare Stellen.', 'Probieren Sie gemeinsam aus, welche Kachelgröße und welche Stimme angenehm sind.', 'Sie können Kacheln auch auf Ihrem eigenen Handy vorbereiten. Unter „{myData}“ finden Sie „{giveTiles}“. Auf dem anderen Gerät wählt die Person aus, was sie davon haben möchte.'] },
      { titel: 'Bedienung erleichtern', paragraphs: ['Smartphones haben eigene Bedienungshilfen, zum Beispiel größere Schrift, Vorlesen oder die Steuerung mit einem Schalter. Sie finden sie in den Einstellungen des Geräts unter „Bedienungshilfen“.', 'Tap for Words lässt sich auch mit einer Tastatur oder einem externen Schalter bedienen.'] },
      { titel: 'Im Gespräch', paragraphs: ['Geben Sie der Person Zeit.', 'Stellen Sie eine Frage nach der anderen.', 'Sprechen Sie in kurzen, natürlichen Sätzen.', 'Schreiben Sie wichtige Wörter auf, zum Beispiel zwei oder drei zur Auswahl.', 'Lassen Sie die Person selbst entscheiden, was sie zeigen oder sagen möchte.', 'Auch Schreiben, Zeichnen, ein Foto oder eine Geste können helfen, sich zu verständigen.'] },
      { titel: 'Gemeinsam auswählen', paragraphs: ['Fragen Sie, worüber die Person sprechen möchte. Geben Sie ihr Zeit.', 'Wenn das Zeigen schwerfällt, vereinbaren Sie zuerst ein Zeichen für Ja und Nein. Zeigen Sie dann nacheinander auf die Bilder.', 'Fragen Sie nach, ob Sie die Aussage richtig verstanden haben. Lassen Sie auch eine andere Antwort zu.', 'Wenn nichts passt, schreiben oder zeichnen Sie gemeinsam, was gemeint ist.', 'Öffnen Sie vor einem Termin gemeinsam die Tafel „{doctor}“. Probieren Sie aus, ob die passenden Aussagen zu finden sind.'] },
      { titel: 'Wichtig', paragraphs: ['Jeder Mensch mit Aphasie hat unterschiedliche Fähigkeiten und Bedürfnisse.', 'Passen Sie die App gemeinsam an diese Bedürfnisse an.', 'Tap for Words unterstützt die Kommunikation im Alltag. Die App ersetzt keine Sprachtherapie.'] },
    ],
  },
  en: {
    nav: { hilfe: 'Help', kacheln: 'Communicate with tiles', eigene: 'Create your own tiles', anordnen: 'Adjust tiles', schreiben: 'Write', zeichnen: 'Draw', wort: 'Find a word', karte: 'My aphasia card', ton: 'No sound?', install: 'Install the app', angehoerige: 'For family and friends' },
    beschreibung: 'Help for Tap for Words: tiles, writing text, finding words, aphasia card and sound.',
    kacheln: ['Tap a tile.', 'The app shows it large and reads the text aloud.', 'You can have the text read again.', 'You can also show the screen to someone.', 'Use “Previous” and “Next” below the tiles to move between your pages.'],
    tafeln: { titel: 'Open another board', steps: ['Tap “{boards}” at the top.', 'Choose “{hospital}”, for example.', 'Tap a picture. The app shows the sentence large and reads it aloud.', 'To return to your own board, tap “{boards}” and then “{back}”.'], after: ['Your own tiles stay as they are.', 'To print, tap “{printBoard}” in the settings. There you will find “{boardPdfs}”. Choose the board you want. You can save or print the PDF.', 'Every PDF has a QR code. It opens the matching board on a smartphone.'] },
    eigene: {
      steps: ['Tap the gear “{settings}” at the bottom, then tap “{mineTiles}”.', 'Tap “{neu}”.', 'Write a word or a sentence. You can also choose a photo.', 'Tap “{speichern}”.'],
      after: ['You can use your own photos or the pictures in the app.', 'A photo can also be saved as a tile without any text.', 'With “{aufnehmen}”, you or someone close to you can speak the text yourselves.', 'Your own tiles stay on this device. You can back them up and restore them in the settings under “{myData}”.', 'On a computer, you can also paste a copied picture: with Ctrl + V, or Cmd + V on a Mac.'],
    },
    anordnen: ['You can adjust your tiles from any page.', 'Tap the gear “{settings}” at the bottom.', 'Then tap “{mineTiles}” at the very top.', 'You can move tiles and choose how large they are.', 'Put the tiles you use often where they are easy to reach.', 'Tap “{fertig}” to save your changes.', 'To print your tiles, tap “{printBoard}” in the settings.'],
    schreiben: ['Tap “{schreiben}” at the bottom.', 'Write what you want to say.', 'You can have the text read aloud or show it to someone.', '“{largeKeys}” shows large letters instead of the standard keyboard.', '“{leeren}” empties the field. If you cleared it by mistake, tap “{undo}”.', 'Is the text on a sign or a note? Many smartphones can copy text from a photo. Then paste it into the text field.'],
    zeichnen: ['Tap “{zeichnen}” at the bottom.', 'Draw or write with your finger on the area.', 'Show the drawing to the other person.', 'With “{photo}”, you can also draw on a photo of your own. This way you can show which object or which spot you mean.', '“{undo}” removes the last line.', '“{restart}” gives you an empty area. If you did this by mistake, tap “{undo}”.', 'The drawing stays, even when you leave the page.', 'The drawing is saved only on this device.', 'On a computer, you can also paste a copied picture: with Ctrl + V, or Cmd + V on a Mac.'],
    karte: ['The aphasia card tells other people that you have aphasia.', 'You can show the card on your screen.', 'With “{bearbeiten}” you can add your personal details.', 'You can also print the card (“{drucken}”) or save it as a picture (“{lockScreen}”).', 'Only enter information that you want other people to see.'],
    wort: {
      so: 'How it works',
      steps: ['Tap “{schreiben}”, then “{wort}”.', 'Describe the word you are looking for.', 'Tap “{wordButton}”.', '{anbieter} suggests matching words.'],
      ruecklinks: ['If a word is shown as a link, you can tap it.', 'Tap for Words then opens with that word.', 'You can have it read aloud or save it as a tile.'],
      important: 'Important',
      notices: ['You need the internet for this.', 'Your description is sent to {anbieter} when you tap “{wordButton}”.', 'It may also appear in your browser history.', 'Do not enter names, addresses or health information.', 'The suggestions can be wrong.', '{anbieter} may ask you to sign in or accept cookies.', 'You can use all other features of Tap for Words without this AI service.'],
    },
    ton: { notices: ['Check the volume of your device.', 'Check whether headphones or another audio device are connected.', 'Open “{stimme}” in the settings.', 'Choose another voice and try again.'], testen: 'Test voice' },
    install: {
      intro: ['You can open Tap for Words with an icon on your Home Screen.', 'This way you find the app faster.'],
      iphone: ['Open Tap for Words in Safari.', 'Tap “Share”. On newer iPhones tap the three dots first.', 'Choose “Add to Home Screen”.', 'Tap “Add”.'],
      android: ['Open Tap for Words in your browser.', 'Open the browser menu.', 'Choose “Install app” or “Add to Home screen”.'],
      fertig: 'Tap for Words is already installed.',
      symbol: 'On many Android devices there is an even quicker way: press and hold the Tap for Words icon. You can then open “{card}” or “{zeichnen}” directly, for example.',
    },
    angehoerige: [
      { titel: 'Set it up together', paragraphs: ['Choose together words and sentences that matter in daily life.', 'Use personal photos, for example of people, places or objects.', 'You can also make voice recordings for personal tiles together.', 'Put the tiles that are used often where they are easy to reach.', 'Try out together which tile size and which voice feel right.', 'You can also prepare tiles on your own phone. Under “{myData}” you will find “{giveTiles}”. On the other device, the person chooses which ones they want.'] },
      { titel: 'Making it easier to use', paragraphs: ['Smartphones have their own accessibility features, such as larger text, reading aloud or control with a switch. You can find them in the settings of the device under “Accessibility”.', 'Tap for Words can also be used with a keyboard or an external switch.'] },
      { titel: 'In conversation', paragraphs: ['Give the person time.', 'Ask one question at a time.', 'Speak in short, natural sentences.', 'Write down key words, for example two or three to choose from.', 'Let the person decide what to show or say.', 'Writing, drawing, a photo or a gesture can also help you understand each other.'] },
      { titel: 'Choosing together', paragraphs: ['Ask what the person would like to talk about. Give them time.', 'If pointing is difficult, first agree on a sign for yes and no. Then point to the pictures one after another.', 'Check whether you have understood correctly. Allow for a different answer too.', 'If nothing fits, write or draw together what is meant.', 'Before an appointment, open the board “{doctor}” together. Try out whether you can find the right sentences.'] },
      { titel: 'Important', paragraphs: ['Every person with aphasia has different abilities and needs.', 'Adapt the app to these needs together.', 'Tap for Words supports everyday communication. The app does not replace speech therapy.'] },
    ],
  },
  fr: {
    nav: { hilfe: 'Aide', kacheln: 'Communiquer avec les cases', eigene: 'Créer ses propres cases', anordnen: 'Adapter les cases', schreiben: 'Écrire', zeichnen: 'Dessiner', wort: 'Trouver un mot', karte: 'Ma carte d’aphasie', ton: 'Pas de son ?', install: 'Installer l’app', angehoerige: 'Pour les proches' },
    beschreibung: 'Aide pour Tap for Words : les cases, écrire un texte, trouver un mot, la carte d’aphasie et le son.',
    kacheln: ['Touchez une case.', 'L’application l’affiche en grand et lit le texte.', 'Vous pouvez faire relire le texte.', 'Vous pouvez aussi montrer l’écran à quelqu’un.', 'Avec « Précédent » et « Suivant » sous les cases, vous changez de page.'],
    tafeln: { titel: 'Ouvrir un autre tableau', steps: ['Touchez « {boards} » en haut.', 'Choisissez par exemple « {hospital} ».', 'Touchez une image. L’application affiche la phrase en grand et la lit.', 'Pour revenir à votre propre tableau, touchez « {boards} », puis « {back} ».'], after: ['Vos propres cases sont conservées.', 'Pour imprimer, touchez « {printBoard} » dans les réglages. Vous y trouvez « {boardPdfs} ». Choisissez un tableau. Vous pouvez enregistrer ou imprimer le PDF.', 'Chaque PDF contient un code QR. Il ouvre le tableau correspondant sur un smartphone.'] },
    eigene: {
      steps: ['Touchez la roue dentée « {settings} » en bas, puis « {mineTiles} ».', 'Touchez « {neu} ».', 'Écrivez un mot ou une phrase. Vous pouvez aussi choisir une photo.', 'Touchez « {speichern} ».'],
      after: ['Vous pouvez utiliser vos photos ou les images de l’application.', 'Une photo sans texte peut aussi être une case.', 'Avec « {aufnehmen} », vous ou un proche pouvez enregistrer le texte de votre propre voix.', 'Vos propres cases restent sur cet appareil. Vous pouvez les sauvegarder et les restaurer dans les réglages, sous « {myData} ».', 'Sur un ordinateur, vous pouvez aussi coller une image copiée : avec Ctrl + V, ou Cmd + V sur un Mac.'],
    },
    anordnen: ['Vous pouvez adapter vos cases depuis chaque page.', 'Touchez la roue dentée « {settings} » en bas.', 'Touchez ensuite « {mineTiles} » tout en haut.', 'Vous pouvez déplacer les cases et choisir leur taille.', 'Placez les cases utiles là où elles sont faciles à toucher.', 'Touchez « {fertig} » pour enregistrer vos changements.', 'Pour imprimer vos cases, touchez « {printBoard} » dans les réglages.'],
    schreiben: ['Touchez « {schreiben} » en bas.', 'Écrivez ce que vous voulez dire.', 'Vous pouvez faire lire le texte ou le montrer à quelqu’un.', '« {largeKeys} » affiche de grandes lettres à la place du clavier normal.', '« {leeren} » vide le champ. Si vous l’avez vidé par erreur, touchez « {undo} ».', 'Le texte est sur un panneau ou un papier ? Beaucoup de smartphones peuvent copier le texte d’une photo. Collez-le ensuite dans le champ de texte.'],
    zeichnen: ['Touchez « {zeichnen} » en bas.', 'Dessinez ou écrivez avec le doigt sur la zone.', 'Montrez le dessin à votre interlocuteur.', 'Avec « {photo} », vous pouvez aussi dessiner sur une de vos photos. Vous pouvez ainsi montrer de quel objet ou de quel endroit vous parlez.', '« {undo} » enlève le dernier trait.', '« {restart} » vous donne une zone vide. Si c’était une erreur, touchez « {undo} ».', 'Le dessin reste, même si vous quittez la page.', 'Le dessin est enregistré seulement sur cet appareil.', 'Sur un ordinateur, vous pouvez aussi coller une image copiée : avec Ctrl + V, ou Cmd + V sur un Mac.'],
    karte: ['La carte d’aphasie explique aux autres que vous êtes aphasique.', 'Vous pouvez montrer la carte sur votre écran.', 'Avec « {bearbeiten} », vous pouvez ajouter vos informations.', 'Vous pouvez aussi imprimer la carte (« {drucken} ») ou l’enregistrer en image (« {lockScreen} »).', 'Indiquez seulement les informations que vous voulez montrer.'],
    wort: {
      so: 'Comment faire',
      steps: ['Touchez « {schreiben} », puis « {wort} ».', 'Décrivez le mot que vous cherchez.', 'Touchez « {wordButton} ».', '{anbieter} vous propose des mots.'],
      ruecklinks: ['Si un mot apparaît comme lien, vous pouvez le toucher.', 'Tap for Words s’ouvre alors avec ce mot.', 'Vous pouvez le faire lire ou l’enregistrer comme case.'],
      important: 'Important',
      notices: ['Il vous faut Internet.', 'Votre description est envoyée à {anbieter} quand vous touchez « {wordButton} ».', 'Elle peut aussi apparaître dans l’historique du navigateur.', 'N’écrivez pas de noms, d’adresses ni d’informations de santé.', 'Les propositions peuvent être fausses.', '{anbieter} peut demander une connexion ou l’accord pour les cookies.', 'Toutes les autres fonctions de Tap for Words marchent sans ce service d’IA.'],
    },
    ton: { notices: ['Vérifiez le volume de votre appareil.', 'Vérifiez si un casque ou un autre appareil audio est connecté.', 'Dans les réglages, ouvrez « {stimme} ».', 'Choisissez une autre voix et réessayez.'], testen: 'Tester la voix' },
    install: {
      intro: ['Vous pouvez ouvrir Tap for Words avec une icône sur votre écran d’accueil.', 'Vous retrouvez ainsi l’application plus vite.'],
      iphone: ['Ouvrez Tap for Words dans Safari.', 'Touchez « Partager ». Sur les iPhone récents, touchez d’abord les trois points.', 'Choisissez « Sur l’écran d’accueil ».', 'Touchez « Ajouter ».'],
      android: ['Ouvrez Tap for Words dans votre navigateur.', 'Ouvrez le menu du navigateur.', 'Choisissez « Installer l’application » ou « Ajouter à l’écran d’accueil ».'],
      fertig: 'Tap for Words est déjà installé.',
      symbol: 'Sur beaucoup d’appareils Android, c’est encore plus rapide : gardez le doigt sur l’icône de Tap for Words. Vous pouvez alors ouvrir directement « {card} » ou « {zeichnen} », par exemple.',
    },
    angehoerige: [
      { titel: 'Préparer ensemble', paragraphs: ['Choisissez ensemble les mots et les phrases utiles au quotidien.', 'Utilisez des photos personnelles, par exemple de personnes, de lieux ou d’objets.', 'Vous pouvez aussi enregistrer ensemble des voix pour les cases personnelles.', 'Placez les cases utiles là où elles sont faciles à toucher.', 'Essayez ensemble quelle taille de case et quelle voix conviennent.', 'Vous pouvez aussi préparer des cases sur votre propre téléphone. Sous « {myData} », vous trouvez « {giveTiles} ». Sur l’autre appareil, la personne choisit celles qu’elle veut.'] },
      { titel: 'Faciliter l’utilisation', paragraphs: ['Les smartphones ont leurs propres aides, par exemple un texte plus grand, la lecture à voix haute ou la commande avec un contacteur. Vous les trouvez dans les réglages de l’appareil, sous « Accessibilité ».', 'Tap for Words s’utilise aussi avec un clavier ou un contacteur externe.'] },
      { titel: 'Dans la conversation', paragraphs: ['Laissez du temps à la personne.', 'Posez une seule question à la fois.', 'Parlez avec des phrases courtes et naturelles.', 'Écrivez les mots importants, par exemple deux ou trois mots au choix.', 'Laissez la personne décider ce qu’elle veut montrer ou dire.', 'Écrire, dessiner, une photo ou un geste peuvent aussi aider à se comprendre.'] },
      { titel: 'Choisir ensemble', paragraphs: ['Demandez de quoi la personne veut parler. Laissez-lui du temps.', 'Si montrer est difficile, convenez d’abord d’un signe pour oui et pour non. Montrez ensuite les images l’une après l’autre.', 'Vérifiez si vous avez bien compris. Acceptez aussi une autre réponse.', 'Si rien ne convient, écrivez ou dessinez ensemble ce que la personne veut dire.', 'Avant un rendez-vous, ouvrez ensemble le tableau « {doctor} ». Essayez de trouver les phrases utiles.'] },
      { titel: 'Important', paragraphs: ['Chaque personne aphasique a des capacités et des besoins différents.', 'Adaptez ensemble l’application à ces besoins.', 'Tap for Words aide à communiquer au quotidien. L’application ne remplace pas l’orthophonie.'] },
    ],
  },
  it: {
    nav: { hilfe: 'Aiuto', kacheln: 'Comunicare con le caselle', eigene: 'Creare caselle proprie', anordnen: 'Adattare le caselle', schreiben: 'Scrivere', zeichnen: 'Disegnare', wort: 'Trovare una parola', karte: 'La mia scheda afasia', ton: 'Nessun audio?', install: 'Installare l’app', angehoerige: 'Per i familiari' },
    beschreibung: 'Aiuto per Tap for Words: caselle, scrivere un testo, trovare parole, scheda afasia e audio.',
    kacheln: ['Tocchi una casella.', 'L’app la mostra in grande e legge il testo.', 'Può far leggere di nuovo il testo.', 'Può anche mostrare lo schermo a qualcuno.', 'Con «Indietro» e «Avanti» sotto le caselle cambia pagina.'],
    tafeln: { titel: 'Aprire un’altra tavola', steps: ['Tocchi «{boards}» in alto.', 'Scelga per esempio «{hospital}».', 'Tocchi un’immagine. L’app mostra la frase in grande e la legge.', 'Per tornare alla Sua tavola tocchi «{boards}» e poi «{back}».'], after: ['Le Sue caselle restano come sono.', 'Per stampare, tocchi «{printBoard}» nelle impostazioni. Lì trova «{boardPdfs}». Scelga la tavola che vuole. Può salvare o stampare il PDF.', 'Ogni PDF ha un codice QR. Apre la tavola corrispondente sullo smartphone.'] },
    eigene: {
      steps: ['Tocchi in basso l’ingranaggio «{settings}» e poi «{mineTiles}».', 'Tocchi «{neu}».', 'Scriva una parola o una frase. Può anche scegliere una foto.', 'Tocchi «{speichern}».'],
      after: ['Può usare le Sue foto o le immagini dell’app.', 'Anche una foto senza testo può diventare una casella.', 'Con «{aufnehmen}» Lei o una persona cara potete dire il testo con la vostra voce.', 'Le sue caselle restano su questo dispositivo. Può salvarle e recuperarle nelle impostazioni, in «{myData}».', 'Al computer può anche incollare un’immagine copiata: con Ctrl + V, sul Mac con Cmd + V.'],
    },
    anordnen: ['Può adattare le caselle da ogni pagina.', 'Tocchi in basso l’ingranaggio «{settings}».', 'Poi tocchi «{mineTiles}» in alto.', 'Può spostare le caselle e scegliere quanto sono grandi.', 'Metta le caselle usate spesso dove si toccano facilmente.', 'Tocchi «{fertig}» per salvare le modifiche.', 'Per stampare le caselle, tocchi «{printBoard}» nelle impostazioni.'],
    schreiben: ['Tocchi «{schreiben}» in basso.', 'Scriva quello che vuole dire.', 'Può far leggere il testo o mostrarlo a qualcuno.', '«{largeKeys}» mostra lettere grandi al posto della tastiera normale.', '«{leeren}» svuota il campo. Se l’ha svuotato per errore, tocchi «{undo}».', 'Il testo è su un cartello o su un foglio? Molti smartphone possono copiare il testo da una foto. Poi lo incolli nel campo di testo.'],
    zeichnen: ['Tocchi «{zeichnen}» in basso.', 'Disegni o scriva con il dito sull’area.', 'Mostri il disegno all’altra persona.', 'Con «{photo}» può disegnare anche su una sua foto. Così può mostrare quale oggetto o quale punto intende.', '«{undo}» toglie l’ultimo tratto.', '«{restart}» Le dà un’area vuota. Se è stato un errore, tocchi «{undo}».', 'Il disegno resta, anche se esce dalla pagina.', 'Il disegno è salvato solo su questo dispositivo.', 'Al computer può anche incollare un’immagine copiata: con Ctrl + V, sul Mac con Cmd + V.'],
    karte: ['La scheda spiega agli altri che Lei ha l’afasia.', 'Può mostrare la scheda sullo schermo.', 'Con «{bearbeiten}» può aggiungere i Suoi dati personali.', 'Può anche stampare la scheda («{drucken}») o salvarla come immagine («{lockScreen}»).', 'Inserisca solo informazioni che vuole mostrare agli altri.'],
    wort: {
      so: 'Come si fa',
      steps: ['Tocchi «{schreiben}», poi «{wort}».', 'Descriva la parola che cerca.', 'Tocchi «{wordButton}».', '{anbieter} Le propone delle parole.'],
      ruecklinks: ['Se una parola appare come link, può toccarla.', 'Tap for Words si apre con quella parola.', 'Può farla leggere o salvarla come casella.'],
      important: 'Importante',
      notices: ['Serve Internet.', 'La Sua descrizione viene inviata a {anbieter} quando tocca «{wordButton}».', 'Può comparire anche nella cronologia del browser.', 'Non scriva nomi, indirizzi o dati sulla salute.', 'Le proposte possono essere sbagliate.', '{anbieter} può chiedere di accedere o di accettare i cookie.', 'Tutte le altre funzioni di Tap for Words si usano anche senza questo servizio di IA.'],
    },
    ton: { notices: ['Controlli il volume del dispositivo.', 'Controlli se sono collegate cuffie o un altro dispositivo audio.', 'Nelle impostazioni apra «{stimme}».', 'Scelga un’altra voce e riprovi.'], testen: 'Provare la voce' },
    install: {
      intro: ['Può aprire Tap for Words con un’icona sulla schermata Home.', 'Così ritrova l’app più in fretta.'],
      iphone: ['Apra Tap for Words in Safari.', 'Tocchi «Condividi». Sugli iPhone più recenti prima i tre puntini.', 'Scelga «Aggiungi alla schermata Home».', 'Tocchi «Aggiungi».'],
      android: ['Apra Tap for Words nel browser.', 'Apra il menu del browser.', 'Scelga «Installa app» o «Aggiungi a schermata Home».'],
      fertig: 'Tap for Words è già installata.',
      symbol: 'Su molti dispositivi Android è ancora più veloce: tenga premuta l’icona di Tap for Words. Così può aprire direttamente, per esempio, «{card}» o «{zeichnen}».',
    },
    angehoerige: [
      { titel: 'Preparare insieme', paragraphs: ['Scegliete insieme parole e frasi importanti nella vita di ogni giorno.', 'Usate foto personali, per esempio di persone, luoghi o oggetti.', 'Potete anche registrare insieme la voce per le caselle personali.', 'Mettete le caselle usate spesso dove si toccano facilmente.', 'Provate insieme quale grandezza e quale voce vanno bene.', 'Può anche preparare caselle sul suo telefono. In «{myData}» trova «{giveTiles}». Sull’altro dispositivo è la persona a scegliere quali vuole.'] },
      { titel: 'Rendere più facile l’uso', paragraphs: ['Gli smartphone hanno le loro funzioni di aiuto, per esempio testo più grande, lettura ad alta voce o controllo con un interruttore. Le trova nelle impostazioni del dispositivo, in «Accessibilità».', 'Tap for Words si può usare anche con una tastiera o un interruttore esterno.'] },
      { titel: 'Nella conversazione', paragraphs: ['Dia tempo alla persona.', 'Faccia una domanda alla volta.', 'Parli con frasi brevi e naturali.', 'Scriva le parole importanti, per esempio due o tre tra cui scegliere.', 'Lasci che la persona decida cosa mostrare o dire.', 'Anche scrivere, disegnare, una foto o un gesto aiutano a capirsi.'] },
      { titel: 'Scegliere insieme', paragraphs: ['Chieda di che cosa vuole parlare la persona. Le dia tempo.', 'Se indicare è difficile, concordate prima un segno per sì e per no. Poi indichi le immagini una dopo l’altra.', 'Chieda se ha capito bene. Accetti anche una risposta diversa.', 'Se niente va bene, scrivete o disegnate insieme ciò che si intende.', 'Prima di una visita aprite insieme la tavola «{doctor}». Provate a trovare le frasi adatte.'] },
      { titel: 'Importante', paragraphs: ['Ogni persona con afasia ha capacità e bisogni diversi.', 'Adattate insieme l’app a questi bisogni.', 'Tap for Words aiuta a comunicare ogni giorno. L’app non sostituisce la logopedia.'] },
    ],
  },
  es: {
    nav: { hilfe: 'Ayuda', kacheln: 'Comunicarse con las casillas', eigene: 'Crear sus propias casillas', anordnen: 'Adaptar las casillas', schreiben: 'Escribir', zeichnen: 'Dibujar', wort: 'Encontrar una palabra', karte: 'Mi tarjeta de afasia', ton: '¿Sin sonido?', install: 'Instalar la app', angehoerige: 'Para familiares' },
    beschreibung: 'Ayuda de Tap for Words: casillas, escribir texto, encontrar palabras, tarjeta de afasia y sonido.',
    kacheln: ['Toque una casilla.', 'La app la muestra en grande y lee el texto en voz alta.', 'Puede pedir que lea el texto otra vez.', 'También puede enseñar la pantalla a alguien.', 'Con «Anterior» y «Siguiente», debajo de las casillas, cambia de página.'],
    tafeln: { titel: 'Abrir otro tablero', steps: ['Toque «{boards}» arriba.', 'Elija, por ejemplo, «{hospital}».', 'Toque una imagen. La app muestra la frase en grande y la lee en voz alta.', 'Para volver a su propio tablero, toque «{boards}» y después «{back}».'], after: ['Sus propias casillas se conservan.', 'Para imprimir, toque «{printBoard}» en los ajustes. Allí encontrará «{boardPdfs}». Elija el tablero que quiera. Puede guardar o imprimir el PDF.', 'Cada PDF tiene un código QR. Abre el tablero correspondiente en el teléfono.'] },
    eigene: {
      steps: ['Toque abajo la rueda dentada «{settings}» y luego «{mineTiles}».', 'Toque «{neu}».', 'Escriba una palabra o una frase. También puede elegir una foto.', 'Toque «{speichern}».'],
      after: ['Puede usar sus fotos o las imágenes de la app.', 'Una foto sin texto también puede ser una casilla.', 'Con «{aufnehmen}», usted o una persona cercana puede decir el texto con su voz.', 'Sus propias casillas se quedan en este dispositivo. Puede guardarlas y restaurarlas en los ajustes, en «{myData}».', 'En un ordenador también puede pegar una imagen copiada: con Ctrl + V, o Cmd + V en un Mac.'],
    },
    anordnen: ['Puede adaptar sus casillas desde cualquier página.', 'Toque abajo la rueda dentada «{settings}».', 'Luego toque «{mineTiles}», arriba del todo.', 'Puede mover las casillas y elegir su tamaño.', 'Ponga las casillas que usa mucho donde sea fácil tocarlas.', 'Toque «{fertig}» para guardar los cambios.', 'Para imprimir sus casillas, toque «{printBoard}» en los ajustes.'],
    schreiben: ['Toque «{schreiben}» abajo.', 'Escriba lo que quiere decir.', 'Puede hacer que se lea el texto o enseñarlo a alguien.', '«{largeKeys}» muestra letras grandes en lugar del teclado normal.', '«{leeren}» vacía el campo. Si lo vació por error, toque «{undo}».', '¿El texto está en un cartel o en un papel? Muchos teléfonos pueden copiar el texto de una foto. Después, péguelo en el campo de texto.'],
    zeichnen: ['Toque «{zeichnen}» abajo.', 'Dibuje o escriba con el dedo en la zona.', 'Enseñe el dibujo a la otra persona.', 'Con «{photo}» también puede dibujar en una foto suya. Así puede mostrar a qué objeto o a qué lugar se refiere.', '«{undo}» quita el último trazo.', '«{restart}» le da una zona vacía. Si fue un error, toque «{undo}».', 'El dibujo se queda, aunque salga de la página.', 'El dibujo se guarda solo en este dispositivo.', 'En un ordenador también puede pegar una imagen copiada: con Ctrl + V, o Cmd + V en un Mac.'],
    karte: ['La tarjeta explica a otras personas que usted tiene afasia.', 'Puede enseñar la tarjeta en la pantalla.', 'Con «{bearbeiten}» puede añadir sus datos personales.', 'También puede imprimir la tarjeta («{drucken}») o guardarla como imagen («{lockScreen}»).', 'Escriba solo información que quiera mostrar a otras personas.'],
    wort: {
      so: 'Cómo se hace',
      steps: ['Toque «{schreiben}» y después «{wort}».', 'Describa la palabra que busca.', 'Toque «{wordButton}».', '{anbieter} le propone palabras.'],
      ruecklinks: ['Si una palabra aparece como enlace, puede tocarla.', 'Tap for Words se abre entonces con esa palabra.', 'Puede hacer que se lea o guardarla como casilla.'],
      important: 'Importante',
      notices: ['Necesita Internet.', 'Su descripción se envía a {anbieter} cuando toca «{wordButton}».', 'También puede aparecer en el historial del navegador.', 'No escriba nombres, direcciones ni datos de salud.', 'Las propuestas pueden ser incorrectas.', '{anbieter} puede pedir que inicie sesión o acepte cookies.', 'Todas las demás funciones de Tap for Words funcionan sin este servicio de IA.'],
    },
    ton: { notices: ['Compruebe el volumen del dispositivo.', 'Compruebe si hay auriculares u otro aparato de audio conectado.', 'En los ajustes, abra «{stimme}».', 'Elija otra voz y pruebe de nuevo.'], testen: 'Probar la voz' },
    install: {
      intro: ['Puede abrir Tap for Words con un icono en la pantalla de inicio.', 'Así encuentra la app más rápido.'],
      iphone: ['Abra Tap for Words en Safari.', 'Toque «Compartir». En los iPhone recientes, primero los tres puntos.', 'Elija «Añadir a pantalla de inicio».', 'Toque «Añadir».'],
      android: ['Abra Tap for Words en su navegador.', 'Abra el menú del navegador.', 'Elija «Instalar aplicación» o «Añadir a pantalla de inicio».'],
      fertig: 'Tap for Words ya está instalada.',
      symbol: 'En muchos dispositivos Android es aún más rápido: mantenga pulsado el icono de Tap for Words. Así puede abrir directamente, por ejemplo, «{card}» o «{zeichnen}».',
    },
    angehoerige: [
      { titel: 'Prepararlo juntos', paragraphs: ['Elijan juntos palabras y frases importantes para el día a día.', 'Usen fotos personales, por ejemplo de personas, lugares u objetos.', 'También pueden hacer juntos grabaciones de voz para casillas personales.', 'Pongan las casillas que se usan mucho donde sea fácil tocarlas.', 'Prueben juntos qué tamaño de casilla y qué voz resultan cómodos.', 'También puede preparar casillas en su propio teléfono. En «{myData}» encontrará «{giveTiles}». En el otro dispositivo, la persona elige cuáles quiere.'] },
      { titel: 'Facilitar el uso', paragraphs: ['Los teléfonos tienen sus propias ayudas, por ejemplo texto más grande, lectura en voz alta o control con un pulsador. Las encontrará en los ajustes del dispositivo, en «Accesibilidad».', 'Tap for Words también se puede usar con un teclado o un pulsador externo.'] },
      { titel: 'En la conversación', paragraphs: ['Dé tiempo a la persona.', 'Haga una pregunta cada vez.', 'Hable con frases cortas y naturales.', 'Escriba las palabras importantes, por ejemplo dos o tres para elegir.', 'Deje que la persona decida qué quiere mostrar o decir.', 'Escribir, dibujar, una foto o un gesto también ayudan a entenderse.'] },
      { titel: 'Elegir juntos', paragraphs: ['Pregunte de qué quiere hablar la persona. Dele tiempo.', 'Si le cuesta señalar, acuerden primero una señal para sí y para no. Después señale las imágenes una tras otra.', 'Pregunte si ha entendido bien. Acepte también otra respuesta.', 'Si nada encaja, escriban o dibujen juntos lo que se quiere decir.', 'Antes de una cita, abran juntos el tablero «{doctor}». Prueben si encuentran las frases adecuadas.'] },
      { titel: 'Importante', paragraphs: ['Cada persona con afasia tiene capacidades y necesidades distintas.', 'Adapten juntos la app a estas necesidades.', 'Tap for Words apoya la comunicación diaria. La app no sustituye a la terapia del lenguaje.'] },
    ],
  },
  pt: {
    nav: { hilfe: 'Ajuda', kacheln: 'Comunicar com os blocos', eigene: 'Criar seus próprios blocos', anordnen: 'Adaptar os blocos', schreiben: 'Escrever', zeichnen: 'Desenhar', wort: 'Encontrar uma palavra', karte: 'Meu cartão de afasia', ton: 'Sem som?', install: 'Instalar o app', angehoerige: 'Para familiares' },
    beschreibung: 'Ajuda do Tap for Words: blocos, escrever texto, encontrar palavras, cartão de afasia e som.',
    kacheln: ['Toque em um bloco.', 'O app mostra o conteúdo grande e lê o texto.', 'Você pode pedir para ler o texto de novo.', 'Você também pode mostrar a tela a alguém.', 'Com “Anterior” e “Próxima”, abaixo dos blocos, você muda de página.'],
    tafeln: { titel: 'Abrir outra prancha', steps: ['Toque em “{boards}” no alto da tela.', 'Escolha, por exemplo, “{hospital}”.', 'Toque em uma imagem. O app mostra a frase grande e lê em voz alta.', 'Para voltar à sua própria prancha, toque em “{boards}” e depois em “{back}”.'], after: ['Seus próprios blocos continuam guardados.', 'Para imprimir, toque em “{printBoard}” nas configurações. Lá você encontra “{boardPdfs}”. Escolha a prancha. Você pode salvar ou imprimir o PDF.', 'Cada PDF tem um código QR. Ele abre a prancha correspondente no celular.'] },
    eigene: {
      steps: ['Toque na engrenagem «{settings}» na parte de baixo e depois em «{mineTiles}».', 'Toque em «{neu}».', 'Escreva uma palavra ou uma frase. Você também pode escolher uma foto.', 'Toque em «{speichern}».'],
      after: ['Você pode usar suas fotos ou as imagens do app.', 'Uma foto sem texto também pode ser um bloco.', 'Com «{aufnehmen}», você ou alguém próximo pode dizer o texto com a própria voz.', 'Seus próprios blocos ficam neste dispositivo. Você pode fazer backup e restaurá-los nas configurações, em «{myData}».', 'No computador, você também pode colar uma imagem copiada: com Ctrl + V, ou Cmd + V no Mac.'],
    },
    anordnen: ['Você pode adaptar os blocos a partir de qualquer página.', 'Toque na engrenagem «{settings}» na parte de baixo.', 'Depois toque em «{mineTiles}», bem no alto.', 'Você pode mover os blocos e escolher o tamanho.', 'Coloque os blocos mais usados onde são fáceis de tocar.', 'Toque em «{fertig}» para salvar as mudanças.', 'Para imprimir os blocos, toque em «{printBoard}» nas configurações.'],
    schreiben: ['Toque em «{schreiben}» embaixo.', 'Escreva o que você quer dizer.', 'Você pode ouvir o texto ou mostrá-lo a alguém.', '«{largeKeys}» mostra letras grandes no lugar do teclado normal.', '«{leeren}» limpa o campo. Se limpou por engano, toque em «{undo}».', 'O texto está em uma placa ou em um papel? Muitos celulares podem copiar o texto de uma foto. Depois, cole no campo de texto.'],
    zeichnen: ['Toque em «{zeichnen}» embaixo.', 'Desenhe ou escreva com o dedo na área.', 'Mostre o desenho à outra pessoa.', 'Com «{photo}», você também pode desenhar em uma foto sua. Assim, pode mostrar de que objeto ou de que lugar está falando.', '«{undo}» tira o último traço.', '«{restart}» dá uma área vazia. Se foi sem querer, toque em «{undo}».', 'O desenho fica, mesmo se sair da página.', 'O desenho fica salvo só neste dispositivo.', 'No computador, você também pode colar uma imagem copiada: com Ctrl + V, ou Cmd + V no Mac.'],
    karte: ['O cartão explica a outras pessoas que você tem afasia.', 'Você pode mostrar o cartão na tela.', 'Com «{bearbeiten}» você pode acrescentar seus dados pessoais.', 'Você também pode imprimir o cartão («{drucken}») ou salvá-lo como imagem («{lockScreen}»).', 'Escreva só informações que você quer mostrar a outras pessoas.'],
    wort: {
      so: 'Como fazer',
      steps: ['Toque em «{schreiben}» e depois em «{wort}».', 'Descreva a palavra que você procura.', 'Toque em «{wordButton}».', '{anbieter} sugere palavras.'],
      ruecklinks: ['Se uma palavra aparecer como link, você pode tocar nela.', 'O Tap for Words abre então com essa palavra.', 'Você pode ouvi-la ou salvá-la como bloco.'],
      important: 'Importante',
      notices: ['Você precisa de internet.', 'Sua descrição é enviada para {anbieter} quando você toca em «{wordButton}».', 'Ela também pode aparecer no histórico do navegador.', 'Não escreva nomes, endereços nem dados de saúde.', 'As sugestões podem estar erradas.', '{anbieter} pode pedir login ou a aceitação de cookies.', 'Todas as outras funções do Tap for Words funcionam sem esse serviço de IA.'],
    },
    ton: { notices: ['Verifique o volume do dispositivo.', 'Verifique se há fones ou outro aparelho de áudio conectado.', 'Nos ajustes, abra «{stimme}».', 'Escolha outra voz e tente de novo.'], testen: 'Testar a voz' },
    install: {
      intro: ['Você pode abrir o Tap for Words por um ícone na tela inicial.', 'Assim você encontra o app mais rápido.'],
      iphone: ['Abra o Tap for Words no Safari.', 'Toque em «Compartilhar». Em iPhones recentes, primeiro nos três pontos.', 'Escolha «Adicionar à Tela de Início».', 'Toque em «Adicionar».'],
      android: ['Abra o Tap for Words no seu navegador.', 'Abra o menu do navegador.', 'Escolha «Instalar aplicativo» ou «Adicionar à tela inicial».'],
      fertig: 'O Tap for Words já está instalado.',
      symbol: 'Em muitos aparelhos Android é ainda mais rápido: mantenha o dedo no ícone do Tap for Words. Assim você pode abrir direto, por exemplo, «{card}» ou «{zeichnen}».',
    },
    angehoerige: [
      { titel: 'Preparar juntos', paragraphs: ['Escolham juntos palavras e frases importantes no dia a dia.', 'Usem fotos pessoais, por exemplo de pessoas, lugares ou objetos.', 'Vocês também podem fazer juntos gravações de voz para blocos pessoais.', 'Coloquem os blocos mais usados onde são fáceis de tocar.', 'Experimentem juntos qual tamanho de bloco e qual voz agradam.', 'Você também pode preparar blocos no seu próprio celular. Em «{myData}» está «{giveTiles}». No outro dispositivo, a pessoa escolhe quais quer.'] },
      { titel: 'Facilitar o uso', paragraphs: ['Os celulares têm recursos próprios de ajuda, por exemplo texto maior, leitura em voz alta ou controle com um acionador. Você os encontra nas configurações do aparelho, em «Acessibilidade».', 'O Tap for Words também pode ser usado com um teclado ou um acionador externo.'] },
      { titel: 'Na conversa', paragraphs: ['Dê tempo à pessoa.', 'Faça uma pergunta de cada vez.', 'Fale com frases curtas e naturais.', 'Escreva as palavras importantes, por exemplo duas ou três para escolher.', 'Deixe a pessoa decidir o que quer mostrar ou dizer.', 'Escrever, desenhar, uma foto ou um gesto também ajudam a se entender.'] },
      { titel: 'Escolher juntos', paragraphs: ['Pergunte sobre o que a pessoa quer falar. Dê tempo a ela.', 'Se for difícil apontar, combinem primeiro um sinal para sim e para não. Depois aponte para as imagens, uma de cada vez.', 'Pergunte se você entendeu bem. Aceite também outra resposta.', 'Se nada servir, escrevam ou desenhem juntos o que se quer dizer.', 'Antes de uma consulta, abram juntos a prancha “{doctor}”. Vejam se conseguem encontrar as frases certas.'] },
      { titel: 'Importante', paragraphs: ['Cada pessoa com afasia tem capacidades e necessidades diferentes.', 'Adaptem juntos o app a essas necessidades.', 'O Tap for Words apoia a comunicação diária. O app não substitui a fonoterapia.'] },
    ],
  },
  nl: {
    nav: { hilfe: 'Hulp', kacheln: 'Praten met tegels', eigene: 'Eigen tegels maken', anordnen: 'Tegels aanpassen', schreiben: 'Schrijven', zeichnen: 'Tekenen', wort: 'Een woord zoeken', karte: 'Mijn afasiekaart', ton: 'Geen geluid?', install: 'App installeren', angehoerige: 'Voor naasten' },
    beschreibung: 'Hulp bij Tap for Words: tegels, tekst schrijven, woorden zoeken, afasiekaart en geluid.',
    kacheln: ['Tik op een tegel.', 'De app toont de inhoud groot en leest de tekst voor.', 'U kunt de tekst nog eens laten voorlezen.', 'U kunt het scherm ook aan iemand laten zien.', 'Met „Vorige” en „Volgende” onder de tegels gaat u naar een andere pagina.'],
    tafeln: { titel: 'Een ander bord openen', steps: ['Tik bovenaan op „{boards}”.', 'Kies bijvoorbeeld „{hospital}”.', 'Tik op een plaatje. De app toont de zin groot en leest hem voor.', 'Terug naar uw eigen bord gaat u via „{boards}” en dan „{back}”.'], after: ['Uw eigen tegels blijven bewaard.', 'Wilt u printen? Tik in de instellingen op „{printBoard}”. Daar vindt u „{boardPdfs}”. Kies het bord dat u wilt. U kunt de pdf opslaan of printen.', 'Op elke pdf staat een QR-code. Die opent het juiste bord op de smartphone.'] },
    eigene: {
      steps: ['Tik onderaan op het tandwiel ‘{settings}’ en dan op ‘{mineTiles}’.', 'Tik op ‘{neu}’.', 'Schrijf een woord of een zin. U kunt ook een foto kiezen.', 'Tik op ‘{speichern}’.'],
      after: ['U kunt eigen foto’s of de plaatjes van de app gebruiken.', 'Een foto zonder tekst kan ook een tegel zijn.', 'Met ‘{aufnehmen}’ kunt u of een naaste de tekst zelf inspreken.', 'Uw eigen tegels blijven op dit apparaat. In de instellingen kunt u ze bij ‘{myData}’ opslaan en terugzetten.', 'Op een computer kunt u een gekopieerd plaatje ook plakken: met Ctrl + V, op een Mac met Cmd + V.'],
    },
    anordnen: ['U kunt uw tegels vanaf elke pagina aanpassen.', 'Tik onderaan op het tandwiel ‘{settings}’.', 'Tik dan helemaal bovenaan op ‘{mineTiles}’.', 'U kunt tegels verplaatsen en kiezen hoe groot ze zijn.', 'Zet tegels die u vaak gebruikt op een makkelijke plek.', 'Tik op ‘{fertig}’ om uw wijzigingen op te slaan.', 'Wilt u uw tegels printen? Tik in de instellingen op ‘{printBoard}’.'],
    schreiben: ['Tik onderaan op ‘{schreiben}’.', 'Schrijf wat u wilt zeggen.', 'U kunt de tekst laten voorlezen of aan iemand laten zien.', '‘{largeKeys}’ toont grote letters in plaats van het gewone toetsenbord.', '‘{leeren}’ maakt het veld leeg. Per ongeluk leeggemaakt? Tik dan op ‘{undo}’.', 'Staat de tekst op een bord of briefje? Veel smartphones kunnen tekst uit een foto kopiëren. Plak de tekst daarna in het tekstveld.'],
    zeichnen: ['Tik onderaan op ‘{zeichnen}’.', 'Teken of schrijf met uw vinger op het vlak.', 'Laat de tekening aan de ander zien.', 'Met ‘{photo}’ kunt u ook op een eigen foto tekenen. Zo kunt u laten zien welk voorwerp of welke plek u bedoelt.', '‘{undo}’ haalt de laatste lijn weg.', '‘{restart}’ geeft u een leeg vlak. Per ongeluk? Tik dan op ‘{undo}’.', 'De tekening blijft staan, ook als u de pagina verlaat.', 'De tekening wordt alleen op dit apparaat opgeslagen.', 'Op een computer kunt u een gekopieerd plaatje ook plakken: met Ctrl + V, op een Mac met Cmd + V.'],
    karte: ['De afasiekaart legt anderen uit dat u afasie hebt.', 'U kunt de kaart op uw scherm laten zien.', 'Met ‘{bearbeiten}’ kunt u uw persoonlijke gegevens invullen.', 'U kunt de kaart ook printen (‘{drucken}’) of als afbeelding opslaan (‘{lockScreen}’).', 'Vul alleen gegevens in die anderen mogen zien.'],
    wort: {
      so: 'Zo werkt het',
      steps: ['Tik op ‘{schreiben}’ en dan op ‘{wort}’.', 'Beschrijf het woord dat u zoekt.', 'Tik op ‘{wordButton}’.', '{anbieter} stelt woorden voor.'],
      ruecklinks: ['Ziet u een woord als link? Dan kunt u erop tikken.', 'Tap for Words opent dan met dit woord.', 'U kunt het laten voorlezen of opslaan als tegel.'],
      important: 'Belangrijk',
      notices: ['U hebt hiervoor internet nodig.', 'Uw beschrijving wordt naar {anbieter} gestuurd als u op ‘{wordButton}’ tikt.', 'Zij kan ook in de browsergeschiedenis staan.', 'Typ geen namen, adressen of gezondheidsgegevens.', 'De voorstellen kunnen fout zijn.', '{anbieter} kan vragen om in te loggen of cookies te accepteren.', 'Alle andere functies van Tap for Words werken ook zonder deze AI-dienst.'],
    },
    ton: { notices: ['Controleer het volume van uw apparaat.', 'Controleer of een koptelefoon of ander geluidsapparaat is verbonden.', 'Open in de instellingen ‘{stimme}’.', 'Kies een andere stem en probeer het opnieuw.'], testen: 'Stem testen' },
    install: {
      intro: ['U kunt Tap for Words openen met een icoon op uw beginscherm.', 'Zo vindt u de app sneller terug.'],
      iphone: ['Open Tap for Words in Safari.', 'Tik op ‘Deel’. Op nieuwere iPhones eerst op de drie puntjes.', 'Kies ‘Zet op beginscherm’.', 'Tik op ‘Voeg toe’.'],
      android: ['Open Tap for Words in uw browser.', 'Open het menu van de browser.', 'Kies ‘App installeren’ of ‘Toevoegen aan startscherm’.'],
      fertig: 'Tap for Words is al geïnstalleerd.',
      symbol: 'Op veel Android-apparaten gaat het nog sneller: houd het icoon van Tap for Words ingedrukt. Dan kunt u bijvoorbeeld ‘{card}’ of ‘{zeichnen}’ direct openen.',
    },
    angehoerige: [
      { titel: 'Samen instellen', paragraphs: ['Kies samen woorden en zinnen die in het dagelijks leven belangrijk zijn.', 'Gebruik eigen foto’s, bijvoorbeeld van mensen, plaatsen of dingen.', 'U kunt ook samen stemopnamen maken voor persoonlijke tegels.', 'Zet veelgebruikte tegels op een makkelijke plek.', 'Probeer samen welke tegelgrootte en welke stem prettig zijn.', 'U kunt ook tegels voorbereiden op uw eigen telefoon. Onder ‘{myData}’ vindt u ‘{giveTiles}’. Op het andere apparaat kiest de persoon zelf welke hij of zij wil.'] },
      { titel: 'Makkelijker bedienen', paragraphs: ['Smartphones hebben eigen hulpfuncties, zoals grotere tekst, voorlezen of bediening met een schakelaar. U vindt ze in de instellingen van het apparaat onder ‘Toegankelijkheid’.', 'Tap for Words werkt ook met een toetsenbord of een externe schakelaar.'] },
      { titel: 'In het gesprek', paragraphs: ['Geef de persoon tijd.', 'Stel één vraag tegelijk.', 'Spreek in korte, natuurlijke zinnen.', 'Schrijf belangrijke woorden op, bijvoorbeeld twee of drie om uit te kiezen.', 'Laat de persoon zelf kiezen wat hij of zij wil laten zien of zeggen.', 'Ook schrijven, tekenen, een foto of een gebaar kan helpen om elkaar te begrijpen.'] },
      { titel: 'Samen kiezen', paragraphs: ['Vraag waarover de persoon wil praten. Geef de persoon tijd.', 'Is aanwijzen moeilijk? Spreek dan eerst een teken af voor ja en nee. Wijs daarna de plaatjes een voor een aan.', 'Vraag of u het goed hebt begrepen. Laat ook een ander antwoord toe.', 'Past er niets? Schrijf of teken dan samen wat er bedoeld wordt.', 'Open voor een afspraak samen het bord „{doctor}”. Probeer of de juiste zinnen te vinden zijn.'] },
      { titel: 'Belangrijk', paragraphs: ['Ieder mens met afasie heeft andere mogelijkheden en behoeften.', 'Pas de app samen aan die behoeften aan.', 'Tap for Words helpt bij het dagelijkse contact. De app vervangt geen logopedie.'] },
    ],
  },
  sv: {
    nav: { hilfe: 'Hjälp', kacheln: 'Prata med rutor', eigene: 'Skapa egna rutor', anordnen: 'Anpassa rutor', schreiben: 'Skriv', zeichnen: 'Rita', wort: 'Hitta ett ord', karte: 'Mitt afasikort', ton: 'Inget ljud?', install: 'Installera appen', angehoerige: 'För anhöriga' },
    beschreibung: 'Hjälp för Tap for Words: rutor, skriva text, hitta ord, afasikort och ljud.',
    kacheln: ['Tryck på en ruta.', 'Appen visar innehållet stort och läser upp texten.', 'Du kan få texten uppläst igen.', 'Du kan också visa skärmen för någon.', 'Med ”Förra” och ”Nästa” nedanför rutorna byter du sida.'],
    tafeln: { titel: 'Öppna en annan tavla', steps: ['Tryck på ”{boards}” högst upp.', 'Välj till exempel ”{hospital}”.', 'Tryck på en bild. Appen visar meningen stort och läser upp den.', 'Du kommer tillbaka till din egen tavla med ”{boards}” och sedan ”{back}”.'], after: ['Dina egna rutor finns kvar.', 'Vill du skriva ut? Tryck på ”{printBoard}” i inställningarna. Där finns ”{boardPdfs}”. Välj den tavla du vill ha. Du kan spara PDF-filen eller skriva ut den.', 'Varje PDF har en QR-kod. Den öppnar rätt tavla i telefonen.'] },
    eigene: {
      steps: ['Tryck på kugghjulet ”{settings}” längst ner och sedan på ”{mineTiles}”.', 'Tryck på ”{neu}”.', 'Skriv ett ord eller en mening. Du kan också välja ett foto.', 'Tryck på ”{speichern}”.'],
      after: ['Du kan använda egna foton eller bilderna i appen.', 'Ett foto utan text kan också vara en ruta.', 'Med ”{aufnehmen}” kan du eller en närstående själv läsa in texten.', 'Dina egna rutor stannar på den här enheten. I inställningarna under ”{myData}” kan du säkerhetskopiera och återskapa dem.', 'På en dator kan du också klistra in en kopierad bild: med Ctrl + V, på en Mac med Cmd + V.'],
    },
    anordnen: ['Du kan anpassa dina rutor från varje sida.', 'Tryck på kugghjulet ”{settings}” längst ner.', 'Tryck sedan på ”{mineTiles}” högst upp.', 'Du kan flytta rutor och välja hur stora de är.', 'Lägg rutor som du använder ofta så att de är lätta att nå.', 'Tryck på ”{fertig}” för att spara ändringarna.', 'Vill du skriva ut dina rutor? Tryck på ”{printBoard}” i inställningarna.'],
    schreiben: ['Tryck på ”{schreiben}” längst ner.', 'Skriv det du vill säga.', 'Du kan få texten uppläst eller visa den för någon.', '”{largeKeys}” visar stora bokstäver i stället för det vanliga tangentbordet.', '”{leeren}” tömmer fältet. Har du tömt det av misstag, tryck på ”{undo}”.', 'Står texten på en skylt eller en lapp? Många telefoner kan kopiera text från ett foto. Klistra sedan in den i textfältet.'],
    zeichnen: ['Tryck på ”{zeichnen}” längst ner.', 'Rita eller skriv med fingret på ytan.', 'Visa teckningen för den andra personen.', 'Med ”{photo}” kan du också rita på ett eget foto. Då kan du visa vilket föremål eller vilket ställe du menar.', '”{undo}” tar bort det senaste strecket.', '”{restart}” ger dig en tom yta. Var det ett misstag, tryck på ”{undo}”.', 'Teckningen finns kvar, även om du lämnar sidan.', 'Teckningen sparas bara på den här enheten.', 'På en dator kan du också klistra in en kopierad bild: med Ctrl + V, på en Mac med Cmd + V.'],
    karte: ['Afasikortet förklarar för andra att du har afasi.', 'Du kan visa kortet på skärmen.', 'Med ”{bearbeiten}” kan du lägga till dina uppgifter.', 'Du kan också skriva ut kortet (”{drucken}”) eller spara det som bild (”{lockScreen}”).', 'Skriv bara uppgifter som du vill visa för andra.'],
    wort: {
      so: 'Så gör du',
      steps: ['Tryck på ”{schreiben}” och sedan på ”{wort}”.', 'Beskriv ordet som du söker.', 'Tryck på ”{wordButton}”.', '{anbieter} föreslår ord.'],
      ruecklinks: ['Visas ett ord som länk kan du trycka på det.', 'Då öppnas Tap for Words med det ordet.', 'Du kan få det uppläst eller spara det som ruta.'],
      important: 'Viktigt',
      notices: ['Du behöver internet för detta.', 'Din beskrivning skickas till {anbieter} när du trycker på ”{wordButton}”.', 'Den kan också synas i webbläsarens historik.', 'Skriv inga namn, adresser eller uppgifter om hälsa.', 'Förslagen kan vara fel.', '{anbieter} kan be dig logga in eller godkänna kakor.', 'Alla andra funktioner i Tap for Words fungerar utan den här AI-tjänsten.'],
    },
    ton: { notices: ['Kontrollera volymen på enheten.', 'Kontrollera om hörlurar eller en annan ljudenhet är anslutna.', 'Öppna ”{stimme}” i inställningarna.', 'Välj en annan röst och försök igen.'], testen: 'Testa rösten' },
    install: {
      intro: ['Du kan öppna Tap for Words med en ikon på hemskärmen.', 'Då hittar du appen snabbare.'],
      iphone: ['Öppna Tap for Words i Safari.', 'Tryck på ”Dela”. På nyare iPhone trycker du först på de tre prickarna.', 'Välj ”Lägg till på hemskärmen”.', 'Tryck på ”Lägg till”.'],
      android: ['Öppna Tap for Words i webbläsaren.', 'Öppna webbläsarens meny.', 'Välj ”Installera appen” eller ”Lägg till på startskärmen”.'],
      fertig: 'Tap for Words är redan installerad.',
      symbol: 'På många Android-enheter går det ännu snabbare: håll fingret på ikonen för Tap for Words. Då kan du till exempel öppna ”{card}” eller ”{zeichnen}” direkt.',
    },
    angehoerige: [
      { titel: 'Ställ in tillsammans', paragraphs: ['Välj tillsammans ord och meningar som är viktiga i vardagen.', 'Använd egna foton, till exempel av människor, platser eller saker.', 'Ni kan också spela in röster till personliga rutor tillsammans.', 'Lägg rutor som används ofta så att de är lätta att nå.', 'Prova tillsammans vilken storlek och vilken röst som känns bra.', 'Du kan också förbereda rutor på din egen telefon. Under ”{myData}” finns ”{giveTiles}”. På den andra enheten väljer personen själv vilka hen vill ha.'] },
      { titel: 'Göra det lättare att använda', paragraphs: ['Telefoner har egna hjälpfunktioner, till exempel större text, uppläsning eller styrning med ett reglage. Du hittar dem i enhetens inställningar under ”Hjälpmedel” eller ”Tillgänglighet”.', 'Tap for Words går också att använda med ett tangentbord eller ett externt reglage.'] },
      { titel: 'I samtalet', paragraphs: ['Ge personen tid.', 'Ställ en fråga i taget.', 'Tala i korta, naturliga meningar.', 'Skriv ner viktiga ord, till exempel två eller tre att välja mellan.', 'Låt personen själv bestämma vad hen vill visa eller säga.', 'Att skriva, rita, visa ett foto eller en gest kan också hjälpa er att förstå varandra.'] },
      { titel: 'Välj tillsammans', paragraphs: ['Fråga vad personen vill prata om. Ge personen tid.', 'Om det är svårt att peka, kom först överens om ett tecken för ja och nej. Peka sedan på bilderna en i taget.', 'Fråga om du har förstått rätt. Låt också personen svara något annat.', 'Om inget passar, skriv eller rita tillsammans vad som menas.', 'Öppna tavlan ”{doctor}” tillsammans före ett besök. Prova om ni hittar rätt meningar.'] },
      { titel: 'Viktigt', paragraphs: ['Alla med afasi har olika förmågor och behov.', 'Anpassa appen tillsammans efter de behoven.', 'Tap for Words stödjer kommunikationen i vardagen. Appen ersätter inte logopedi.'] },
    ],
  },
  pl: {
    nav: { hilfe: 'Pomoc', kacheln: 'Rozmowa za pomocą kafelków', eigene: 'Tworzenie własnych kafelków', anordnen: 'Dostosowywanie kafelków', schreiben: 'Pisanie', zeichnen: 'Rysowanie', wort: 'Znajdź słowo', karte: 'Moja karta afazji', ton: 'Brak dźwięku?', install: 'Zainstaluj aplikację', angehoerige: 'Dla bliskich' },
    beschreibung: 'Pomoc do Tap for Words: kafelki, pisanie tekstu, szukanie słów, karta afazji i dźwięk.',
    kacheln: ['Dotknij kafelka.', 'Aplikacja pokazuje go dużym drukiem i czyta tekst.', 'Możesz odsłuchać tekst jeszcze raz.', 'Możesz też pokazać ekran innej osobie.', 'Przyciskami „Wstecz” i „Dalej” pod kafelkami zmieniasz strony.'],
    tafeln: { titel: 'Otwórz inną tablicę', steps: ['Dotknij „{boards}” u góry.', 'Wybierz na przykład „{hospital}”.', 'Dotknij obrazka. Aplikacja pokaże zdanie dużym drukiem i je przeczyta.', 'Do własnej tablicy wrócisz przez „{boards}”, a potem „{back}”.'], after: ['Twoje własne kafelki zostają bez zmian.', 'Aby drukować, dotknij „{printBoard}” w ustawieniach. Tam znajdziesz „{boardPdfs}”. Wybierz tablicę. Plik PDF możesz zapisać lub wydrukować.', 'W każdym pliku PDF jest kod QR. Otwiera on właściwą tablicę na smartfonie.'] },
    eigene: {
      steps: ['Dotknij na dole koła zębatego „{settings}”, a potem „{mineTiles}”.', 'Dotknij „{neu}”.', 'Napisz słowo lub zdanie. Możesz też wybrać zdjęcie.', 'Dotknij „{speichern}”.'],
      after: ['Możesz użyć własnych zdjęć lub obrazków z aplikacji.', 'Zdjęcie bez tekstu też może być kafelkiem.', 'Przyciskiem „{aufnehmen}” Ty lub bliska osoba możecie sami nagrać tekst.', 'Twoje własne kafelki zostają na tym urządzeniu. W ustawieniach, w „{myData}”, możesz utworzyć ich kopię i je przywrócić.', 'Na komputerze możesz też wkleić skopiowany obrazek: Ctrl + V, a na Macu Cmd + V.'],
    },
    anordnen: ['Kafelki możesz dostosować z każdej strony.', 'Dotknij na dole koła zębatego „{settings}”.', 'Potem dotknij „{mineTiles}” na samej górze.', 'Możesz przesuwać kafelki i wybrać ich wielkość.', 'Często używane kafelki połóż tam, gdzie łatwo ich dotknąć.', 'Dotknij „{fertig}”, aby zapisać zmiany.', 'Aby wydrukować kafelki, dotknij „{printBoard}” w ustawieniach.'],
    schreiben: ['Dotknij „{schreiben}” na dole.', 'Napisz to, co chcesz powiedzieć.', 'Możesz odsłuchać tekst lub pokazać go komuś.', '„{largeKeys}” pokazuje duże litery zamiast zwykłej klawiatury.', '„{leeren}” czyści pole. Jeśli wyczyścisz je przez pomyłkę, dotknij „{undo}”.', 'Tekst jest na tabliczce lub kartce? Wiele smartfonów potrafi skopiować tekst ze zdjęcia. Potem wklej go w pole tekstowe.'],
    zeichnen: ['Dotknij „{zeichnen}” na dole.', 'Rysuj lub pisz palcem na polu.', 'Pokaż rysunek rozmówcy.', 'Dzięki „{photo}” możesz też rysować na własnym zdjęciu. Tak pokażesz, o który przedmiot lub które miejsce ci chodzi.', '„{undo}” usuwa ostatnią linię.', '„{restart}” daje puste pole. Jeśli to pomyłka, dotknij „{undo}”.', 'Rysunek zostaje, nawet gdy wyjdziesz ze strony.', 'Rysunek jest zapisywany tylko na tym urządzeniu.', 'Na komputerze możesz też wkleić skopiowany obrazek: Ctrl + V, a na Macu Cmd + V.'],
    karte: ['Karta afazji wyjaśnia innym, że masz afazję.', 'Możesz pokazać kartę na ekranie.', 'Przyciskiem „{bearbeiten}” możesz dodać swoje dane.', 'Możesz też wydrukować kartę („{drucken}”) lub zapisać ją jako obraz („{lockScreen}”).', 'Wpisuj tylko informacje, które chcesz pokazać innym.'],
    wort: {
      so: 'Jak to działa',
      steps: ['Dotknij „{schreiben}”, a potem „{wort}”.', 'Opisz słowo, którego szukasz.', 'Dotknij „{wordButton}”.', '{anbieter} proponuje słowa.'],
      ruecklinks: ['Jeśli słowo jest linkiem, możesz go dotknąć.', 'Tap for Words otworzy się z tym słowem.', 'Możesz je odsłuchać lub zapisać jako kafelek.'],
      important: 'Ważne',
      notices: ['Potrzebny jest internet.', 'Twój opis zostanie wysłany do {anbieter}, gdy dotkniesz „{wordButton}”.', 'Może też pojawić się w historii przeglądarki.', 'Nie wpisuj imion i nazwisk, adresów ani danych o zdrowiu.', 'Propozycje mogą być błędne.', '{anbieter} może poprosić o zalogowanie lub zgodę na pliki cookie.', 'Wszystkie inne funkcje Tap for Words działają bez tej usługi AI.'],
    },
    ton: { notices: ['Sprawdź głośność urządzenia.', 'Sprawdź, czy podłączone są słuchawki lub inne urządzenie audio.', 'W ustawieniach otwórz „{stimme}”.', 'Wybierz inny głos i spróbuj ponownie.'], testen: 'Sprawdź głos' },
    install: {
      intro: ['Możesz otwierać Tap for Words ikoną na ekranie początkowym.', 'Dzięki temu szybciej znajdziesz aplikację.'],
      iphone: ['Otwórz Tap for Words w Safari.', 'Dotknij „Udostępnij”. Na nowszych iPhone’ach najpierw trzech kropek.', 'Wybierz „Do ekranu początkowego”.', 'Dotknij „Dodaj”.'],
      android: ['Otwórz Tap for Words w przeglądarce.', 'Otwórz menu przeglądarki.', 'Wybierz „Zainstaluj aplikację” lub „Dodaj do ekranu głównego”.'],
      fertig: 'Tap for Words jest już zainstalowana.',
      symbol: 'Na wielu urządzeniach z Androidem jest jeszcze szybciej: przytrzymaj ikonę Tap for Words. Możesz wtedy od razu otworzyć na przykład „{card}” lub „{zeichnen}”.',
    },
    angehoerige: [
      { titel: 'Ustawcie razem', paragraphs: ['Wybierzcie razem słowa i zdania ważne na co dzień.', 'Użyjcie własnych zdjęć, na przykład osób, miejsc lub przedmiotów.', 'Możecie też razem nagrać głos do własnych kafelków.', 'Często używane kafelki połóżcie tam, gdzie łatwo ich dotknąć.', 'Sprawdźcie razem, która wielkość kafelków i który głos są wygodne.', 'Możesz też przygotować kafelki na własnym telefonie. W „{myData}” znajdziesz „{giveTiles}”. Na drugim urządzeniu osoba z afazją sama wybiera, które chce mieć.'] },
      { titel: 'Łatwiejsza obsługa', paragraphs: ['Smartfony mają własne ułatwienia, na przykład większy tekst, czytanie na głos lub sterowanie przyciskiem. Znajdziesz je w ustawieniach urządzenia, w „Dostępność” lub „Ułatwienia dostępu”.', 'Tap for Words można też obsługiwać klawiaturą lub zewnętrznym przyciskiem.'] },
      { titel: 'W rozmowie', paragraphs: ['Daj tej osobie czas.', 'Zadawaj po jednym pytaniu.', 'Mów krótkimi, naturalnymi zdaniami.', 'Zapisuj ważne słowa, na przykład dwa lub trzy do wyboru.', 'Pozwól, by sama zdecydowała, co chce pokazać lub powiedzieć.', 'Pisanie, rysowanie, zdjęcie lub gest też pomagają się porozumieć.'] },
      { titel: 'Wybierajcie razem', paragraphs: ['Zapytaj, o czym ta osoba chce rozmawiać. Daj jej czas.', 'Jeśli wskazywanie jest trudne, ustalcie najpierw znak na tak i nie. Potem wskazuj obrazki po kolei.', 'Upewnij się, że dobrze rozumiesz. Dopuść też inną odpowiedź.', 'Jeśli nic nie pasuje, napiszcie lub narysujcie razem, o co chodzi.', 'Przed wizytą otwórzcie razem tablicę „{doctor}”. Sprawdźcie, czy łatwo znaleźć potrzebne zdania.'] },
      { titel: 'Ważne', paragraphs: ['Każda osoba z afazją ma inne możliwości i potrzeby.', 'Razem dopasujcie aplikację do tych potrzeb.', 'Tap for Words wspiera codzienną komunikację. Aplikacja nie zastępuje terapii logopedycznej.'] },
    ],
  },
  tr: {
    nav: { hilfe: 'Yardım', kacheln: 'Kutucuklarla iletişim', eigene: 'Kendi kutucuklarınızı oluşturun', anordnen: 'Kutucukları düzenleyin', schreiben: 'Yazmak', zeichnen: 'Çizmek', wort: 'Kelime bul', karte: 'Afazi kartım', ton: 'Ses yok mu?', install: 'Uygulamayı kur', angehoerige: 'Yakınlar için' },
    beschreibung: 'Tap for Words için yardım: kutucuklar, yazmak, kelime bulmak, afazi kartı ve ses.',
    kacheln: ['Bir kutucuğa dokunun.', 'Uygulama onu büyük gösterir ve yazıyı sesli okur.', 'Yazıyı tekrar okutabilirsiniz.', 'Ekranı birine de gösterebilirsiniz.', 'Sayfalar arasında geçmek için kutucukların altındaki “Önceki” ve “Sonraki” düğmelerini kullanın.'],
    tafeln: { titel: 'Başka bir pano açmak', steps: ['Yukarıdaki “{boards}” düğmesine dokunun.', 'Örneğin “{hospital}” seçin.', 'Bir resme dokunun. Uygulama cümleyi büyük gösterir ve sesli okur.', 'Kendi panonuza dönmek için önce “{boards}”, sonra “{back}” düğmesine dokunun.'], after: ['Kendi kutucuklarınız olduğu gibi kalır.', 'Yazdırmak için ayarlarda “{printBoard}” satırına dokunun. “{boardPdfs}” oradadır. İstediğiniz panoyu seçin. PDF’yi kaydedebilir veya yazdırabilirsiniz.', 'Her PDF’de bir QR kod var. Bu kod, ilgili panoyu akıllı telefonda açar.'] },
    eigene: {
      steps: ['Alttaki dişliye (“{settings}”), sonra “{mineTiles}” satırına dokunun.', '“{neu}” düğmesine dokunun.', 'Bir kelime ya da cümle yazın. Fotoğraf da seçebilirsiniz.', '“{speichern}” düğmesine dokunun.'],
      after: ['Kendi fotoğraflarınızı ya da uygulamadaki resimleri kullanabilirsiniz.', 'Bir fotoğrafı yazı olmadan da kutucuk olarak kaydedebilirsiniz.', '“{aufnehmen}” ile yazıyı siz ya da bir yakınınız kendi sesinizle okuyabilirsiniz.', 'Kendi kutucuklarınız bu cihazda kalır. Ayarlarda “{myData}” bölümünde yedekleyebilir ve geri yükleyebilirsiniz.', 'Bilgisayarda kopyaladığınız bir resmi yapıştırabilirsiniz: Ctrl + V ile, Mac’te Cmd + V ile.'],
    },
    anordnen: ['Kutucuklarınızı her sayfadan düzenleyebilirsiniz.', 'Alttaki dişliye (“{settings}”) dokunun.', 'Sonra en üstteki “{mineTiles}” satırına dokunun.', 'Kutucukları taşıyabilir ve büyüklüklerini seçebilirsiniz.', 'Sık kullandığınız kutucukları kolay ulaşılan yerlere koyun.', 'Değişiklikleri kaydetmek için “{fertig}” düğmesine dokunun.', 'Kutucuklarınızı yazdırmak için ayarlarda “{printBoard}” satırına dokunun.'],
    schreiben: ['Aşağıdaki “{schreiben}” düğmesine dokunun.', 'Söylemek istediğinizi yazın.', 'Yazıyı sesli okutabilir ya da birine gösterebilirsiniz.', '“{largeKeys}” standart klavye yerine büyük harfler gösterir.', '“{leeren}” alanı boşaltır. Yanlışlıkla olduysa “{undo}” düğmesine dokunun.', 'Yazı bir tabelada ya da kâğıtta mı? Birçok akıllı telefon fotoğraftaki yazıyı kopyalayabilir. Sonra metin alanına yapıştırın.'],
    zeichnen: ['Aşağıdaki “{zeichnen}” düğmesine dokunun.', 'Alana parmağınızla çizin ya da yazın.', 'Çizimi karşınızdaki kişiye gösterin.', '“{photo}” ile kendi fotoğrafınızın üzerine de çizebilirsiniz. Böylece hangi nesneyi ya da hangi yeri kastettiğinizi gösterebilirsiniz.', '“{undo}” son çizgiyi siler.', '“{restart}” size boş bir alan verir. Yanlışlıkla olduysa “{undo}” düğmesine dokunun.', 'Sayfadan çıksanız da çizim kalır.', 'Çizim yalnızca bu cihazda kayıtlıdır.', 'Bilgisayarda kopyaladığınız bir resmi yapıştırabilirsiniz: Ctrl + V ile, Mac’te Cmd + V ile.'],
    karte: ['Afazi kartı, başkalarına afaziniz olduğunu anlatır.', 'Kartı ekranınızda gösterebilirsiniz.', '“{bearbeiten}” ile kişisel bilgilerinizi ekleyebilirsiniz.', 'Kartı yazdırabilir (“{drucken}”) ya da resim olarak kaydedebilirsiniz (“{lockScreen}”).', 'Yalnızca başkalarının görmesini istediğiniz bilgileri yazın.'],
    wort: {
      so: 'Nasıl çalışır',
      steps: ['“{schreiben}”, sonra “{wort}” düğmesine dokunun.', 'Aradığınız kelimeyi tarif edin.', '“{wordButton}” düğmesine dokunun.', '{anbieter} uygun kelimeler önerir.'],
      ruecklinks: ['Bir kelime bağlantı olarak görünüyorsa ona dokunabilirsiniz.', 'O zaman Tap for Words bu kelimeyle açılır.', 'Kelimeyi sesli okutabilir ya da kutucuk olarak kaydedebilirsiniz.'],
      important: 'Önemli',
      notices: ['Bunun için internet gerekir.', '“{wordButton}” düğmesine dokunduğunuzda tarifiniz {anbieter} hizmetine gönderilir.', 'Tarif, tarayıcı geçmişinizde de görünebilir.', 'Ad, adres ya da sağlık bilgisi yazmayın.', 'Öneriler yanlış olabilir.', '{anbieter} oturum açmanızı ya da çerezleri kabul etmenizi isteyebilir.', 'Tap for Words uygulamasının diğer tüm özelliklerini bu yapay zekâ hizmeti olmadan kullanabilirsiniz.'],
    },
    ton: { notices: ['Cihazınızın ses düzeyini kontrol edin.', 'Kulaklık ya da başka bir ses cihazı bağlı mı, kontrol edin.', 'Ayarlarda “{stimme}” bölümünü açın.', 'Başka bir ses seçin ve tekrar deneyin.'], testen: 'Sesi dene' },
    install: {
      intro: ['Tap for Words uygulamasını ana ekranınızdaki bir simgeyle açabilirsiniz.', 'Böylece uygulamayı daha hızlı bulursunuz.'],
      iphone: ['Tap for Words sayfasını Safari ile açın.', '“Paylaş” düğmesine dokunun. Yeni iPhone’larda önce üç noktaya dokunun.', '“Ana Ekrana Ekle” seçeneğini seçin.', '“Ekle” düğmesine dokunun.'],
      android: ['Tap for Words sayfasını tarayıcınızda açın.', 'Tarayıcı menüsünü açın.', '“Uygulamayı yükle” ya da “Ana ekrana ekle” seçeneğini seçin.'],
      fertig: 'Tap for Words zaten kurulu.',
      symbol: 'Birçok Android cihazda daha da hızlı: Tap for Words simgesine basılı tutun. Örneğin “{card}” ya da “{zeichnen}” sayfasını doğrudan açabilirsiniz.',
    },
    angehoerige: [
      { titel: 'Birlikte hazırlayın', paragraphs: ['Günlük hayatta önemli olan kelimeleri ve cümleleri birlikte seçin.', 'Kişisel fotoğraflar kullanın, örneğin kişilerin, yerlerin ya da eşyaların fotoğraflarını.', 'Kişisel kutucuklar için birlikte ses kaydı da yapabilirsiniz.', 'Sık kullanılan kutucukları kolay ulaşılan yerlere koyun.', 'Hangi kutucuk boyunun ve hangi sesin iyi geldiğini birlikte deneyin.', 'Kutucukları kendi telefonunuzda da hazırlayabilirsiniz. “{myData}” altında “{giveTiles}” bulunur. Diğer cihazda hangilerini istediğini kişi kendisi seçer.'] },
      { titel: 'Kullanımı kolaylaştırma', paragraphs: ['Akıllı telefonların kendi yardımcı özellikleri vardır: örneğin daha büyük yazı, sesli okuma ya da düğmeyle kontrol. Bunları cihazın ayarlarında “Erişilebilirlik” bölümünde bulabilirsiniz.', 'Tap for Words klavyeyle ya da harici bir düğmeyle de kullanılabilir.'] },
      { titel: 'Konuşurken', paragraphs: ['Kişiye zaman tanıyın.', 'Her seferinde tek bir soru sorun.', 'Kısa ve doğal cümlelerle konuşun.', 'Önemli kelimeleri yazın, örneğin seçmesi için iki ya da üç kelime.', 'Ne göstereceğine ya da söyleyeceğine kişi kendisi karar versin.', 'Yazmak, çizmek, bir fotoğraf ya da el hareketi de anlaşmaya yardım edebilir.'] },
      { titel: 'Birlikte seçin', paragraphs: ['Kişiye ne hakkında konuşmak istediğini sorun. Ona zaman tanıyın.', 'Göstermek zorsa önce evet ve hayır için bir işaret kararlaştırın. Sonra resimleri tek tek gösterin.', 'Doğru anlayıp anlamadığınızı sorun. Başka bir yanıta da izin verin.', 'Hiçbiri uymuyorsa, ne demek istendiğini birlikte yazın veya çizin.', 'Randevudan önce “{doctor}” panosunu birlikte açın. Uygun cümleleri bulup bulamadığınızı deneyin.'] },
      { titel: 'Önemli', paragraphs: ['Afazisi olan her kişinin becerileri ve ihtiyaçları farklıdır.', 'Uygulamayı bu ihtiyaçlara göre birlikte düzenleyin.', 'Tap for Words günlük iletişimi destekler. Uygulama, dil ve konuşma terapisinin yerini tutmaz.'] },
    ],
  },
  uk: {
    nav: { hilfe: 'Довідка', kacheln: 'Спілкуватися за допомогою плиток', eigene: 'Створити власні плитки', anordnen: 'Змінити плитки', schreiben: 'Писати', zeichnen: 'Малювати', wort: 'Знайти слово', karte: 'Моя картка афазії', ton: 'Немає звуку?', install: 'Установити застосунок', angehoerige: 'Для близьких' },
    beschreibung: 'Довідка для Tap for Words: плитки, письмо, пошук слів, картка афазії та звук.',
    kacheln: ['Торкніться плитки.', 'Застосунок покаже її великою й озвучить текст.', 'Текст можна озвучити ще раз.', 'Екран можна комусь показати.', 'Кнопки «Назад» і «Далі» під плитками відкривають інші сторінки.'],
    tafeln: { titel: 'Відкрити іншу дошку', steps: ['Торкніться «{boards}» угорі.', 'Виберіть, наприклад, «{hospital}».', 'Торкніться картинки. Застосунок покаже речення великим і озвучить його.', 'Щоб повернутися до своєї дошки, торкніться «{boards}», а потім «{back}».'], after: ['Ваші власні плитки збережуться.', 'Щоб надрукувати, торкніться «{printBoard}» у налаштуваннях. Там є «{boardPdfs}». Виберіть потрібну дошку. PDF можна зберегти або надрукувати.', 'У кожному PDF є QR-код. Він відкриває потрібну дошку на смартфоні.'] },
    eigene: {
      steps: ['Торкніться шестерні «{settings}» унизу, потім «{mineTiles}».', 'Торкніться «{neu}».', 'Напишіть слово або речення. Можна також вибрати фото.', 'Торкніться «{speichern}».'],
      after: ['Можна використовувати власні фото або малюнки із застосунку.', 'Фото можна зберегти як плитку і без тексту.', 'За допомогою «{aufnehmen}» Ви або хтось із близьких можете самі озвучити текст.', 'Ваші плитки залишаються на цьому пристрої. Зберегти копію та відновити її можна в налаштуваннях, у розділі «{myData}».', 'На комп’ютері можна також вставити скопійовану картинку: Ctrl + V, а на Mac Cmd + V.'],
    },
    anordnen: ['Плитки можна змінити з будь-якої сторінки.', 'Торкніться шестерні «{settings}» унизу.', 'Потім торкніться «{mineTiles}» на самому верху.', 'Плитки можна пересувати, а також вибрати їхній розмір.', 'Поставте плитки, які часто потрібні, туди, де їх легко дістати.', 'Торкніться «{fertig}», щоб зберегти зміни.', 'Щоб надрукувати плитки, торкніться в налаштуваннях «{printBoard}».'],
    schreiben: ['Торкніться «{schreiben}» унизу.', 'Напишіть, що хочете сказати.', 'Текст можна озвучити або комусь показати.', '«{largeKeys}» показує великі літери замість звичайної клавіатури.', '«{leeren}» очищає поле. Якщо це сталося випадково, торкніться «{undo}».', 'Текст на вивісці чи папірці? Багато смартфонів можуть скопіювати текст із фото. Потім вставте його в текстове поле.'],
    zeichnen: ['Торкніться «{zeichnen}» унизу.', 'Малюйте або пишіть пальцем на полі.', 'Покажіть малюнок співрозмовнику.', 'За допомогою «{photo}» Ви можете малювати й на власному фото. Так Ви можете показати, який предмет або яке місце маєте на увазі.', '«{undo}» прибирає останню лінію.', '«{restart}» дає порожнє поле. Якщо це сталося випадково, торкніться «{undo}».', 'Малюнок залишиться, навіть якщо Ви закриєте сторінку.', 'Малюнок збережено лише на цьому пристрої.', 'На комп’ютері можна також вставити скопійовану картинку: Ctrl + V, а на Mac Cmd + V.'],
    karte: ['Картка афазії пояснює іншим, що у Вас афазія.', 'Картку можна показати на екрані.', 'За допомогою «{bearbeiten}» можна додати особисті дані.', 'Картку можна також надрукувати («{drucken}») або зберегти як зображення («{lockScreen}»).', 'Вказуйте лише те, що можуть бачити інші.'],
    wort: {
      so: 'Як це працює',
      steps: ['Торкніться «{schreiben}», потім «{wort}».', 'Опишіть слово, яке шукаєте.', 'Торкніться «{wordButton}».', '{anbieter} запропонує відповідні слова.'],
      ruecklinks: ['Якщо слово показано як посилання, його можна торкнутися.', 'Тоді Tap for Words відкриється з цим словом.', 'Його можна озвучити або зберегти як плитку.'],
      important: 'Важливо',
      notices: ['Для цього потрібен інтернет.', 'Ваш опис буде надіслано до {anbieter}, коли Ви торкнетеся «{wordButton}».', 'Він може залишитися і в історії браузера.', 'Не вводьте імен, адрес чи даних про здоров’я.', 'Пропозиції можуть бути хибними.', '{anbieter} може попросити увійти або прийняти файли cookie.', 'Усіма іншими функціями Tap for Words можна користуватися без цього сервісу.'],
    },
    ton: { notices: ['Перевірте гучність пристрою.', 'Перевірте, чи не підключено навушники або інший аудіопристрій.', 'Відкрийте «{stimme}» у налаштуваннях.', 'Виберіть інший голос і спробуйте ще раз.'], testen: 'Перевірити голос' },
    install: {
      intro: ['Tap for Words можна відкривати значком на початковому екрані.', 'Так Ви швидше знайдете застосунок.'],
      iphone: ['Відкрийте Tap for Words у Safari.', 'Торкніться «Поширити». На новіших iPhone спершу торкніться трьох крапок.', 'Виберіть «На Початковий екран».', 'Торкніться «Додати».'],
      android: ['Відкрийте Tap for Words у браузері.', 'Відкрийте меню браузера.', 'Виберіть «Установити додаток» або «Додати на головний екран».'],
      fertig: 'Tap for Words уже встановлено.',
      symbol: 'На багатьох пристроях Android можна ще швидше: натисніть і утримуйте значок Tap for Words. Так можна одразу відкрити, наприклад, «{card}» або «{zeichnen}».',
    },
    angehoerige: [
      { titel: 'Налаштуйте разом', paragraphs: ['Разом виберіть слова й речення, важливі у щоденному житті.', 'Використовуйте особисті фото, наприклад людей, місць або речей.', 'Для власних плиток можна разом записати голос.', 'Поставте плитки, які часто потрібні, туди, де їх легко дістати.', 'Разом спробуйте, який розмір плиток і який голос підходять.', 'Плитки можна підготувати й на своєму телефоні. У розділі «{myData}» є «{giveTiles}». На іншому пристрої людина сама вибирає, які з них хоче мати.'] },
      { titel: 'Полегшити користування', paragraphs: ['Смартфони мають власні допоміжні функції: наприклад, більший текст, читання вголос або керування кнопкою. Вони є в налаштуваннях пристрою, у розділі «Доступність» або «Спеціальні можливості».', 'Tap for Words можна користуватися також із клавіатурою або зовнішньою кнопкою.'] },
      { titel: 'У розмові', paragraphs: ['Дайте людині час.', 'Ставте по одному запитанню.', 'Говоріть короткими, природними реченнями.', 'Записуйте важливі слова, наприклад два або три на вибір.', 'Нехай людина сама вирішує, що показати чи сказати.', 'Письмо, малюнок, фото або жест теж можуть допомогти порозумітися.'] },
      { titel: 'Вибирайте разом', paragraphs: ['Запитайте, про що людина хоче поговорити. Дайте їй час.', 'Якщо показувати важко, спершу домовтеся про знак для «так» і «ні». Потім показуйте на картинки одну за одною.', 'Уточніть, чи Ви правильно зрозуміли. Прийміть і іншу відповідь.', 'Якщо нічого не підходить, разом напишіть або намалюйте, що мається на увазі.', 'Перед візитом разом відкрийте дошку «{doctor}». Спробуйте, чи вдається знайти потрібні речення.'] },
      { titel: 'Важливо', paragraphs: ['Кожна людина з афазією має свої можливості й потреби.', 'Разом пристосуйте застосунок до цих потреб.', 'Tap for Words підтримує щоденне спілкування. Застосунок не замінює логопедичної терапії.'] },
    ],
  },
  ru: {
    nav: { hilfe: 'Справка', kacheln: 'Общаться с помощью плиток', eigene: 'Создать свои плитки', anordnen: 'Изменить плитки', schreiben: 'Писать', zeichnen: 'Рисовать', wort: 'Найти слово', karte: 'Моя карточка афазии', ton: 'Нет звука?', install: 'Установить приложение', angehoerige: 'Для близких' },
    beschreibung: 'Справка для Tap for Words: плитки, письмо, поиск слов, карточка афазии и звук.',
    kacheln: ['Коснитесь плитки.', 'Приложение покажет её крупно и озвучит текст.', 'Текст можно озвучить ещё раз.', 'Экран можно кому-нибудь показать.', 'Кнопки «Назад» и «Дальше» под плитками открывают другие страницы.'],
    tafeln: { titel: 'Открыть другую доску', steps: ['Нажмите «{boards}» вверху.', 'Выберите, например, «{hospital}».', 'Нажмите на картинку. Приложение покажет фразу крупно и озвучит её.', 'Чтобы вернуться к своей доске, нажмите «{boards}», а затем «{back}».'], after: ['Ваши собственные плитки сохранятся.', 'Чтобы распечатать, коснитесь «{printBoard}» в настройках. Там есть «{boardPdfs}». Выберите нужную доску. PDF можно сохранить или распечатать.', 'В каждом PDF есть QR-код. Он открывает нужную доску на смартфоне.'] },
    eigene: {
      steps: ['Коснитесь шестерёнки «{settings}» внизу, затем «{mineTiles}».', 'Коснитесь «{neu}».', 'Напишите слово или предложение. Можно также выбрать фото.', 'Коснитесь «{speichern}».'],
      after: ['Можно использовать свои фото или картинки из приложения.', 'Фото можно сохранить как плитку и без текста.', 'С помощью «{aufnehmen}» вы или кто-то из близких можете сами озвучить текст.', 'Ваши плитки остаются на этом устройстве. Сохранить копию и восстановить её можно в настройках, в разделе «{myData}».', 'На компьютере можно также вставить скопированную картинку: Ctrl + V, а на Mac Cmd + V.'],
    },
    anordnen: ['Плитки можно изменить с любой страницы.', 'Коснитесь шестерёнки «{settings}» внизу.', 'Затем коснитесь «{mineTiles}» в самом верху.', 'Плитки можно передвигать, а также выбрать их размер.', 'Поставьте плитки, которые часто нужны, туда, где их легко достать.', 'Коснитесь «{fertig}», чтобы сохранить изменения.', 'Чтобы распечатать плитки, коснитесь в настройках «{printBoard}».'],
    schreiben: ['Коснитесь «{schreiben}» внизу.', 'Напишите, что хотите сказать.', 'Текст можно озвучить или кому-нибудь показать.', '«{largeKeys}» показывает большие буквы вместо обычной клавиатуры.', '«{leeren}» очищает поле. Если это вышло случайно, коснитесь «{undo}».', 'Текст на вывеске или листке? Многие смартфоны умеют копировать текст с фото. Затем вставьте его в текстовое поле.'],
    zeichnen: ['Коснитесь «{zeichnen}» внизу.', 'Рисуйте или пишите пальцем на поле.', 'Покажите рисунок собеседнику.', 'С помощью «{photo}» вы можете рисовать и на своём фото. Так вы можете показать, какой предмет или какое место вы имеете в виду.', '«{undo}» убирает последнюю линию.', '«{restart}» даёт пустое поле. Если это вышло случайно, коснитесь «{undo}».', 'Рисунок останется, даже если вы закроете страницу.', 'Рисунок сохранён только на этом устройстве.', 'На компьютере можно также вставить скопированную картинку: Ctrl + V, а на Mac Cmd + V.'],
    karte: ['Карточка афазии объясняет другим, что у вас афазия.', 'Карточку можно показать на экране.', 'С помощью «{bearbeiten}» можно добавить личные данные.', 'Карточку можно также распечатать («{drucken}») или сохранить как картинку («{lockScreen}»).', 'Указывайте только то, что могут видеть другие.'],
    wort: {
      so: 'Как это работает',
      steps: ['Коснитесь «{schreiben}», затем «{wort}».', 'Опишите слово, которое ищете.', 'Коснитесь «{wordButton}».', '{anbieter} предложит подходящие слова.'],
      ruecklinks: ['Если слово показано как ссылка, его можно коснуться.', 'Тогда Tap for Words откроется с этим словом.', 'Его можно озвучить или сохранить как плитку.'],
      important: 'Важно',
      notices: ['Для этого нужен интернет.', 'Ваше описание будет отправлено в {anbieter}, когда вы коснётесь «{wordButton}».', 'Оно может остаться и в истории браузера.', 'Не вводите имён, адресов или данных о здоровье.', 'Предложения могут быть ошибочными.', '{anbieter} может попросить войти или принять файлы cookie.', 'Всеми другими функциями Tap for Words можно пользоваться без этого сервиса.'],
    },
    ton: { notices: ['Проверьте громкость устройства.', 'Проверьте, не подключены ли наушники или другое аудиоустройство.', 'Откройте «{stimme}» в настройках.', 'Выберите другой голос и попробуйте ещё раз.'], testen: 'Проверить голос' },
    install: {
      intro: ['Tap for Words можно открывать значком на главном экране.', 'Так вы быстрее найдёте приложение.'],
      iphone: ['Откройте Tap for Words в Safari.', 'Коснитесь «Поделиться». На новых iPhone сначала коснитесь трёх точек.', 'Выберите «На экран „Домой“».', 'Коснитесь «Добавить».'],
      android: ['Откройте Tap for Words в браузере.', 'Откройте меню браузера.', 'Выберите «Установить приложение» или «Добавить на главный экран».'],
      fertig: 'Tap for Words уже установлено.',
      symbol: 'На многих устройствах Android можно ещё быстрее: нажмите и удерживайте значок Tap for Words. Так можно сразу открыть, например, «{card}» или «{zeichnen}».',
    },
    angehoerige: [
      { titel: 'Настройте вместе', paragraphs: ['Вместе выберите слова и предложения, важные в повседневной жизни.', 'Используйте личные фото, например людей, мест или вещей.', 'Для своих плиток можно вместе записать голос.', 'Поставьте плитки, которые часто нужны, туда, где их легко достать.', 'Вместе попробуйте, какой размер плиток и какой голос подходят.', 'Плитки можно подготовить и на своём телефоне. В разделе «{myData}» есть «{giveTiles}». На другом устройстве человек сам выбирает, какие из них хочет получить.'] },
      { titel: 'Сделать использование проще', paragraphs: ['У смартфонов есть свои вспомогательные функции: например, крупный текст, чтение вслух или управление кнопкой. Они находятся в настройках устройства, в разделе «Универсальный доступ» или «Специальные возможности».', 'Tap for Words можно пользоваться и с клавиатурой или внешней кнопкой.'] },
      { titel: 'В разговоре', paragraphs: ['Дайте человеку время.', 'Задавайте по одному вопросу.', 'Говорите короткими, естественными предложениями.', 'Записывайте важные слова, например два или три на выбор.', 'Пусть человек сам решает, что показать или сказать.', 'Письмо, рисунок, фото или жест тоже могут помочь понять друг друга.'] },
      { titel: 'Выбирайте вместе', paragraphs: ['Спросите, о чём человек хочет поговорить. Дайте ему время.', 'Если показывать трудно, сначала договоритесь о знаке для «да» и «нет». Затем показывайте на картинки по очереди.', 'Уточните, правильно ли вы поняли. Примите и другой ответ.', 'Если ничего не подходит, вместе напишите или нарисуйте, что имеется в виду.', 'Перед приёмом вместе откройте доску «{doctor}». Проверьте, удаётся ли найти нужные фразы.'] },
      { titel: 'Важно', paragraphs: ['У каждого человека с афазией свои возможности и потребности.', 'Вместе настройте приложение под эти потребности.', 'Tap for Words помогает в повседневном общении. Приложение не заменяет занятий с логопедом.'] },
    ],
  },
  zh: {
    nav: { hilfe: '帮助', kacheln: '用图卡沟通', eigene: '制作自己的图卡', anordnen: '调整图卡', schreiben: '写字', zeichnen: '画画', wort: '找词', karte: '我的失语症卡片', ton: '没有声音？', install: '安装应用', angehoerige: '给家人' },
    beschreibung: 'Tap for Words 的帮助：图卡、写字、找词、失语症卡片和声音。',
    kacheln: ['点一张图卡。', '应用会大字显示，并读出文字。', '可以再读一遍。', '可以把屏幕给别人看。', '图卡下面的“上一页”和“下一页”会打开其他页面。'],
    tafeln: { titel: '打开另一块沟通板', steps: ['点上方的“{boards}”。', '例如选择“{hospital}”。', '点一张图片。应用会大字显示句子，并读出来。', '要回到自己的沟通板，先点“{boards}”，再点“{back}”。'], after: ['您自己的图卡会保留。', '想打印，请在设置里点“{printBoard}”，那里有“{boardPdfs}”。选择需要的沟通板，可以保存或打印 PDF。', '每个 PDF 上都有二维码，用手机扫一扫就能打开对应的沟通板。'] },
    eigene: {
      steps: ['点下方的齿轮“{settings}”，然后点“{mineTiles}”。', '点“{neu}”。', '写一个词或一句话。也可以选一张照片。', '点“{speichern}”。'],
      after: ['可以用自己的照片，也可以用应用里的图片。', '照片也可以不配文字，直接存成图卡。', '点“{aufnehmen}”，您或家人可以自己录音。', '您的图卡只留在这台设备上。备份和恢复在设置里的“{myData}”。', '在电脑上，也可以粘贴复制好的图片：按 Ctrl + V，Mac 上按 Cmd + V。'],
    },
    anordnen: ['在任何一页都可以调整图卡。', '点下方的齿轮“{settings}”。', '然后点最上面的“{mineTiles}”。', '可以移动图卡，也可以选择图卡大小。', '把常用的图卡放在容易点到的地方。', '点“{fertig}”保存修改。', '想打印图卡，请在设置里点“{printBoard}”。'],
    schreiben: ['点下面的“{schreiben}”。', '写下您想说的话。', '用设备的键盘输入，拼音或手写都可以。', '可以读出来，也可以给别人看。', '“{leeren}”会清空文字。如果点错了，请点“{undo}”。', '文字在牌子或纸条上？很多手机可以从照片里复制文字，然后粘贴到输入框里。'],
    zeichnen: ['点下面的“{zeichnen}”。', '用手指在画板上画或写。', '把画给对方看。', '点“{photo}”，您也可以在自己的照片上画。这样可以指出您说的是哪个东西或哪个地方。', '“{undo}”会去掉最后一笔。', '“{restart}”会给您一块空白画板。如果点错了，请点“{undo}”。', '离开这一页后，画还在。', '画只保存在这台设备上。', '在电脑上，也可以粘贴复制好的图片：按 Ctrl + V，Mac 上按 Cmd + V。'],
    karte: ['失语症卡片告诉别人您有失语症。', '可以在屏幕上显示卡片。', '点“{bearbeiten}”可以添加个人信息。', '也可以打印卡片（“{drucken}”），或存成图片（“{lockScreen}”）。', '只写可以让别人看到的内容。'],
    wort: {
      so: '怎么用',
      steps: ['点“{schreiben}”，然后点“{wort}”。', '描述您要找的词。', '点“{wordButton}”。', '{anbieter} 会给出合适的词。'],
      ruecklinks: ['如果词显示为链接，可以点它。', 'Tap for Words 会打开并显示这个词。', '可以读出来，或存成图卡。'],
      important: '请注意',
      notices: ['这需要网络。', '点“{wordButton}”时，您的描述会发送到 {anbieter}。', '描述也可能留在浏览器历史记录里。', '不要写姓名、地址或健康信息。', '建议的词可能不对。', '{anbieter} 可能会要求登录或接受 Cookie。', '不用这个服务，也能使用 Tap for Words 的所有其他功能。'],
    },
    ton: { notices: ['检查设备的音量。', '检查是否连着耳机或其他音频设备。', '在设置里打开“{stimme}”。', '换一个声音再试试。'], testen: '试听声音' },
    install: {
      intro: ['可以从主屏幕的图标打开 Tap for Words。', '这样更容易找到应用。'],
      iphone: ['用 Safari 打开 Tap for Words。', '点“共享”。新款 iPhone 上请先点三个点。', '选“添加到主屏幕”。', '点“添加”。'],
      android: ['用浏览器打开 Tap for Words。', '打开浏览器菜单。', '选“安装应用”或“添加到主屏幕”。'],
      fertig: 'Tap for Words 已经安装。',
      symbol: '在很多安卓设备上还有更快的方法：长按 Tap for Words 的图标，就可以直接打开“{card}”或“{zeichnen}”等。',
    },
    angehoerige: [
      { titel: '一起设置', paragraphs: ['一起选出日常生活中重要的词和句子。', '使用自己的照片，例如家人、地方或物品。', '可以一起为自己的图卡录音。', '把常用的图卡放在容易点到的地方。', '一起试试哪种图卡大小和声音合适。', '也可以在您自己的手机上准备图卡。在“{myData}”里有“{giveTiles}”。在另一台设备上，由本人选择想要哪些。'] },
      { titel: '让操作更轻松', paragraphs: ['手机自带辅助功能，例如放大文字、朗读屏幕或用外接开关控制。可以在设备的设置里找到，名称是“辅助功能”或“无障碍”。', 'Tap for Words 也可以用键盘或外接开关操作。'] },
      { titel: '说话的时候', paragraphs: ['给对方时间。', '一次只问一个问题。', '请用简短、自然的句子说话。', '把重要的词写下来，例如写两三个词让对方选。', '让对方自己决定想给您看什么、说什么。', '写字、画画、照片或手势也能帮助沟通。'] },
      { titel: '一起选择', paragraphs: ['问问对方想谈什么，给对方时间。', '如果指图有困难，先约定表示“是”和“不是”的动作，然后逐张指图片。', '确认自己有没有理解对，也允许对方给出别的回答。', '如果都不合适，就一起写出来或画出来。', '看医生之前，一起打开“{doctor}”沟通板，试试能不能找到合适的句子。'] },
      { titel: '请注意', paragraphs: ['每位失语症人士的能力和需要都不一样。', '请一起按这些需要设置应用。', 'Tap for Words 帮助日常沟通，不能代替言语治疗。'] },
    ],
  },
};

function fill<T>(value: T, values: Record<string, string>): T {
  if (typeof value === 'string') return fillProvider(value.replace(/\{(\w+)\}/g, (whole, name: string) => values[name] ?? whole)) as T;
  if (Array.isArray(value)) return value.map((w) => fill(w, values)) as T;
  return Object.fromEntries(Object.entries(value as object).map(([k, w]) => [k, fill(w, values)])) as T;
}

export function helpTexts(language: Language): HelpTexts {
  const f = appContent(language);
  const z = DRAW_TEXTS[language];
  const b = BOARD_TEXTS[language];
  return fill(RAW[language], {
    boards: b.boards,
    back: f.frame.zurueck,
    boardPdfs: b.pdfs,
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
    mineTiles: z.mineTiles,
    myData: DATA_TEXTS[language].titel,
    giveTiles: TILE_SHARE_TEXTS[language].give,
    card: f.boardPage.cardShort,
    printBoard: f.boardTools.drucken,
    largeKeys: f.writePage.largeKeys,
    wort: f.writePage.wortFinden.titel,
    wordButton: fillProvider(f.writePage.wortFinden.knopf),
    bearbeiten: f.cardPage.bearbeiten,
    drucken: f.cardPage.drucken,
    lockScreen: f.cardPage.lockScreen,
    stimme: f.helpPage.areas.ton.titel,
  });
}

export const TOPICS = ['hilfeKacheln', 'hilfeEigene', 'hilfeAnordnen', 'hilfeSchreiben', 'hilfeZeichnen', 'hilfeKarte', 'angehoerige'] as const;
export type Topic = (typeof TOPICS)[number];
