/**
 * Texte des Hilfebereichs (Einstellungen > Hilfe). Deutsch ist die inhaltliche Referenz.
 * Platzhalter in geschweiften Klammern sind Beschriftungen der App: So heißt ein Knopf in der Hilfe nie anders als auf dem Bildschirm.
 */
import type { Sprache } from './sprechhilfe-basen';
import { sprechhilfe } from './sprechhilfe';
import { fuelleAnbieter } from './sprechhilfe-wortfinden';
import { ZEICHNEN_TEXTE } from './sprechhilfe-zeichnen-texte';

export interface HilfeTexte {
  nav: Record<'hilfe' | 'kacheln' | 'eigene' | 'anordnen' | 'schreiben' | 'zeichnen' | 'wort' | 'karte' | 'ton' | 'install' | 'angehoerige', string>;
  beschreibung: string;
  kacheln: string[];
  eigene: { schritte: string[]; danach: string[] };
  anordnen: string[];
  schreiben: string[];
  zeichnen: string[];
  karte: string[];
  wort: { so: string; schritte: string[]; ruecklinks: string[]; wichtig: string; hinweise: string[] };
  ton: { hinweise: string[]; testen: string };
  install: { einleitung: string[]; iphone: string[]; android: string[]; fertig: string };
  angehoerige: { titel: string; absaetze: string[] }[];
}

const ROH: Record<Sprache, HilfeTexte> = {
  de: {
    nav: { hilfe: 'Hilfe', kacheln: 'Mit Kacheln sprechen', eigene: 'Eigene Kacheln erstellen', anordnen: 'Kacheln anordnen', schreiben: 'Schreiben', zeichnen: 'Zeichnen', wort: 'Ein Wort finden', karte: 'Meine Aphasiekarte', ton: 'Kein Ton?', install: 'App installieren', angehoerige: 'Für Angehörige' },
    beschreibung: 'Hilfe zu Tap for Words: Kacheln, Text schreiben, Wörter finden, Aphasiekarte und Ton.',
    kacheln: ['Tippen Sie auf eine Kachel.', 'Die App zeigt den Inhalt groß an und liest den Text vor.', 'Sie können den Text noch einmal vorlesen lassen.', 'Sie können den Bildschirm auch jemandem zeigen.', 'Mit „{davor}“ und „{weiter}“ wechseln Sie zwischen den Seiten Ihrer Kacheln.', 'Das Haus neben der Seitenzahl bringt Sie mit einem Tipp zurück zur ersten Seite.'],
    eigene: {
      schritte: ['Tippen Sie unten auf das Zahnrad „{einstellungen}“ und dann auf „{meineKacheln}“.', 'Tippen Sie auf „{neu}“.', 'Schreiben Sie ein Wort oder einen Satz. Sie können auch ein Foto auswählen.', 'Tippen Sie auf „{speichern}“.'],
      danach: ['Sie können eigene Fotos oder die Bilder der App verwenden.', 'Ein Foto kann auch ohne Text als Kachel gespeichert werden.', 'Die „{vorschlaege}“ helfen Ihnen, passende Texte zu finden.'],
    },
    anordnen: ['Sie können Ihre Kacheln von jeder Seite aus anpassen.', 'Tippen Sie unten auf das Zahnrad „{einstellungen}“.', 'Tippen Sie dann ganz oben auf „{meineKacheln}“.', 'Sie können Kacheln verschieben und wählen, wie groß sie sind.', 'Legen Sie häufig benötigte Kacheln an gut erreichbare Stellen.', 'Tippen Sie auf „{fertig}“, um Ihre Änderungen zu speichern.'],
    schreiben: ['Tippen Sie unten auf „{schreiben}“.', 'Schreiben Sie, was Sie sagen möchten.', 'Sie können den Text vorlesen lassen oder jemandem zeigen.', '„{grosseTasten}“ zeigt große Buchstaben statt der normalen Tastatur.', '„{leeren}“ macht das Feld leer. Haben Sie aus Versehen geleert, tippen Sie auf „{rueckgaengig}“.'],
    zeichnen: ['Tippen Sie unten auf „{zeichnen}“.', 'Zeichnen oder schreiben Sie mit dem Finger auf die Fläche.', 'Zeigen Sie die Zeichnung Ihrem Gegenüber.', '„{rueckgaengig}“ entfernt den letzten Strich.', '„{leeren}“ macht die Fläche leer. Haben Sie aus Versehen geleert, tippen Sie auf „{rueckgaengig}“.', 'Die Zeichnung bleibt nur auf diesem Gerät, bis Sie die Fläche leeren.'],
    karte: ['Die Aphasiekarte erklärt anderen Menschen, dass Sie Aphasie haben.', 'Sie können die Karte auf Ihrem Bildschirm zeigen.', 'Mit „{bearbeiten}“ können Sie Ihre persönlichen Angaben ergänzen.', 'Sie können die Karte auch ausdrucken („{drucken}“) oder als Bild speichern („{sperrbild}“).', 'Tragen Sie nur Informationen ein, die Sie anderen Menschen zeigen möchten.'],
    wort: {
      so: 'So geht es',
      schritte: ['Tippen Sie auf „{schreiben}“, dann auf „{wort}“.', 'Beschreiben Sie das Wort, das Sie suchen.', 'Tippen Sie auf „{wortKnopf}“.', '{anbieter} schlägt Ihnen passende Wörter vor.'],
      ruecklinks: ['Wenn ein Wort als Link angezeigt wird, können Sie darauf tippen.', 'Tap for Words öffnet sich dann mit diesem Wort.', 'Sie können es vorlesen lassen oder als Kachel speichern.'],
      wichtig: 'Wichtig',
      hinweise: ['Sie brauchen dafür Internet.', 'Ihre Beschreibung wird an {anbieter} gesendet, wenn Sie auf „{wortKnopf}“ tippen.', 'Sie kann auch im Browserverlauf erscheinen.', 'Geben Sie keine Namen, Adressen oder Gesundheitsdaten ein.', 'Die Vorschläge können falsch sein.', '{anbieter} kann eine Anmeldung oder die Zustimmung zu Cookies verlangen.', 'Alle anderen Funktionen von Tap for Words können Sie auch ohne diesen KI-Dienst nutzen.'],
    },
    ton: { hinweise: ['Prüfen Sie die Lautstärke Ihres Geräts.', 'Prüfen Sie, ob Kopfhörer oder ein anderes Audiogerät verbunden sind.', 'Öffnen Sie in den Einstellungen den Bereich „{stimme}“.', 'Wählen Sie eine andere Stimme und probieren Sie es erneut.'], testen: 'Stimme testen' },
    install: {
      einleitung: ['Sie können Tap for Words direkt über ein Symbol auf Ihrem Startbildschirm öffnen.', 'So finden Sie die App schneller wieder.'],
      iphone: ['Öffnen Sie Tap for Words in Safari.', 'Tippen Sie auf „Teilen“. Bei neueren iPhones zuerst auf die drei Punkte.', 'Wählen Sie „Zum Home-Bildschirm“.', 'Tippen Sie auf „Hinzufügen“.'],
      android: ['Öffnen Sie Tap for Words in Ihrem Browser.', 'Öffnen Sie das Browser-Menü.', 'Wählen Sie „App installieren“ oder „Zum Startbildschirm hinzufügen“.'],
      fertig: 'Tap for Words ist bereits installiert.',
    },
    angehoerige: [
      { titel: 'Gemeinsam einrichten', absaetze: ['Wählen Sie gemeinsam Wörter und Sätze aus, die im Alltag wichtig sind.', 'Verwenden Sie persönliche Fotos, zum Beispiel von Menschen, Orten oder Gegenständen.', 'Legen Sie häufig benötigte Kacheln an gut erreichbare Stellen.', 'Probieren Sie gemeinsam aus, welche Kachelgröße und welche Stimme angenehm sind.'] },
      { titel: 'Im Gespräch', absaetze: ['Geben Sie der Person Zeit.', 'Stellen Sie eine Frage nach der anderen.', 'Lassen Sie die Person selbst entscheiden, was sie zeigen oder sagen möchte.', 'Auch ein Foto, eine Geste oder ein einzelnes Wort kann helfen, sich zu verständigen.'] },
      { titel: 'Wichtig', absaetze: ['Jeder Mensch mit Aphasie hat unterschiedliche Fähigkeiten und Bedürfnisse.', 'Passen Sie die App gemeinsam an diese Bedürfnisse an.', 'Tap for Words unterstützt die Kommunikation im Alltag. Die App ersetzt keine Sprachtherapie.'] },
    ],
  },
  en: {
    nav: { hilfe: 'Help', kacheln: 'Communicate with tiles', eigene: 'Create your own tiles', anordnen: 'Arrange tiles', schreiben: 'Write', zeichnen: 'Draw', wort: 'Find a word', karte: 'My aphasia card', ton: 'No sound?', install: 'Install the app', angehoerige: 'For family and friends' },
    beschreibung: 'Help for Tap for Words: tiles, writing text, finding words, aphasia card and sound.',
    kacheln: ['Tap a tile.', 'The app shows it large and reads the text aloud.', 'You can have the text read again.', 'You can also show the screen to someone.', 'Use “{davor}” and “{weiter}” to move between your pages of tiles.', 'The house next to the page number takes you back to the first page with one tap.'],
    eigene: {
      schritte: ['Tap the gear “{einstellungen}” at the bottom, then tap “{meineKacheln}”.', 'Tap “{neu}”.', 'Write a word or a sentence. You can also choose a photo.', 'Tap “{speichern}”.'],
      danach: ['You can use your own photos or the pictures in the app.', 'A photo can also be saved as a tile without any text.', '“{vorschlaege}” help you find the right words.'],
    },
    anordnen: ['You can adjust your tiles from any page.', 'Tap the gear “{einstellungen}” at the bottom.', 'Then tap “{meineKacheln}” at the very top.', 'You can move tiles and choose how large they are.', 'Put the tiles you use often where they are easy to reach.', 'Tap “{fertig}” to save your changes.'],
    schreiben: ['Tap “{schreiben}” at the bottom.', 'Write what you want to say.', 'You can have the text read aloud or show it to someone.', '“{grosseTasten}” shows large letters instead of the standard keyboard.', '“{leeren}” empties the field. If you cleared it by mistake, tap “{rueckgaengig}”.'],
    zeichnen: ['Tap “{zeichnen}” at the bottom.', 'Draw or write with your finger on the area.', 'Show the drawing to the other person.', '“{rueckgaengig}” removes the last line.', '“{leeren}” empties the area. If you cleared it by mistake, tap “{rueckgaengig}”.', 'The drawing stays only on this device until you clear the area.'],
    karte: ['The aphasia card tells other people that you have aphasia.', 'You can show the card on your screen.', 'With “{bearbeiten}” you can add your personal details.', 'You can also print the card (“{drucken}”) or save it as a picture (“{sperrbild}”).', 'Only enter information that you want other people to see.'],
    wort: {
      so: 'How it works',
      schritte: ['Tap “{schreiben}”, then “{wort}”.', 'Describe the word you are looking for.', 'Tap “{wortKnopf}”.', '{anbieter} suggests matching words.'],
      ruecklinks: ['If a word is shown as a link, you can tap it.', 'Tap for Words then opens with that word.', 'You can have it read aloud or save it as a tile.'],
      wichtig: 'Important',
      hinweise: ['You need the internet for this.', 'Your description is sent to {anbieter} when you tap “{wortKnopf}”.', 'It may also appear in your browser history.', 'Do not enter names, addresses or health information.', 'The suggestions can be wrong.', '{anbieter} may ask you to sign in or accept cookies.', 'You can use all other features of Tap for Words without this AI service.'],
    },
    ton: { hinweise: ['Check the volume of your device.', 'Check whether headphones or another audio device are connected.', 'Open “{stimme}” in the settings.', 'Choose another voice and try again.'], testen: 'Test voice' },
    install: {
      einleitung: ['You can open Tap for Words with an icon on your Home Screen.', 'This way you find the app faster.'],
      iphone: ['Open Tap for Words in Safari.', 'Tap “Share”. On newer iPhones tap the three dots first.', 'Choose “Add to Home Screen”.', 'Tap “Add”.'],
      android: ['Open Tap for Words in your browser.', 'Open the browser menu.', 'Choose “Install app” or “Add to Home screen”.'],
      fertig: 'Tap for Words is already installed.',
    },
    angehoerige: [
      { titel: 'Set it up together', absaetze: ['Choose together words and sentences that matter in daily life.', 'Use personal photos, for example of people, places or objects.', 'Put the tiles that are used often where they are easy to reach.', 'Try out together which tile size and which voice feel right.'] },
      { titel: 'In conversation', absaetze: ['Give the person time.', 'Ask one question at a time.', 'Let the person decide what to show or say.', 'A photo, a gesture or a single word can also help you understand each other.'] },
      { titel: 'Important', absaetze: ['Every person with aphasia has different abilities and needs.', 'Adapt the app to these needs together.', 'Tap for Words supports everyday communication. The app does not replace speech therapy.'] },
    ],
  },
  fr: {
    nav: { hilfe: 'Aide', kacheln: 'Communiquer avec les cases', eigene: 'Créer ses propres cases', anordnen: 'Organiser les cases', schreiben: 'Écrire', zeichnen: 'Dessiner', wort: 'Trouver un mot', karte: 'Ma carte d’aphasie', ton: 'Pas de son ?', install: 'Installer l’app', angehoerige: 'Pour les proches' },
    beschreibung: 'Aide pour Tap for Words : les cases, écrire un texte, trouver un mot, la carte d’aphasie et le son.',
    kacheln: ['Touchez une case.', 'L’application l’affiche en grand et lit le texte.', 'Vous pouvez faire relire le texte.', 'Vous pouvez aussi montrer l’écran à quelqu’un.', 'Avec « {davor} » et « {weiter} », vous changez de page de cases.', 'La maison à côté du numéro de page vous ramène à la première page en un geste.'],
    eigene: {
      schritte: ['Touchez la roue dentée « {einstellungen} » en bas, puis « {meineKacheln} ».', 'Touchez « {neu} ».', 'Écrivez un mot ou une phrase. Vous pouvez aussi choisir une photo.', 'Touchez « {speichern} ».'],
      danach: ['Vous pouvez utiliser vos photos ou les images de l’application.', 'Une photo sans texte peut aussi être une case.', 'Les « {vorschlaege} » vous aident à trouver le bon texte.'],
    },
    anordnen: ['Vous pouvez adapter vos cases depuis chaque page.', 'Touchez la roue dentée « {einstellungen} » en bas.', 'Touchez ensuite « {meineKacheln} » tout en haut.', 'Vous pouvez déplacer les cases et choisir leur taille.', 'Placez les cases utiles là où elles sont faciles à toucher.', 'Touchez « {fertig} » pour enregistrer vos changements.'],
    schreiben: ['Touchez « {schreiben} » en bas.', 'Écrivez ce que vous voulez dire.', 'Vous pouvez faire lire le texte ou le montrer à quelqu’un.', '« {grosseTasten} » affiche de grandes lettres à la place du clavier normal.', '« {leeren} » vide le champ. Si vous l’avez vidé par erreur, touchez « {rueckgaengig} ».'],
    zeichnen: ['Touchez « {zeichnen} » en bas.', 'Dessinez ou écrivez avec le doigt sur la zone.', 'Montrez le dessin à votre interlocuteur.', '« {rueckgaengig} » enlève le dernier trait.', '« {leeren} » vide la zone. Si vous l’avez vidée par erreur, touchez « {rueckgaengig} ».', 'Le dessin reste seulement sur cet appareil, jusqu’à ce que vous vidiez la zone.'],
    karte: ['La carte d’aphasie explique aux autres que vous êtes aphasique.', 'Vous pouvez montrer la carte sur votre écran.', 'Avec « {bearbeiten} », vous pouvez ajouter vos informations.', 'Vous pouvez aussi imprimer la carte (« {drucken} ») ou l’enregistrer en image (« {sperrbild} »).', 'Indiquez seulement les informations que vous voulez montrer.'],
    wort: {
      so: 'Comment faire',
      schritte: ['Touchez « {schreiben} », puis « {wort} ».', 'Décrivez le mot que vous cherchez.', 'Touchez « {wortKnopf} ».', '{anbieter} vous propose des mots.'],
      ruecklinks: ['Si un mot apparaît comme lien, vous pouvez le toucher.', 'Tap for Words s’ouvre alors avec ce mot.', 'Vous pouvez le faire lire ou l’enregistrer comme case.'],
      wichtig: 'Important',
      hinweise: ['Il vous faut Internet.', 'Votre description est envoyée à {anbieter} quand vous touchez « {wortKnopf} ».', 'Elle peut aussi apparaître dans l’historique du navigateur.', 'N’écrivez pas de noms, d’adresses ni d’informations de santé.', 'Les propositions peuvent être fausses.', '{anbieter} peut demander une connexion ou l’accord pour les cookies.', 'Toutes les autres fonctions de Tap for Words marchent sans ce service d’IA.'],
    },
    ton: { hinweise: ['Vérifiez le volume de votre appareil.', 'Vérifiez si un casque ou un autre appareil audio est connecté.', 'Dans les réglages, ouvrez « {stimme} ».', 'Choisissez une autre voix et réessayez.'], testen: 'Tester la voix' },
    install: {
      einleitung: ['Vous pouvez ouvrir Tap for Words avec une icône sur votre écran d’accueil.', 'Vous retrouvez ainsi l’application plus vite.'],
      iphone: ['Ouvrez Tap for Words dans Safari.', 'Touchez « Partager ». Sur les iPhone récents, touchez d’abord les trois points.', 'Choisissez « Sur l’écran d’accueil ».', 'Touchez « Ajouter ».'],
      android: ['Ouvrez Tap for Words dans votre navigateur.', 'Ouvrez le menu du navigateur.', 'Choisissez « Installer l’application » ou « Ajouter à l’écran d’accueil ».'],
      fertig: 'Tap for Words est déjà installé.',
    },
    angehoerige: [
      { titel: 'Préparer ensemble', absaetze: ['Choisissez ensemble les mots et les phrases utiles au quotidien.', 'Utilisez des photos personnelles, par exemple de personnes, de lieux ou d’objets.', 'Placez les cases utiles là où elles sont faciles à toucher.', 'Essayez ensemble quelle taille de case et quelle voix conviennent.'] },
      { titel: 'Dans la conversation', absaetze: ['Laissez du temps à la personne.', 'Posez une seule question à la fois.', 'Laissez la personne décider ce qu’elle veut montrer ou dire.', 'Une photo, un geste ou un seul mot peut aussi aider à se comprendre.'] },
      { titel: 'Important', absaetze: ['Chaque personne aphasique a des capacités et des besoins différents.', 'Adaptez ensemble l’application à ces besoins.', 'Tap for Words aide à communiquer au quotidien. L’application ne remplace pas l’orthophonie.'] },
    ],
  },
  it: {
    nav: { hilfe: 'Aiuto', kacheln: 'Comunicare con le caselle', eigene: 'Creare caselle proprie', anordnen: 'Ordinare le caselle', schreiben: 'Scrivere', zeichnen: 'Disegnare', wort: 'Trovare una parola', karte: 'La mia scheda afasia', ton: 'Nessun audio?', install: 'Installare l’app', angehoerige: 'Per i familiari' },
    beschreibung: 'Aiuto per Tap for Words: caselle, scrivere un testo, trovare parole, scheda afasia e audio.',
    kacheln: ['Tocchi una casella.', 'L’app la mostra in grande e legge il testo.', 'Può far leggere di nuovo il testo.', 'Può anche mostrare lo schermo a qualcuno.', 'Con «{davor}» e «{weiter}» cambia pagina di caselle.', 'La casa accanto al numero di pagina la riporta alla prima pagina con un tocco.'],
    eigene: {
      schritte: ['Tocchi in basso l’ingranaggio «{einstellungen}» e poi «{meineKacheln}».', 'Tocchi «{neu}».', 'Scriva una parola o una frase. Può anche scegliere una foto.', 'Tocchi «{speichern}».'],
      danach: ['Può usare le Sue foto o le immagini dell’app.', 'Anche una foto senza testo può diventare una casella.', 'I «{vorschlaege}» La aiutano a trovare il testo giusto.'],
    },
    anordnen: ['Può adattare le caselle da ogni pagina.', 'Tocchi in basso l’ingranaggio «{einstellungen}».', 'Poi tocchi «{meineKacheln}» in alto.', 'Può spostare le caselle e scegliere quanto sono grandi.', 'Metta le caselle usate spesso dove si toccano facilmente.', 'Tocchi «{fertig}» per salvare le modifiche.'],
    schreiben: ['Tocchi «{schreiben}» in basso.', 'Scriva quello che vuole dire.', 'Può far leggere il testo o mostrarlo a qualcuno.', '«{grosseTasten}» mostra lettere grandi al posto della tastiera normale.', '«{leeren}» svuota il campo. Se l’ha svuotato per errore, tocchi «{rueckgaengig}».'],
    zeichnen: ['Tocchi «{zeichnen}» in basso.', 'Disegni o scriva con il dito sull’area.', 'Mostri il disegno all’altra persona.', '«{rueckgaengig}» toglie l’ultimo tratto.', '«{leeren}» svuota l’area. Se l’ha svuotata per errore, tocchi «{rueckgaengig}».', 'Il disegno resta solo su questo dispositivo, finché non svuota l’area.'],
    karte: ['La scheda spiega agli altri che Lei ha l’afasia.', 'Può mostrare la scheda sullo schermo.', 'Con «{bearbeiten}» può aggiungere i Suoi dati personali.', 'Può anche stampare la scheda («{drucken}») o salvarla come immagine («{sperrbild}»).', 'Inserisca solo informazioni che vuole mostrare agli altri.'],
    wort: {
      so: 'Come si fa',
      schritte: ['Tocchi «{schreiben}», poi «{wort}».', 'Descriva la parola che cerca.', 'Tocchi «{wortKnopf}».', '{anbieter} Le propone delle parole.'],
      ruecklinks: ['Se una parola appare come link, può toccarla.', 'Tap for Words si apre con quella parola.', 'Può farla leggere o salvarla come casella.'],
      wichtig: 'Importante',
      hinweise: ['Serve Internet.', 'La Sua descrizione viene inviata a {anbieter} quando tocca «{wortKnopf}».', 'Può comparire anche nella cronologia del browser.', 'Non scriva nomi, indirizzi o dati sulla salute.', 'Le proposte possono essere sbagliate.', '{anbieter} può chiedere di accedere o di accettare i cookie.', 'Tutte le altre funzioni di Tap for Words si usano anche senza questo servizio di IA.'],
    },
    ton: { hinweise: ['Controlli il volume del dispositivo.', 'Controlli se sono collegate cuffie o un altro dispositivo audio.', 'Nelle impostazioni apra «{stimme}».', 'Scelga un’altra voce e riprovi.'], testen: 'Provare la voce' },
    install: {
      einleitung: ['Può aprire Tap for Words con un’icona sulla schermata Home.', 'Così ritrova l’app più in fretta.'],
      iphone: ['Apra Tap for Words in Safari.', 'Tocchi «Condividi». Sugli iPhone più recenti prima i tre puntini.', 'Scelga «Aggiungi alla schermata Home».', 'Tocchi «Aggiungi».'],
      android: ['Apra Tap for Words nel browser.', 'Apra il menu del browser.', 'Scelga «Installa app» o «Aggiungi a schermata Home».'],
      fertig: 'Tap for Words è già installata.',
    },
    angehoerige: [
      { titel: 'Preparare insieme', absaetze: ['Scegliete insieme parole e frasi importanti nella vita di ogni giorno.', 'Usate foto personali, per esempio di persone, luoghi o oggetti.', 'Mettete le caselle usate spesso dove si toccano facilmente.', 'Provate insieme quale grandezza e quale voce vanno bene.'] },
      { titel: 'Nella conversazione', absaetze: ['Dia tempo alla persona.', 'Faccia una domanda alla volta.', 'Lasci che la persona decida cosa mostrare o dire.', 'Anche una foto, un gesto o una sola parola aiutano a capirsi.'] },
      { titel: 'Importante', absaetze: ['Ogni persona con afasia ha capacità e bisogni diversi.', 'Adattate insieme l’app a questi bisogni.', 'Tap for Words aiuta a comunicare ogni giorno. L’app non sostituisce la logopedia.'] },
    ],
  },
  es: {
    nav: { hilfe: 'Ayuda', kacheln: 'Comunicarse con las casillas', eigene: 'Crear sus propias casillas', anordnen: 'Ordenar las casillas', schreiben: 'Escribir', zeichnen: 'Dibujar', wort: 'Encontrar una palabra', karte: 'Mi tarjeta de afasia', ton: '¿Sin sonido?', install: 'Instalar la app', angehoerige: 'Para familiares' },
    beschreibung: 'Ayuda de Tap for Words: casillas, escribir texto, encontrar palabras, tarjeta de afasia y sonido.',
    kacheln: ['Toque una casilla.', 'La app la muestra en grande y lee el texto en voz alta.', 'Puede pedir que lea el texto otra vez.', 'También puede enseñar la pantalla a alguien.', 'Con «{davor}» y «{weiter}» cambia de página de casillas.', 'La casa junto al número de página le lleva a la primera página con un toque.'],
    eigene: {
      schritte: ['Toque abajo la rueda dentada «{einstellungen}» y luego «{meineKacheln}».', 'Toque «{neu}».', 'Escriba una palabra o una frase. También puede elegir una foto.', 'Toque «{speichern}».'],
      danach: ['Puede usar sus fotos o las imágenes de la app.', 'Una foto sin texto también puede ser una casilla.', 'Las «{vorschlaege}» le ayudan a encontrar el texto.'],
    },
    anordnen: ['Puede adaptar sus casillas desde cualquier página.', 'Toque abajo la rueda dentada «{einstellungen}».', 'Luego toque «{meineKacheln}», arriba del todo.', 'Puede mover las casillas y elegir su tamaño.', 'Ponga las casillas que usa mucho donde sea fácil tocarlas.', 'Toque «{fertig}» para guardar los cambios.'],
    schreiben: ['Toque «{schreiben}» abajo.', 'Escriba lo que quiere decir.', 'Puede hacer que se lea el texto o enseñarlo a alguien.', '«{grosseTasten}» muestra letras grandes en lugar del teclado normal.', '«{leeren}» vacía el campo. Si lo vació por error, toque «{rueckgaengig}».'],
    zeichnen: ['Toque «{zeichnen}» abajo.', 'Dibuje o escriba con el dedo en la zona.', 'Enseñe el dibujo a la otra persona.', '«{rueckgaengig}» quita el último trazo.', '«{leeren}» vacía la zona. Si la vació por error, toque «{rueckgaengig}».', 'El dibujo se queda solo en este dispositivo hasta que vacíe la zona.'],
    karte: ['La tarjeta explica a otras personas que usted tiene afasia.', 'Puede enseñar la tarjeta en la pantalla.', 'Con «{bearbeiten}» puede añadir sus datos personales.', 'También puede imprimir la tarjeta («{drucken}») o guardarla como imagen («{sperrbild}»).', 'Escriba solo información que quiera mostrar a otras personas.'],
    wort: {
      so: 'Cómo se hace',
      schritte: ['Toque «{schreiben}» y después «{wort}».', 'Describa la palabra que busca.', 'Toque «{wortKnopf}».', '{anbieter} le propone palabras.'],
      ruecklinks: ['Si una palabra aparece como enlace, puede tocarla.', 'Tap for Words se abre entonces con esa palabra.', 'Puede hacer que se lea o guardarla como casilla.'],
      wichtig: 'Importante',
      hinweise: ['Necesita Internet.', 'Su descripción se envía a {anbieter} cuando toca «{wortKnopf}».', 'También puede aparecer en el historial del navegador.', 'No escriba nombres, direcciones ni datos de salud.', 'Las propuestas pueden ser incorrectas.', '{anbieter} puede pedir que inicie sesión o acepte cookies.', 'Todas las demás funciones de Tap for Words funcionan sin este servicio de IA.'],
    },
    ton: { hinweise: ['Compruebe el volumen del dispositivo.', 'Compruebe si hay auriculares u otro aparato de audio conectado.', 'En los ajustes, abra «{stimme}».', 'Elija otra voz y pruebe de nuevo.'], testen: 'Probar la voz' },
    install: {
      einleitung: ['Puede abrir Tap for Words con un icono en la pantalla de inicio.', 'Así encuentra la app más rápido.'],
      iphone: ['Abra Tap for Words en Safari.', 'Toque «Compartir». En los iPhone recientes, primero los tres puntos.', 'Elija «Añadir a pantalla de inicio».', 'Toque «Añadir».'],
      android: ['Abra Tap for Words en su navegador.', 'Abra el menú del navegador.', 'Elija «Instalar aplicación» o «Añadir a pantalla de inicio».'],
      fertig: 'Tap for Words ya está instalada.',
    },
    angehoerige: [
      { titel: 'Prepararlo juntos', absaetze: ['Elijan juntos palabras y frases importantes para el día a día.', 'Usen fotos personales, por ejemplo de personas, lugares u objetos.', 'Pongan las casillas que se usan mucho donde sea fácil tocarlas.', 'Prueben juntos qué tamaño de casilla y qué voz resultan cómodos.'] },
      { titel: 'En la conversación', absaetze: ['Dé tiempo a la persona.', 'Haga una pregunta cada vez.', 'Deje que la persona decida qué quiere mostrar o decir.', 'Una foto, un gesto o una sola palabra también ayudan a entenderse.'] },
      { titel: 'Importante', absaetze: ['Cada persona con afasia tiene capacidades y necesidades distintas.', 'Adapten juntos la app a estas necesidades.', 'Tap for Words apoya la comunicación diaria. La app no sustituye a la terapia del lenguaje.'] },
    ],
  },
  pt: {
    nav: { hilfe: 'Ajuda', kacheln: 'Comunicar com os blocos', eigene: 'Criar seus próprios blocos', anordnen: 'Organizar os blocos', schreiben: 'Escrever', zeichnen: 'Desenhar', wort: 'Encontrar uma palavra', karte: 'Meu cartão de afasia', ton: 'Sem som?', install: 'Instalar o app', angehoerige: 'Para familiares' },
    beschreibung: 'Ajuda do Tap for Words: blocos, escrever texto, encontrar palavras, cartão de afasia e som.',
    kacheln: ['Toque em um bloco.', 'O app mostra o conteúdo grande e lê o texto.', 'Você pode pedir para ler o texto de novo.', 'Você também pode mostrar a tela a alguém.', 'Com «{davor}» e «{weiter}» você muda a página de blocos.', 'A casa ao lado do número da página leva você de volta à primeira página com um toque.'],
    eigene: {
      schritte: ['Toque na engrenagem «{einstellungen}» em baixo e depois em «{meineKacheln}».', 'Toque em «{neu}».', 'Escreva uma palavra ou uma frase. Você também pode escolher uma foto.', 'Toque em «{speichern}».'],
      danach: ['Você pode usar suas fotos ou as imagens do app.', 'Uma foto sem texto também pode ser um bloco.', 'As «{vorschlaege}» ajudam a encontrar o texto.'],
    },
    anordnen: ['Você pode adaptar os blocos a partir de qualquer página.', 'Toque na engrenagem «{einstellungen}» em baixo.', 'Depois toque em «{meineKacheln}», bem no alto.', 'Você pode mover os blocos e escolher o tamanho.', 'Coloque os blocos mais usados onde são fáceis de tocar.', 'Toque em «{fertig}» para salvar as mudanças.'],
    schreiben: ['Toque em «{schreiben}» embaixo.', 'Escreva o que você quer dizer.', 'Você pode ouvir o texto ou mostrá-lo a alguém.', '«{grosseTasten}» mostra letras grandes no lugar do teclado normal.', '«{leeren}» limpa o campo. Se limpou por engano, toque em «{rueckgaengig}».'],
    zeichnen: ['Toque em «{zeichnen}» embaixo.', 'Desenhe ou escreva com o dedo na área.', 'Mostre o desenho à outra pessoa.', '«{rueckgaengig}» tira o último traço.', '«{leeren}» limpa a área. Se limpou sem querer, toque em «{rueckgaengig}».', 'O desenho fica só neste dispositivo até você limpar a área.'],
    karte: ['O cartão explica a outras pessoas que você tem afasia.', 'Você pode mostrar o cartão na tela.', 'Com «{bearbeiten}» você pode acrescentar seus dados pessoais.', 'Você também pode imprimir o cartão («{drucken}») ou salvá-lo como imagem («{sperrbild}»).', 'Escreva só informações que você quer mostrar a outras pessoas.'],
    wort: {
      so: 'Como fazer',
      schritte: ['Toque em «{schreiben}» e depois em «{wort}».', 'Descreva a palavra que você procura.', 'Toque em «{wortKnopf}».', '{anbieter} sugere palavras.'],
      ruecklinks: ['Se uma palavra aparecer como link, você pode tocar nela.', 'O Tap for Words abre então com essa palavra.', 'Você pode ouvi-la ou salvá-la como bloco.'],
      wichtig: 'Importante',
      hinweise: ['Você precisa de internet.', 'Sua descrição é enviada para {anbieter} quando você toca em «{wortKnopf}».', 'Ela também pode aparecer no histórico do navegador.', 'Não escreva nomes, endereços nem dados de saúde.', 'As sugestões podem estar erradas.', '{anbieter} pode pedir login ou a aceitação de cookies.', 'Todas as outras funções do Tap for Words funcionam sem esse serviço de IA.'],
    },
    ton: { hinweise: ['Verifique o volume do dispositivo.', 'Verifique se há fones ou outro aparelho de áudio conectado.', 'Nos ajustes, abra «{stimme}».', 'Escolha outra voz e tente de novo.'], testen: 'Testar a voz' },
    install: {
      einleitung: ['Você pode abrir o Tap for Words por um ícone na tela inicial.', 'Assim você encontra o app mais rápido.'],
      iphone: ['Abra o Tap for Words no Safari.', 'Toque em «Compartilhar». Em iPhones recentes, primeiro nos três pontos.', 'Escolha «Adicionar à Tela de Início».', 'Toque em «Adicionar».'],
      android: ['Abra o Tap for Words no seu navegador.', 'Abra o menu do navegador.', 'Escolha «Instalar aplicativo» ou «Adicionar à tela inicial».'],
      fertig: 'O Tap for Words já está instalado.',
    },
    angehoerige: [
      { titel: 'Preparar juntos', absaetze: ['Escolham juntos palavras e frases importantes no dia a dia.', 'Usem fotos pessoais, por exemplo de pessoas, lugares ou objetos.', 'Coloquem os blocos mais usados onde são fáceis de tocar.', 'Experimentem juntos qual tamanho de bloco e qual voz agradam.'] },
      { titel: 'Na conversa', absaetze: ['Dê tempo à pessoa.', 'Faça uma pergunta de cada vez.', 'Deixe a pessoa decidir o que quer mostrar ou dizer.', 'Uma foto, um gesto ou uma única palavra também ajudam a se entender.'] },
      { titel: 'Importante', absaetze: ['Cada pessoa com afasia tem capacidades e necessidades diferentes.', 'Adaptem juntos o app a essas necessidades.', 'O Tap for Words apoia a comunicação diária. O app não substitui a fonoterapia.'] },
    ],
  },
  nl: {
    nav: { hilfe: 'Hulp', kacheln: 'Praten met tegels', eigene: 'Eigen tegels maken', anordnen: 'Tegels ordenen', schreiben: 'Schrijven', zeichnen: 'Tekenen', wort: 'Een woord zoeken', karte: 'Mijn afasiekaart', ton: 'Geen geluid?', install: 'App installeren', angehoerige: 'Voor naasten' },
    beschreibung: 'Hulp bij Tap for Words: tegels, tekst schrijven, woorden zoeken, afasiekaart en geluid.',
    kacheln: ['Tik op een tegel.', 'De app toont de inhoud groot en leest de tekst voor.', 'U kunt de tekst nog eens laten voorlezen.', 'U kunt het scherm ook aan iemand laten zien.', 'Met ‘{davor}’ en ‘{weiter}’ gaat u naar andere pagina’s met tegels.', 'Het huisje naast het paginanummer brengt u met één tik terug naar de eerste pagina.'],
    eigene: {
      schritte: ['Tik onderaan op het tandwiel ‘{einstellungen}’ en dan op ‘{meineKacheln}’.', 'Tik op ‘{neu}’.', 'Schrijf een woord of een zin. U kunt ook een foto kiezen.', 'Tik op ‘{speichern}’.'],
      danach: ['U kunt eigen foto’s of de plaatjes van de app gebruiken.', 'Een foto zonder tekst kan ook een tegel zijn.', 'De ‘{vorschlaege}’ helpen u een passende tekst te vinden.'],
    },
    anordnen: ['U kunt uw tegels vanaf elke pagina aanpassen.', 'Tik onderaan op het tandwiel ‘{einstellungen}’.', 'Tik dan helemaal bovenaan op ‘{meineKacheln}’.', 'U kunt tegels verplaatsen en kiezen hoe groot ze zijn.', 'Zet tegels die u vaak gebruikt op een makkelijke plek.', 'Tik op ‘{fertig}’ om uw wijzigingen op te slaan.'],
    schreiben: ['Tik onderaan op ‘{schreiben}’.', 'Schrijf wat u wilt zeggen.', 'U kunt de tekst laten voorlezen of aan iemand laten zien.', '‘{grosseTasten}’ toont grote letters in plaats van het gewone toetsenbord.', '‘{leeren}’ maakt het veld leeg. Per ongeluk leeggemaakt? Tik dan op ‘{rueckgaengig}’.'],
    zeichnen: ['Tik onderaan op ‘{zeichnen}’.', 'Teken of schrijf met uw vinger op het vlak.', 'Laat de tekening aan de ander zien.', '‘{rueckgaengig}’ haalt de laatste lijn weg.', '‘{leeren}’ maakt het vlak leeg. Per ongeluk leeggemaakt? Tik dan op ‘{rueckgaengig}’.', 'De tekening blijft alleen op dit apparaat, tot u het vlak leegmaakt.'],
    karte: ['De afasiekaart legt anderen uit dat u afasie hebt.', 'U kunt de kaart op uw scherm laten zien.', 'Met ‘{bearbeiten}’ kunt u uw persoonlijke gegevens invullen.', 'U kunt de kaart ook printen (‘{drucken}’) of als afbeelding opslaan (‘{sperrbild}’).', 'Vul alleen gegevens in die anderen mogen zien.'],
    wort: {
      so: 'Zo werkt het',
      schritte: ['Tik op ‘{schreiben}’ en dan op ‘{wort}’.', 'Beschrijf het woord dat u zoekt.', 'Tik op ‘{wortKnopf}’.', '{anbieter} stelt woorden voor.'],
      ruecklinks: ['Ziet u een woord als link? Dan kunt u erop tikken.', 'Tap for Words opent dan met dit woord.', 'U kunt het laten voorlezen of opslaan als tegel.'],
      wichtig: 'Belangrijk',
      hinweise: ['U hebt hiervoor internet nodig.', 'Uw beschrijving wordt naar {anbieter} gestuurd als u op ‘{wortKnopf}’ tikt.', 'Zij kan ook in de browsergeschiedenis staan.', 'Typ geen namen, adressen of gezondheidsgegevens.', 'De voorstellen kunnen fout zijn.', '{anbieter} kan vragen om in te loggen of cookies te accepteren.', 'Alle andere functies van Tap for Words werken ook zonder deze AI-dienst.'],
    },
    ton: { hinweise: ['Controleer het volume van uw apparaat.', 'Controleer of een koptelefoon of ander geluidsapparaat is verbonden.', 'Open in de instellingen ‘{stimme}’.', 'Kies een andere stem en probeer het opnieuw.'], testen: 'Stem testen' },
    install: {
      einleitung: ['U kunt Tap for Words openen met een icoon op uw beginscherm.', 'Zo vindt u de app sneller terug.'],
      iphone: ['Open Tap for Words in Safari.', 'Tik op ‘Deel’. Op nieuwere iPhones eerst op de drie puntjes.', 'Kies ‘Zet op beginscherm’.', 'Tik op ‘Voeg toe’.'],
      android: ['Open Tap for Words in uw browser.', 'Open het menu van de browser.', 'Kies ‘App installeren’ of ‘Toevoegen aan startscherm’.'],
      fertig: 'Tap for Words is al geïnstalleerd.',
    },
    angehoerige: [
      { titel: 'Samen instellen', absaetze: ['Kies samen woorden en zinnen die in het dagelijks leven belangrijk zijn.', 'Gebruik eigen foto’s, bijvoorbeeld van mensen, plaatsen of dingen.', 'Zet veelgebruikte tegels op een makkelijke plek.', 'Probeer samen welke tegelgrootte en welke stem prettig zijn.'] },
      { titel: 'In het gesprek', absaetze: ['Geef de persoon tijd.', 'Stel één vraag tegelijk.', 'Laat de persoon zelf kiezen wat hij of zij wil laten zien of zeggen.', 'Ook een foto, een gebaar of één woord kan helpen om elkaar te begrijpen.'] },
      { titel: 'Belangrijk', absaetze: ['Ieder mens met afasie heeft andere mogelijkheden en behoeften.', 'Pas de app samen aan die behoeften aan.', 'Tap for Words helpt bij het dagelijkse contact. De app vervangt geen logopedie.'] },
    ],
  },
  sv: {
    nav: { hilfe: 'Hjälp', kacheln: 'Prata med rutor', eigene: 'Skapa egna rutor', anordnen: 'Ordna rutorna', schreiben: 'Skriv', zeichnen: 'Rita', wort: 'Hitta ett ord', karte: 'Mitt afasikort', ton: 'Inget ljud?', install: 'Installera appen', angehoerige: 'För anhöriga' },
    beschreibung: 'Hjälp för Tap for Words: rutor, skriva text, hitta ord, afasikort och ljud.',
    kacheln: ['Tryck på en ruta.', 'Appen visar innehållet stort och läser upp texten.', 'Du kan få texten uppläst igen.', 'Du kan också visa skärmen för någon.', 'Med ”{davor}” och ”{weiter}” byter du sida med rutor.', 'Huset bredvid sidnumret tar dig tillbaka till första sidan med ett tryck.'],
    eigene: {
      schritte: ['Tryck på kugghjulet ”{einstellungen}” längst ner och sedan på ”{meineKacheln}”.', 'Tryck på ”{neu}”.', 'Skriv ett ord eller en mening. Du kan också välja ett foto.', 'Tryck på ”{speichern}”.'],
      danach: ['Du kan använda egna foton eller bilderna i appen.', 'Ett foto utan text kan också vara en ruta.', '”{vorschlaege}” hjälper dig att hitta rätt text.'],
    },
    anordnen: ['Du kan anpassa dina rutor från varje sida.', 'Tryck på kugghjulet ”{einstellungen}” längst ner.', 'Tryck sedan på ”{meineKacheln}” högst upp.', 'Du kan flytta rutor och välja hur stora de är.', 'Lägg rutor som du använder ofta så att de är lätta att nå.', 'Tryck på ”{fertig}” för att spara ändringarna.'],
    schreiben: ['Tryck på ”{schreiben}” längst ner.', 'Skriv det du vill säga.', 'Du kan få texten uppläst eller visa den för någon.', '”{grosseTasten}” visar stora bokstäver i stället för det vanliga tangentbordet.', '”{leeren}” tömmer fältet. Har du tömt det av misstag, tryck på ”{rueckgaengig}”.'],
    zeichnen: ['Tryck på ”{zeichnen}” längst ner.', 'Rita eller skriv med fingret på ytan.', 'Visa teckningen för den andra personen.', '”{rueckgaengig}” tar bort det senaste strecket.', '”{leeren}” tömmer ytan. Har du tömt den av misstag, tryck på ”{rueckgaengig}”.', 'Teckningen finns bara kvar på den här enheten tills du tömmer ytan.'],
    karte: ['Afasikortet förklarar för andra att du har afasi.', 'Du kan visa kortet på skärmen.', 'Med ”{bearbeiten}” kan du lägga till dina uppgifter.', 'Du kan också skriva ut kortet (”{drucken}”) eller spara det som bild (”{sperrbild}”).', 'Skriv bara uppgifter som du vill visa för andra.'],
    wort: {
      so: 'Så gör du',
      schritte: ['Tryck på ”{schreiben}” och sedan på ”{wort}”.', 'Beskriv ordet som du söker.', 'Tryck på ”{wortKnopf}”.', '{anbieter} föreslår ord.'],
      ruecklinks: ['Visas ett ord som länk kan du trycka på det.', 'Då öppnas Tap for Words med det ordet.', 'Du kan få det uppläst eller spara det som ruta.'],
      wichtig: 'Viktigt',
      hinweise: ['Du behöver internet för detta.', 'Din beskrivning skickas till {anbieter} när du trycker på ”{wortKnopf}”.', 'Den kan också synas i webbläsarens historik.', 'Skriv inga namn, adresser eller uppgifter om hälsa.', 'Förslagen kan vara fel.', '{anbieter} kan be dig logga in eller godkänna kakor.', 'Alla andra funktioner i Tap for Words fungerar utan den här AI-tjänsten.'],
    },
    ton: { hinweise: ['Kontrollera volymen på enheten.', 'Kontrollera om hörlurar eller en annan ljudenhet är anslutna.', 'Öppna ”{stimme}” i inställningarna.', 'Välj en annan röst och försök igen.'], testen: 'Testa rösten' },
    install: {
      einleitung: ['Du kan öppna Tap for Words med en ikon på hemskärmen.', 'Då hittar du appen snabbare.'],
      iphone: ['Öppna Tap for Words i Safari.', 'Tryck på ”Dela”. På nyare iPhone trycker du först på de tre prickarna.', 'Välj ”Lägg till på hemskärmen”.', 'Tryck på ”Lägg till”.'],
      android: ['Öppna Tap for Words i webbläsaren.', 'Öppna webbläsarens meny.', 'Välj ”Installera appen” eller ”Lägg till på startskärmen”.'],
      fertig: 'Tap for Words är redan installerad.',
    },
    angehoerige: [
      { titel: 'Ställ in tillsammans', absaetze: ['Välj tillsammans ord och meningar som är viktiga i vardagen.', 'Använd egna foton, till exempel av människor, platser eller saker.', 'Lägg rutor som används ofta så att de är lätta att nå.', 'Prova tillsammans vilken storlek och vilken röst som känns bra.'] },
      { titel: 'I samtalet', absaetze: ['Ge personen tid.', 'Ställ en fråga i taget.', 'Låt personen själv bestämma vad hen vill visa eller säga.', 'Ett foto, en gest eller ett enda ord kan också hjälpa er att förstå varandra.'] },
      { titel: 'Viktigt', absaetze: ['Alla med afasi har olika förmågor och behov.', 'Anpassa appen tillsammans efter de behoven.', 'Tap for Words stödjer kommunikationen i vardagen. Appen ersätter inte logopedi.'] },
    ],
  },
  pl: {
    nav: { hilfe: 'Pomoc', kacheln: 'Rozmowa za pomocą kafelków', eigene: 'Tworzenie własnych kafelków', anordnen: 'Układanie kafelków', schreiben: 'Pisanie', zeichnen: 'Rysowanie', wort: 'Znajdź słowo', karte: 'Moja karta afazji', ton: 'Brak dźwięku?', install: 'Zainstaluj aplikację', angehoerige: 'Dla bliskich' },
    beschreibung: 'Pomoc do Tap for Words: kafelki, pisanie tekstu, szukanie słów, karta afazji i dźwięk.',
    kacheln: ['Dotknij kafelka.', 'Aplikacja pokazuje go dużym drukiem i czyta tekst.', 'Możesz odsłuchać tekst jeszcze raz.', 'Możesz też pokazać ekran innej osobie.', 'Przyciskami „{davor}” i „{weiter}” zmieniasz strony z kafelkami.', 'Domek obok numeru strony jednym dotknięciem przenosi na pierwszą stronę.'],
    eigene: {
      schritte: ['Dotknij na dole koła zębatego „{einstellungen}”, a potem „{meineKacheln}”.', 'Dotknij „{neu}”.', 'Napisz słowo lub zdanie. Możesz też wybrać zdjęcie.', 'Dotknij „{speichern}”.'],
      danach: ['Możesz użyć własnych zdjęć lub obrazków z aplikacji.', 'Zdjęcie bez tekstu też może być kafelkiem.', '„{vorschlaege}” pomagają znaleźć odpowiedni tekst.'],
    },
    anordnen: ['Kafelki możesz dostosować z każdej strony.', 'Dotknij na dole koła zębatego „{einstellungen}”.', 'Potem dotknij „{meineKacheln}” na samej górze.', 'Możesz przesuwać kafelki i wybrać ich wielkość.', 'Często używane kafelki połóż tam, gdzie łatwo ich dotknąć.', 'Dotknij „{fertig}”, aby zapisać zmiany.'],
    schreiben: ['Dotknij „{schreiben}” na dole.', 'Napisz to, co chcesz powiedzieć.', 'Możesz odsłuchać tekst lub pokazać go komuś.', '„{grosseTasten}” pokazuje duże litery zamiast zwykłej klawiatury.', '„{leeren}” czyści pole. Jeśli wyczyścisz je przez pomyłkę, dotknij „{rueckgaengig}”.'],
    zeichnen: ['Dotknij „{zeichnen}” na dole.', 'Rysuj lub pisz palcem na polu.', 'Pokaż rysunek rozmówcy.', '„{rueckgaengig}” usuwa ostatnią linię.', '„{leeren}” czyści pole. Jeśli wyczyścisz je przez pomyłkę, dotknij „{rueckgaengig}”.', 'Rysunek zostaje tylko na tym urządzeniu, dopóki nie wyczyścisz pola.'],
    karte: ['Karta afazji wyjaśnia innym, że masz afazję.', 'Możesz pokazać kartę na ekranie.', 'Przyciskiem „{bearbeiten}” możesz dodać swoje dane.', 'Możesz też wydrukować kartę („{drucken}”) lub zapisać ją jako obraz („{sperrbild}”).', 'Wpisuj tylko informacje, które chcesz pokazać innym.'],
    wort: {
      so: 'Jak to działa',
      schritte: ['Dotknij „{schreiben}”, a potem „{wort}”.', 'Opisz słowo, którego szukasz.', 'Dotknij „{wortKnopf}”.', '{anbieter} proponuje słowa.'],
      ruecklinks: ['Jeśli słowo jest linkiem, możesz go dotknąć.', 'Tap for Words otworzy się z tym słowem.', 'Możesz je odsłuchać lub zapisać jako kafelek.'],
      wichtig: 'Ważne',
      hinweise: ['Potrzebny jest internet.', 'Twój opis zostanie wysłany do {anbieter}, gdy dotkniesz „{wortKnopf}”.', 'Może też pojawić się w historii przeglądarki.', 'Nie wpisuj imion i nazwisk, adresów ani danych o zdrowiu.', 'Propozycje mogą być błędne.', '{anbieter} może poprosić o zalogowanie lub zgodę na pliki cookie.', 'Wszystkie inne funkcje Tap for Words działają bez tej usługi AI.'],
    },
    ton: { hinweise: ['Sprawdź głośność urządzenia.', 'Sprawdź, czy podłączone są słuchawki lub inne urządzenie audio.', 'W ustawieniach otwórz „{stimme}”.', 'Wybierz inny głos i spróbuj ponownie.'], testen: 'Sprawdź głos' },
    install: {
      einleitung: ['Możesz otwierać Tap for Words ikoną na ekranie początkowym.', 'Dzięki temu szybciej znajdziesz aplikację.'],
      iphone: ['Otwórz Tap for Words w Safari.', 'Dotknij „Udostępnij”. Na nowszych iPhone’ach najpierw trzech kropek.', 'Wybierz „Do ekranu początkowego”.', 'Dotknij „Dodaj”.'],
      android: ['Otwórz Tap for Words w przeglądarce.', 'Otwórz menu przeglądarki.', 'Wybierz „Zainstaluj aplikację” lub „Dodaj do ekranu głównego”.'],
      fertig: 'Tap for Words jest już zainstalowana.',
    },
    angehoerige: [
      { titel: 'Ustawcie razem', absaetze: ['Wybierzcie razem słowa i zdania ważne na co dzień.', 'Użyjcie własnych zdjęć, na przykład osób, miejsc lub przedmiotów.', 'Często używane kafelki połóżcie tam, gdzie łatwo ich dotknąć.', 'Sprawdźcie razem, która wielkość kafelków i który głos są wygodne.'] },
      { titel: 'W rozmowie', absaetze: ['Daj tej osobie czas.', 'Zadawaj po jednym pytaniu.', 'Pozwól, by sama zdecydowała, co chce pokazać lub powiedzieć.', 'Zdjęcie, gest lub jedno słowo też pomagają się porozumieć.'] },
      { titel: 'Ważne', absaetze: ['Każda osoba z afazją ma inne możliwości i potrzeby.', 'Razem dopasujcie aplikację do tych potrzeb.', 'Tap for Words wspiera codzienną komunikację. Aplikacja nie zastępuje terapii logopedycznej.'] },
    ],
  },
};

function fuelle<T>(wert: T, werte: Record<string, string>): T {
  if (typeof wert === 'string') return fuelleAnbieter(wert.replace(/\{(\w+)\}/g, (ganz, name: string) => werte[name] ?? ganz)) as T;
  if (Array.isArray(wert)) return wert.map((w) => fuelle(w, werte)) as T;
  return Object.fromEntries(Object.entries(wert as object).map(([k, w]) => [k, fuelle(w, werte)])) as T;
}

export function hilfeTexte(sprache: Sprache): HilfeTexte {
  const f = sprechhilfe(sprache);
  const z = ZEICHNEN_TEXTE[sprache];
  return fuelle(ROH[sprache], {
    davor: f.rahmen.davor,
    weiter: f.rahmen.mehr,
    neu: f.meineseite.hinzufuegen,
    speichern: f.client.speichern,
    vorschlaege: f.meineseite.satzvorschlaege,
    einstellungen: f.reiter.hilfe,
    fertig: f.client.fertig,
    schreiben: z.schreiben,
    zeichnen: z.zeichnen,
    leeren: z.leeren,
    rueckgaengig: f.meineseite.rueckgaengig,
    meineKacheln: z.meineKacheln,
    grosseTasten: f.schreibseite.grosseTasten,
    wort: f.schreibseite.wortFinden.titel,
    wortKnopf: fuelleAnbieter(f.schreibseite.wortFinden.knopf),
    bearbeiten: f.karteseite.bearbeiten,
    drucken: f.karteseite.drucken,
    sperrbild: f.karteseite.sperrbild,
    stimme: f.hilfeseite.bereiche.ton.titel,
  });
}

export const THEMEN = ['hilfeKacheln', 'hilfeEigene', 'hilfeAnordnen', 'hilfeSchreiben', 'hilfeZeichnen', 'hilfeKarte', 'angehoerige'] as const;
export type Thema = (typeof THEMEN)[number];
