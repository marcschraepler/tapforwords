/**
 * “Studies on pictures and symbols” on Research & design, and the short research block in the desktop column.
 * Figures and limits were checked against the originals, see docs/research-evidence.md. No effect of the app may be claimed here.
 */
import type { Language } from './bases';

/** Order of the study cards; every text list below follows it. */
export const PICTURE_STUDIES = ['reymond2022', 'mckelvey2010', 'griffith2014', 'thiessen2022', 'leung2011'] as const;

/** Leung et al. 2011, table 3, participants aged 65 and over: share of icons whose meaning was given correctly. */
export const ICON_LABEL_SHARES = [38, 71, 73] as const;

interface Study { people: string; result: string; limit: string; use: string }

export interface StudyTexts {
  /** Desktop column. */
  columnTitle: string;
  columnText: string;
  heading: string;
  intro: string;
  labels: { people: string; result: string; limit: string; use: string };
  studies: [Study, Study, Study, Study, Study];
  chartTitle: string;
  bars: [string, string, string];
  chartNote: string;
  /** What is assumption, not finding. */
  open: string;
}

export const STUDY_TEXTS: Record<Language, StudyTexts> = {
  de: {
    columnTitle: 'An Forschung orientierte Gestaltung',
    columnText: 'Tap for Words orientiert sich an Forschung zur unterstützten Kommunikation, zur Aphasie und zur digitalen Barrierefreiheit. Verständliche Bilder, kurze Beschriftungen und persönliche Fotos sind Teil dieses Gestaltungsansatzes.',
    heading: 'Studien zu Bildern und Symbolen',
    intro: 'Diese Studien haben unsere Entscheidungen zu Bildern, Symbolen und Fotos geprägt. Keine davon hat Tap for Words untersucht.',
    labels: { people: 'Untersucht', result: 'Ergebnis', limit: 'Grenzen', use: 'Bei uns' },
    studies: [
      { people: '33 Menschen mit Aphasie und 33 ohne Aphasie benannten 128 Bilder: farbige Fotos und gestaltete Zeichnungen.', result: 'Zwischen Fotos und Zeichnungen zeigte sich kein deutlicher Unterschied, weder bei richtigen Antworten noch beim Tempo.', limit: 'Untersucht wurde das Benennen, nicht das Auswählen einer Aussage. Die Bilder waren andere als unsere.', use: 'Farbige, konkrete Zeichnungen auf den Kacheln.' },
      { people: '8 Erwachsene mit schwerer Aphasie ordneten Wörtern Bilder zu.', result: 'Mit persönlichen Fotos aus dem eigenen Leben gelang die Zuordnung genauer. Die Teilnehmenden bevorzugten sie auch.', limit: 'Sehr kleine Gruppe, eine einzelne Aufgabe.', use: 'Jede Kachel kann ein eigenes Foto zeigen.' },
      { people: '4 Erwachsene mit Aphasie erzählten Geschichten mit einer Kommunikationshilfe nach.', result: 'Persönliche Fotos wurden häufiger genutzt, Zeichnungen aber als ebenso hilfreich bewertet. Text nutzten alle vier.', limit: 'Einzelfälle. Die Autorinnen empfehlen, die passende Kombination für jede Person zu prüfen.', use: 'Bild und Wort stehen zusammen, Fotos sind eine Möglichkeit.' },
      { people: '21 Erwachsene mit Aphasie erkannten Themen in Bildrastern und in Szenenfotos, mit Blickmessung.', result: 'Beides wurde fast immer richtig erkannt. Szenenfotos wurden schneller verarbeitet.', limit: 'Es ging um das Verstehen eines Themas, nicht um das Mitteilen.', use: 'Wir nutzen ein Raster. Diese Studie spricht nicht für einen Vorteil des Rasters.' },
      { people: '18 Personen ab 65 Jahren und 18 jüngere Erwachsene erklärten Symbole von Mobilgeräten. Sie hatten keine Aphasie.', result: 'Mit Beschriftung wurden Symbole deutlich häufiger verstanden. Symbole mit naheliegender Bedeutung waren leichter.', limit: 'Ältere Gerätesymbole, auf Papier gezeigt.', use: 'Wichtige Bedienzeichen stehen mit einem Wort.' },
    ],
    chartTitle: 'Bedeutung richtig erklärt, Personen ab 65 Jahren',
    bars: ['Nur Symbol', 'Symbol mit Wort', 'Nur Wort'],
    chartNote: 'Mittlerer Anteil richtig erklärter Symbole, 18 Personen. Keine Studie mit Menschen mit Aphasie und keine Studie zu Tap for Words.',
    open: 'Dass farbige Bilder besser sind als einfarbige Symbole oder umgekehrt, ist damit nicht gezeigt. Auch die Aufteilung der Tafel und die Farben für Ja und Nein sind unsere Annahmen und noch mit Betroffenen zu prüfen.',
  },
  en: {
    columnTitle: 'Research-informed design',
    columnText: 'Tap for Words draws on research into augmentative and alternative communication, aphasia and digital accessibility. Clear pictures, short labels and personal photos are part of this design approach.',
    heading: 'Studies on pictures and symbols',
    intro: 'These studies shaped our decisions on pictures, symbols and photos. None of them examined Tap for Words.',
    labels: { people: 'Studied', result: 'Result', limit: 'Limits', use: 'In our app' },
    studies: [
      { people: '33 people with aphasia and 33 without named 128 pictures: color photographs and designed drawings.', result: 'There was no clear difference between photographs and drawings, neither in correct answers nor in speed.', limit: 'The task was naming, not choosing a message. The pictures were not ours.', use: 'Colored, concrete drawings on the tiles.' },
      { people: '8 adults with severe aphasia matched words with pictures.', result: 'Matching was more accurate with personal photos from their own lives. Participants also preferred them.', limit: 'A very small group and a single task.', use: 'Every tile can show a personal photo.' },
      { people: '4 adults with aphasia retold stories with a communication device.', result: 'Personal photos were used more often, but drawings were rated just as helpful. All four used text.', limit: 'Individual cases. The authors advise finding the right combination for each person.', use: 'Picture and word appear together, photos are an option.' },
      { people: '21 adults with aphasia identified themes in picture grids and in photo scenes, with eye tracking.', result: 'Both were identified correctly almost every time. Photo scenes were processed faster.', limit: 'The task was understanding a theme, not expressing something.', use: 'We use a grid. This study does not speak for an advantage of the grid.' },
      { people: '18 people aged 65 and over and 18 younger adults explained icons from mobile devices. They did not have aphasia.', result: 'Icons with a label were understood far more often. Icons with an obvious meaning were easier.', limit: 'Older device icons, shown on paper.', use: 'Important controls come with a word.' },
    ],
    chartTitle: 'Meaning explained correctly, people aged 65 and over',
    bars: ['Icon only', 'Icon with word', 'Word only'],
    chartNote: 'Mean share of icons explained correctly, 18 people. Not a study with people with aphasia and not a study of Tap for Words.',
    open: 'This does not show that colored pictures are better than plain icons, or the other way round. The arrangement of the board and the colors for Yes and No are also our assumptions and still need to be tested with people with aphasia.',
  },
  fr: {
    columnTitle: 'Une conception éclairée par la recherche',
    columnText: 'Tap for Words s’appuie sur la recherche sur la communication alternative et améliorée, l’aphasie et l’accessibilité numérique. Des images claires, des mots courts et des photos personnelles font partie de cette démarche.',
    heading: 'Études sur les images et les symboles',
    intro: 'Ces études ont guidé nos choix d’images, de symboles et de photos. Aucune n’a étudié Tap for Words.',
    labels: { people: 'Étudié', result: 'Résultat', limit: 'Limites', use: 'Chez nous' },
    studies: [
      { people: '33 personnes aphasiques et 33 personnes sans aphasie ont nommé 128 images : photos en couleur et dessins conçus par des graphistes.', result: 'Aucune différence nette entre photos et dessins, ni pour les réponses justes ni pour la rapidité.', limit: 'La tâche était de nommer, pas de choisir un message. Ces images n’étaient pas les nôtres.', use: 'Des dessins concrets en couleur sur les cases.' },
      { people: '8 adultes avec une aphasie sévère ont associé des mots et des images.', result: 'L’association était plus juste avec des photos personnelles. Les participants les préféraient aussi.', limit: 'Très petit groupe, une seule tâche.', use: 'Chaque case peut montrer une photo personnelle.' },
      { people: '4 adultes aphasiques ont raconté des histoires avec une aide à la communication.', result: 'Les photos personnelles ont été plus utilisées, mais les dessins ont été jugés tout aussi utiles. Tous les quatre ont utilisé le texte.', limit: 'Cas individuels. Les autrices conseillent de chercher la bonne combinaison pour chaque personne.', use: 'Image et mot vont ensemble, la photo est une possibilité.' },
      { people: '21 adultes aphasiques ont reconnu des thèmes dans des grilles d’images et dans des scènes photo, avec suivi du regard.', result: 'Les deux ont été reconnus presque à chaque fois. Les scènes photo ont été traitées plus vite.', limit: 'Il s’agissait de comprendre un thème, pas de s’exprimer.', use: 'Nous utilisons une grille. Cette étude ne montre pas d’avantage de la grille.' },
      { people: '18 personnes de 65 ans et plus et 18 adultes plus jeunes ont expliqué des symboles d’appareils mobiles. Ils n’avaient pas d’aphasie.', result: 'Avec un mot, les symboles ont été compris bien plus souvent. Les symboles au sens évident étaient plus faciles.', limit: 'Symboles d’anciens appareils, montrés sur papier.', use: 'Les commandes importantes portent un mot.' },
    ],
    chartTitle: 'Sens correctement expliqué, personnes de 65 ans et plus',
    bars: ['Symbole seul', 'Symbole avec mot', 'Mot seul'],
    chartNote: 'Part moyenne de symboles correctement expliqués, 18 personnes. Ce n’est ni une étude avec des personnes aphasiques ni une étude de Tap for Words.',
    open: 'Cela ne montre pas que les images en couleur sont meilleures que les symboles simples, ni l’inverse. La disposition du tableau et les couleurs de Oui et Non sont aussi nos hypothèses, encore à vérifier avec des personnes aphasiques.',
  },
  it: {
    columnTitle: 'Design orientato alla ricerca',
    columnText: 'Tap for Words si orienta alla ricerca sulla comunicazione aumentativa e alternativa, sull’afasia e sull’accessibilità digitale. Immagini chiare, parole brevi e foto personali fanno parte di questo approccio.',
    heading: 'Studi su immagini e simboli',
    intro: 'Questi studi hanno guidato le nostre scelte su immagini, simboli e foto. Nessuno ha esaminato Tap for Words.',
    labels: { people: 'Chi e che cosa', result: 'Risultato', limit: 'Limiti', use: 'Da noi' },
    studies: [
      { people: '33 persone con afasia e 33 senza afasia hanno denominato 128 immagini: foto a colori e disegni creati da grafici.', result: 'Nessuna differenza netta tra foto e disegni, né nelle risposte corrette né nella velocità.', limit: 'Il compito era denominare, non scegliere un messaggio. Le immagini non erano le nostre.', use: 'Disegni concreti a colori sulle caselle.' },
      { people: '8 adulti con afasia grave hanno abbinato parole e immagini.', result: 'Con foto personali l’abbinamento era più preciso. I partecipanti le preferivano anche.', limit: 'Gruppo molto piccolo, un solo compito.', use: 'Ogni casella può mostrare una foto personale.' },
      { people: '4 adulti con afasia hanno raccontato storie con un ausilio per la comunicazione.', result: 'Le foto personali sono state usate di più, ma i disegni sono stati giudicati altrettanto utili. Tutti e quattro hanno usato il testo.', limit: 'Casi singoli. Le autrici consigliano di cercare la combinazione adatta a ogni persona.', use: 'Immagine e parola stanno insieme, la foto è una possibilità.' },
      { people: '21 adulti con afasia hanno riconosciuto temi in griglie di immagini e in scene fotografiche, con tracciamento dello sguardo.', result: 'Entrambe sono state riconosciute quasi sempre. Le scene fotografiche sono state elaborate più in fretta.', limit: 'Si trattava di capire un tema, non di esprimersi.', use: 'Noi usiamo una griglia. Questo studio non indica un vantaggio della griglia.' },
      { people: '18 persone dai 65 anni in su e 18 adulti più giovani hanno spiegato simboli di dispositivi mobili. Non avevano afasia.', result: 'Con una parola i simboli sono stati capiti molto più spesso. I simboli dal significato evidente erano più facili.', limit: 'Simboli di vecchi dispositivi, mostrati su carta.', use: 'I comandi importanti hanno anche una parola.' },
    ],
    chartTitle: 'Significato spiegato correttamente, persone dai 65 anni in su',
    bars: ['Solo simbolo', 'Simbolo con parola', 'Solo parola'],
    chartNote: 'Quota media di simboli spiegati correttamente, 18 persone. Non è uno studio con persone con afasia né uno studio su Tap for Words.',
    open: 'Questo non mostra che le immagini a colori siano migliori dei simboli semplici, né il contrario. Anche la disposizione della tabella e i colori di Sì e No sono nostre ipotesi, ancora da verificare con persone con afasia.',
  },
  es: {
    columnTitle: 'Diseño orientado por la investigación',
    columnText: 'Tap for Words se orienta en la investigación sobre comunicación aumentativa y alternativa, afasia y accesibilidad digital. Imágenes claras, palabras cortas y fotos personales forman parte de este enfoque.',
    heading: 'Estudios sobre imágenes y símbolos',
    intro: 'Estos estudios han guiado nuestras decisiones sobre imágenes, símbolos y fotos. Ninguno estudió Tap for Words.',
    labels: { people: 'Estudiado', result: 'Resultado', limit: 'Límites', use: 'En la app' },
    studies: [
      { people: '33 personas con afasia y 33 sin afasia nombraron 128 imágenes: fotos en color y dibujos hechos por diseñadores.', result: 'No hubo una diferencia clara entre fotos y dibujos, ni en las respuestas correctas ni en la rapidez.', limit: 'La tarea era nombrar, no elegir un mensaje. Las imágenes no eran las nuestras.', use: 'Dibujos concretos en color en las casillas.' },
      { people: '8 adultos con afasia grave relacionaron palabras con imágenes.', result: 'Con fotos personales acertaron más. Los participantes también las preferían.', limit: 'Grupo muy pequeño y una sola tarea.', use: 'Cada casilla puede mostrar una foto personal.' },
      { people: '4 adultos con afasia contaron historias con un comunicador.', result: 'Usaron más las fotos personales, pero valoraron los dibujos como igual de útiles. Los cuatro usaron el texto.', limit: 'Casos individuales. Las autoras aconsejan buscar la combinación adecuada para cada persona.', use: 'Imagen y palabra van juntas, la foto es una opción.' },
      { people: '21 adultos con afasia identificaron temas en cuadrículas de imágenes y en escenas fotográficas, con seguimiento ocular.', result: 'Ambas se identificaron bien casi siempre. Las escenas fotográficas se procesaron más rápido.', limit: 'Se trataba de comprender un tema, no de expresarse.', use: 'Usamos una cuadrícula. Este estudio no indica una ventaja de la cuadrícula.' },
      { people: '18 personas de 65 años o más y 18 adultos más jóvenes explicaron símbolos de dispositivos móviles. No tenían afasia.', result: 'Con una palabra, los símbolos se entendieron mucho más a menudo. Los símbolos de significado evidente fueron más fáciles.', limit: 'Símbolos de dispositivos antiguos, mostrados en papel.', use: 'Los controles importantes llevan una palabra.' },
    ],
    chartTitle: 'Significado bien explicado, personas de 65 años o más',
    bars: ['Solo símbolo', 'Símbolo con palabra', 'Solo palabra'],
    chartNote: 'Proporción media de símbolos bien explicados, 18 personas. No es un estudio con personas con afasia ni un estudio de Tap for Words.',
    open: 'Esto no muestra que las imágenes en color sean mejores que los símbolos sencillos, ni lo contrario. La disposición del tablero y los colores de Sí y No también son suposiciones nuestras, aún por comprobar con personas con afasia.',
  },
  pt: {
    columnTitle: 'Design orientado pela pesquisa',
    columnText: 'O Tap for Words se orienta pela pesquisa sobre comunicação aumentativa e alternativa, afasia e acessibilidade digital. Imagens claras, palavras curtas e fotos pessoais fazem parte dessa abordagem.',
    heading: 'Estudos sobre imagens e símbolos',
    intro: 'Estes estudos orientaram nossas decisões sobre imagens, símbolos e fotos. Nenhum deles estudou o Tap for Words.',
    labels: { people: 'Estudado', result: 'Resultado', limit: 'Limites', use: 'No app' },
    studies: [
      { people: '33 pessoas com afasia e 33 sem afasia nomearam 128 imagens: fotos coloridas e desenhos feitos por designers.', result: 'Não houve diferença clara entre fotos e desenhos, nem nas respostas corretas nem na rapidez.', limit: 'A tarefa era nomear, não escolher uma mensagem. As imagens não eram as nossas.', use: 'Desenhos concretos e coloridos nos blocos.' },
      { people: '8 adultos com afasia grave associaram palavras a imagens.', result: 'Com fotos pessoais, a associação foi mais precisa. Os participantes também as preferiram.', limit: 'Grupo muito pequeno e uma única tarefa.', use: 'Cada bloco pode mostrar uma foto pessoal.' },
      { people: '4 adultos com afasia recontaram histórias com um recurso de comunicação.', result: 'As fotos pessoais foram mais usadas, mas os desenhos foram avaliados como igualmente úteis. Os quatro usaram o texto.', limit: 'Casos individuais. As autoras aconselham buscar a combinação certa para cada pessoa.', use: 'Imagem e palavra ficam juntas, a foto é uma opção.' },
      { people: '21 adultos com afasia identificaram temas em grades de imagens e em cenas fotográficas, com rastreamento ocular.', result: 'Ambas foram identificadas corretamente quase sempre. As cenas fotográficas foram processadas mais rápido.', limit: 'Tratava-se de entender um tema, não de se expressar.', use: 'Usamos uma grade. Este estudo não indica vantagem da grade.' },
      { people: '18 pessoas com 65 anos ou mais e 18 adultos mais jovens explicaram símbolos de aparelhos móveis. Elas não tinham afasia.', result: 'Com uma palavra, os símbolos foram entendidos com muito mais frequência. Símbolos de significado evidente foram mais fáceis.', limit: 'Símbolos de aparelhos antigos, mostrados em papel.', use: 'Os controles importantes têm uma palavra.' },
    ],
    chartTitle: 'Significado explicado corretamente, pessoas com 65 anos ou mais',
    bars: ['Só símbolo', 'Símbolo com palavra', 'Só palavra'],
    chartNote: 'Proporção média de símbolos explicados corretamente, 18 pessoas. Não é um estudo com pessoas com afasia nem um estudo do Tap for Words.',
    open: 'Isso não mostra que imagens coloridas sejam melhores que símbolos simples, nem o contrário. A disposição do quadro e as cores de Sim e Não também são suposições nossas, ainda a verificar com pessoas com afasia.',
  },
  nl: {
    columnTitle: 'Door onderzoek geïnspireerd ontwerp',
    columnText: 'Tap for Words sluit aan bij onderzoek naar ondersteunde communicatie, afasie en digitale toegankelijkheid. Duidelijke afbeeldingen, korte woorden en persoonlijke foto’s horen bij deze aanpak.',
    heading: 'Studies over afbeeldingen en symbolen',
    intro: 'Deze studies hebben onze keuzes voor afbeeldingen, symbolen en foto’s bepaald. Geen ervan onderzocht Tap for Words.',
    labels: { people: 'Onderzocht', result: 'Resultaat', limit: 'Grenzen', use: 'Bij ons' },
    studies: [
      { people: '33 mensen met afasie en 33 zonder afasie benoemden 128 afbeeldingen: kleurenfoto’s en ontworpen tekeningen.', result: 'Er was geen duidelijk verschil tussen foto’s en tekeningen, niet in goede antwoorden en niet in snelheid.', limit: 'De taak was benoemen, niet een boodschap kiezen. Het waren niet onze afbeeldingen.', use: 'Concrete tekeningen in kleur op de tegels.' },
      { people: '8 volwassenen met ernstige afasie koppelden woorden aan afbeeldingen.', result: 'Met persoonlijke foto’s ging dat nauwkeuriger. De deelnemers hadden er ook een voorkeur voor.', limit: 'Een heel kleine groep en één taak.', use: 'Elke tegel kan een eigen foto tonen.' },
      { people: '4 volwassenen met afasie vertelden verhalen na met een communicatiehulpmiddel.', result: 'Persoonlijke foto’s werden vaker gebruikt, maar tekeningen werden even nuttig gevonden. Alle vier gebruikten tekst.', limit: 'Losse gevallen. De auteurs raden aan voor elke persoon de juiste combinatie te zoeken.', use: 'Afbeelding en woord staan samen, een foto is een mogelijkheid.' },
      { people: '21 volwassenen met afasie herkenden thema’s in rasters met afbeeldingen en in fotoscènes, met oogmeting.', result: 'Beide werden bijna altijd goed herkend. Fotoscènes werden sneller verwerkt.', limit: 'Het ging om begrijpen van een thema, niet om iets duidelijk maken.', use: 'Wij gebruiken een raster. Deze studie wijst niet op een voordeel van het raster.' },
      { people: '18 mensen van 65 jaar en ouder en 18 jongere volwassenen legden symbolen van mobiele apparaten uit. Zij hadden geen afasie.', result: 'Met een woord erbij werden symbolen veel vaker begrepen. Symbolen met een voor de hand liggende betekenis waren makkelijker.', limit: 'Symbolen van oudere apparaten, getoond op papier.', use: 'Belangrijke knoppen hebben een woord.' },
    ],
    chartTitle: 'Betekenis goed uitgelegd, mensen van 65 jaar en ouder',
    bars: ['Alleen symbool', 'Symbool met woord', 'Alleen woord'],
    chartNote: 'Gemiddeld aandeel goed uitgelegde symbolen, 18 personen. Geen studie met mensen met afasie en geen studie naar Tap for Words.',
    open: 'Dit laat niet zien dat gekleurde afbeeldingen beter zijn dan eenvoudige symbolen, of andersom. Ook de indeling van het bord en de kleuren voor Ja en Nee zijn onze aannames en moeten nog met mensen met afasie worden getest.',
  },
  sv: {
    columnTitle: 'Utformning med stöd i forskning',
    columnText: 'Tap for Words utgår från forskning om alternativ och kompletterande kommunikation, afasi och digital tillgänglighet. Tydliga bilder, korta ord och egna foton är en del av utformningen.',
    heading: 'Studier om bilder och symboler',
    intro: 'De här studierna har påverkat våra val av bilder, symboler och foton. Ingen av dem har undersökt Tap for Words.',
    labels: { people: 'Undersökt', result: 'Resultat', limit: 'Begränsningar', use: 'Hos oss' },
    studies: [
      { people: '33 personer med afasi och 33 utan afasi benämnde 128 bilder: färgfoton och formgivna teckningar.', result: 'Det fanns ingen tydlig skillnad mellan foton och teckningar, varken i rätta svar eller i snabbhet.', limit: 'Uppgiften var att benämna, inte att välja ett budskap. Bilderna var inte våra.', use: 'Konkreta teckningar i färg på rutorna.' },
      { people: '8 vuxna med svår afasi parade ihop ord och bilder.', result: 'Med personliga foton blev det oftare rätt. Deltagarna föredrog dem också.', limit: 'En mycket liten grupp och en enda uppgift.', use: 'Varje ruta kan visa ett eget foto.' },
      { people: '4 vuxna med afasi återberättade historier med ett kommunikationshjälpmedel.', result: 'Personliga foton användes oftare, men teckningar bedömdes som lika hjälpsamma. Alla fyra använde text.', limit: 'Enskilda fall. Författarna råder till att hitta rätt kombination för varje person.', use: 'Bild och ord visas tillsammans, foton är en möjlighet.' },
      { people: '21 vuxna med afasi kände igen teman i bildrutnät och i fotoscener, med ögonrörelsemätning.', result: 'Båda kändes igen rätt nästan varje gång. Fotoscener bearbetades snabbare.', limit: 'Det handlade om att förstå ett tema, inte om att uttrycka sig.', use: 'Vi använder ett rutnät. Studien talar inte för någon fördel med rutnätet.' },
      { people: '18 personer från 65 år och 18 yngre vuxna förklarade symboler från mobila enheter. De hade inte afasi.', result: 'Med ett ord förstods symbolerna mycket oftare. Symboler med en närliggande betydelse var lättare.', limit: 'Symboler från äldre enheter, visade på papper.', use: 'Viktiga knappar har ett ord.' },
    ],
    chartTitle: 'Betydelsen rätt förklarad, personer från 65 år',
    bars: ['Bara symbol', 'Symbol med ord', 'Bara ord'],
    chartNote: 'Genomsnittlig andel rätt förklarade symboler, 18 personer. Inte en studie med personer med afasi och inte en studie av Tap for Words.',
    open: 'Det här visar inte att färgbilder är bättre än enkla symboler, eller tvärtom. Tavlans uppdelning och färgerna för Ja och Nej är också våra antaganden och behöver prövas med personer med afasi.',
  },
  pl: {
    columnTitle: 'Projekt inspirowany badaniami',
    columnText: 'Tap for Words czerpie z badań nad komunikacją wspomagającą i alternatywną, afazją i dostępnością cyfrową. Zrozumiałe obrazki, krótkie podpisy i osobiste zdjęcia są częścią tego podejścia.',
    heading: 'Badania o obrazkach i symbolach',
    intro: 'Te badania wpłynęły na nasze decyzje dotyczące obrazków, symboli i zdjęć. Żadne z nich nie dotyczyło Tap for Words.',
    labels: { people: 'Kto i co', result: 'Wynik', limit: 'Ograniczenia', use: 'U nas' },
    studies: [
      { people: '33 osoby z afazją i 33 osoby bez afazji nazywały 128 obrazów: kolorowe zdjęcia i rysunki projektantów.', result: 'Nie było wyraźnej różnicy między zdjęciami a rysunkami, ani w poprawnych odpowiedziach, ani w szybkości.', limit: 'Zadaniem było nazywanie, a nie wybór wypowiedzi. To nie były nasze obrazki.', use: 'Kolorowe, konkretne rysunki na kafelkach.' },
      { people: '8 dorosłych z ciężką afazją dopasowywało słowa do obrazów.', result: 'Z osobistymi zdjęciami dopasowanie było dokładniejsze. Uczestnicy też je woleli.', limit: 'Bardzo mała grupa i jedno zadanie.', use: 'Każdy kafelek może pokazać własne zdjęcie.' },
      { people: '4 dorosłych z afazją opowiadało historie z pomocą urządzenia do komunikacji.', result: 'Osobistych zdjęć używano częściej, ale rysunki oceniono jako równie pomocne. Wszyscy czworo używali tekstu.', limit: 'Pojedyncze przypadki. Autorki radzą szukać właściwego połączenia dla każdej osoby.', use: 'Obrazek i słowo są razem, zdjęcie jest możliwością.' },
      { people: '21 dorosłych z afazją rozpoznawało tematy w siatkach obrazków i na zdjęciach scen, z pomiarem ruchu oczu.', result: 'Jedne i drugie rozpoznawano prawie zawsze. Zdjęcia scen przetwarzano szybciej.', limit: 'Chodziło o zrozumienie tematu, a nie o przekazanie czegoś.', use: 'Używamy siatki. To badanie nie wskazuje na przewagę siatki.' },
      { people: '18 osób w wieku od 65 lat i 18 młodszych dorosłych wyjaśniało symbole z urządzeń mobilnych. Nie miały afazji.', result: 'Z podpisem symbole rozumiano znacznie częściej. Symbole o oczywistym znaczeniu były łatwiejsze.', limit: 'Symbole starszych urządzeń, pokazane na papierze.', use: 'Ważne przyciski mają podpis.' },
    ],
    chartTitle: 'Znaczenie wyjaśnione poprawnie, osoby od 65 lat',
    bars: ['Tylko symbol', 'Symbol ze słowem', 'Tylko słowo'],
    chartNote: 'Średni udział poprawnie wyjaśnionych symboli, 18 osób. To nie jest badanie osób z afazją ani badanie Tap for Words.',
    open: 'To nie pokazuje, że kolorowe obrazki są lepsze od prostych symboli ani odwrotnie. Układ tablicy oraz kolory Tak i Nie to także nasze założenia, które trzeba jeszcze sprawdzić z osobami z afazją.',
  },
  tr: {
    columnTitle: 'Araştırmalardan yararlanan tasarım',
    columnText: 'Tap for Words; destekleyici ve alternatif iletişim, afazi ve dijital erişilebilirlik araştırmalarından yararlanır. Anlaşılır resimler, kısa yazılar ve kişisel fotoğraflar bu yaklaşımın parçasıdır.',
    heading: 'Resimler ve simgeler üzerine araştırmalar',
    intro: 'Bu araştırmalar resim, simge ve fotoğraf kararlarımızı etkiledi. Hiçbiri Tap for Words’ü incelemedi.',
    labels: { people: 'İncelenen', result: 'Sonuç', limit: 'Sınırlar', use: 'Bizde' },
    studies: [
      { people: 'Afazili 33 kişi ve afazisi olmayan 33 kişi 128 resmi adlandırdı: renkli fotoğraflar ve tasarlanmış çizimler.', result: 'Fotoğraflar ile çizimler arasında doğru yanıtta da hızda da belirgin bir fark görülmedi.', limit: 'Görev adlandırmaktı, bir mesaj seçmek değildi. Resimler bizim resimlerimiz değildi.', use: 'Kutucuklarda renkli, somut çizimler.' },
      { people: 'Ağır afazili 8 yetişkin sözcükleri resimlerle eşleştirdi.', result: 'Kişisel fotoğraflarla eşleştirme daha doğruydu. Katılımcılar da bunları tercih etti.', limit: 'Çok küçük bir grup ve tek bir görev.', use: 'Her kutucuk kişisel bir fotoğraf gösterebilir.' },
      { people: 'Afazili 4 yetişkin bir iletişim aracıyla öyküler anlattı.', result: 'Kişisel fotoğraflar daha sık kullanıldı, ama çizimler de aynı ölçüde yararlı bulundu. Dördü de yazıyı kullandı.', limit: 'Tek tek olgular. Yazarlar her kişi için uygun birleşimi aramayı öneriyor.', use: 'Resim ve sözcük birlikte durur, fotoğraf bir seçenektir.' },
      { people: 'Afazili 21 yetişkin, resim tablolarında ve sahne fotoğraflarında konuları tanıdı; göz hareketleri ölçüldü.', result: 'İkisi de neredeyse her zaman doğru tanındı. Sahne fotoğrafları daha hızlı işlendi.', limit: 'Konu bir temayı anlamaktı, kendini ifade etmek değildi.', use: 'Biz tablo kullanıyoruz. Bu araştırma tablonun üstünlüğünü göstermez.' },
      { people: '65 yaş ve üstü 18 kişi ile daha genç 18 yetişkin, mobil cihaz simgelerini açıkladı. Afazileri yoktu.', result: 'Yazılı simgeler çok daha sık anlaşıldı. Anlamı açık olan simgeler daha kolaydı.', limit: 'Eski cihazların simgeleri, kâğıt üzerinde gösterildi.', use: 'Önemli düğmelerde bir sözcük bulunur.' },
    ],
    chartTitle: 'Anlamı doğru açıklananlar, 65 yaş ve üstü',
    bars: ['Yalnız simge', 'Simge ve sözcük', 'Yalnız sözcük'],
    chartNote: 'Doğru açıklanan simgelerin ortalama oranı, 18 kişi. Afazili kişilerle yapılmış bir araştırma değildir, Tap for Words araştırması da değildir.',
    open: 'Bu, renkli resimlerin sade simgelerden daha iyi olduğunu ya da tersini göstermez. Tablonun düzeni ile Evet ve Hayır renkleri de bizim varsayımlarımızdır; afazili kişilerle henüz denenmedi.',
  },
  uk: {
    columnTitle: 'Дизайн з орієнтиром на дослідження',
    columnText: 'Tap for Words спирається на дослідження альтернативної та додаткової комунікації, афазії й цифрової доступності. Зрозумілі малюнки, короткі підписи та особисті фото є частиною цього підходу.',
    heading: 'Дослідження про малюнки та символи',
    intro: 'Ці дослідження вплинули на наші рішення щодо малюнків, символів і фото. Жодне з них не вивчало Tap for Words.',
    labels: { people: 'Кого і що вивчали', result: 'Результат', limit: 'Обмеження', use: 'У нас' },
    studies: [
      { people: '33 людини з афазією та 33 без афазії називали 128 зображень: кольорові фото й малюнки дизайнерів.', result: 'Чіткої різниці між фото й малюнками не було ні в правильних відповідях, ні у швидкості.', limit: 'Завданням було називати, а не вибирати повідомлення. Це були не наші малюнки.', use: 'Кольорові конкретні малюнки на плитках.' },
      { people: '8 дорослих із тяжкою афазією добирали зображення до слів.', result: 'З особистими фото вони робили це точніше. Учасники також віддавали їм перевагу.', limit: 'Дуже мала група й одне завдання.', use: 'Кожна плитка може показувати власне фото.' },
      { people: '4 дорослі з афазією переказували історії за допомогою засобу комунікації.', result: 'Особисті фото використовували частіше, але малюнки оцінили як такі самі корисні. Усі четверо користувалися текстом.', limit: 'Окремі випадки. Авторки радять шукати відповідне поєднання для кожної людини.', use: 'Малюнок і слово стоять разом, фото є можливістю.' },
      { people: '21 дорослий з афазією розпізнавав теми в сітках малюнків і на фото сцен; вимірювали рухи очей.', result: 'І те, і те майже завжди розпізнавали правильно. Фото сцен опрацьовували швидше.', limit: 'Ішлося про розуміння теми, а не про висловлювання.', use: 'Ми використовуємо сітку. Це дослідження не свідчить про перевагу сітки.' },
      { people: '18 людей віком від 65 років і 18 молодших дорослих пояснювали символи мобільних пристроїв. Афазії вони не мали.', result: 'Із підписом символи розуміли значно частіше. Символи з очевидним значенням були легшими.', limit: 'Символи старіших пристроїв, показані на папері.', use: 'Важливі кнопки мають підпис.' },
    ],
    chartTitle: 'Значення пояснено правильно, люди від 65 років',
    bars: ['Лише символ', 'Символ зі словом', 'Лише слово'],
    chartNote: 'Середня частка правильно пояснених символів, 18 людей. Це не дослідження людей з афазією і не дослідження Tap for Words.',
    open: 'Це не показує, що кольорові малюнки кращі за прості символи чи навпаки. Розташування елементів і кольори для Так і Ні також є нашими припущеннями, які ще треба перевірити з людьми з афазією.',
  },
  ru: {
    columnTitle: 'Дизайн с ориентиром на исследования',
    columnText: 'Tap for Words опирается на исследования альтернативной и дополнительной коммуникации, афазии и цифровой доступности. Понятные картинки, короткие подписи и личные фото являются частью этого подхода.',
    heading: 'Исследования о картинках и символах',
    intro: 'Эти исследования повлияли на наши решения о картинках, символах и фото. Ни одно из них не изучало Tap for Words.',
    labels: { people: 'Кого и что изучали', result: 'Результат', limit: 'Ограничение', use: 'У нас' },
    studies: [
      { people: '33 человека с афазией и 33 без афазии называли 128 изображений: цветные фото и рисунки дизайнеров.', result: 'Чёткой разницы между фото и рисунками не было ни в правильных ответах, ни в скорости.', limit: 'Заданием было называть, а не выбирать сообщение. Это были не наши картинки.', use: 'Цветные конкретные картинки на плитках.' },
      { people: '8 взрослых с тяжёлой афазией подбирали изображения к словам.', result: 'С личными фото они делали это точнее. Участники также отдавали им предпочтение.', limit: 'Очень маленькая группа и одно задание.', use: 'Каждая плитка может показывать своё фото.' },
      { people: '4 взрослых с афазией пересказывали истории с помощью средства общения.', result: 'Личные фото использовали чаще, но рисунки оценили как такие же полезные. Все четверо пользовались текстом.', limit: 'Отдельные случаи. Авторы советуют искать подходящее сочетание для каждого человека.', use: 'Картинка и слово стоят вместе, фото является возможностью.' },
      { people: '21 взрослый с афазией распознавал темы в сетках картинок и на фото сцен; измеряли движения глаз.', result: 'И то, и другое почти всегда распознавали правильно. Фото сцен обрабатывали быстрее.', limit: 'Речь шла о понимании темы, а не о высказывании.', use: 'Мы используем сетку. Это исследование не говорит о преимуществе сетки.' },
      { people: '18 людей от 65 лет и 18 более молодых взрослых объясняли символы мобильных устройств. Афазии у них не было.', result: 'С подписью символы понимали значительно чаще. Символы с очевидным значением были легче.', limit: 'Символы старых устройств, показанные на бумаге.', use: 'У важных кнопок есть подпись.' },
    ],
    chartTitle: 'Значение объяснено правильно, люди от 65 лет',
    bars: ['Только символ', 'Символ со словом', 'Только слово'],
    chartNote: 'Средняя доля правильно объяснённых символов, 18 человек. Это не исследование людей с афазией и не исследование Tap for Words.',
    open: 'Это не показывает, что цветные картинки лучше простых символов или наоборот. Расположение элементов и цвета для «Да» и «Нет» тоже являются нашими предположениями, которые ещё нужно проверить с людьми с афазией.',
  },
  zh: {
    columnTitle: '参考研究的设计',
    columnText: 'Tap for Words 参考了辅助沟通、失语症和数字无障碍方面的研究。容易看懂的图片、简短的文字和自己的照片，都是这种设计的一部分。',
    heading: '关于图片和符号的研究',
    intro: '这些研究影响了我们对图片、符号和照片的选择。它们都没有研究 Tap for Words。',
    labels: { people: '研究对象和内容', result: '结果', limit: '局限', use: '我们的做法' },
    studies: [
      { people: '33 位失语症人士和 33 位没有失语症的人说出 128 张图的名称：彩色照片和设计师画的图。', result: '照片和图画之间，正确率和速度都没有明确差别。', limit: '任务是说出名称，不是选择想表达的话。用的也不是我们的图片。', use: '图卡使用彩色、具体的图片。' },
      { people: '8 位重度失语症成年人为词语选择图片。', result: '用自己的照片时，他们选得更准确，也更喜欢自己的照片。', limit: '人数很少，只有一项任务。', use: '每张图卡都可以用自己的照片。' },
      { people: '4 位成年失语症人士用沟通工具复述故事。', result: '自己的照片用得更多，但图画被认为同样有用。四个人都使用了文字。', limit: '只是个案。作者建议为每个人寻找合适的组合。', use: '图片和文字放在一起，照片可以选用。' },
      { people: '21 位成年失语症人士在图片网格和场景照片中辨认主题，同时记录眼动。', result: '两种形式几乎都能认对。场景照片看得更快。', limit: '研究的是理解主题，不是表达自己的意思。', use: '我们使用网格。这项研究没有说明网格更好。' },
      { people: '18 位 65 岁以上的人和 18 位较年轻的成年人解释移动设备上的图标。他们没有失语症。', result: '配上文字后，图标明显更容易懂。意思直接的图标更容易。', limit: '用的是旧设备的图标，而且是在纸上看。', use: '重要按钮都有文字。' },
    ],
    chartTitle: '正确解释意思的比例，65 岁以上',
    bars: ['只有图标', '图标加文字', '只有文字'],
    chartNote: '正确解释图标的平均比例，18 人。这不是失语症研究，也不是对 Tap for Words 的研究。',
    open: '这不能说明彩色图片比简单图标好，也不能说明相反的结论。页面布局以及“是”和“不是”的颜色，也只是我们的设想，还需要和失语症人士一起检验。',
  },
};
