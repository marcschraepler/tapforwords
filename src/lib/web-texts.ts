/**
 * What the website says beyond the app pages (`ueber.daten` is shown in the app too, under “Technik und Datenschutz”).
 * Everything about the app, the project, its maker and research is not here: the website shows
 * the texts of the app pages (about.ts, story-texts.ts, professional-texts.ts), so that nobody reads two versions.
 */
import type { Language } from './bases';

type Entry = [title: string, text: string];

export interface WebTexts {
  ueber: {
    makeTitle: string;
    /** Phrases, writing, drawing, personalizing, aphasia card, find a word. */
    eintraege: [Entry, Entry, Entry, Entry, Entry, Entry];
    brauchen: Entry;
    daten: [backup: string, statistics: string];
    begleitung: [title: string, text: string, family: string];
    gruppen: [family: string, associations: string];
    /** Follows the sentence on the word search from about.ts. */
    dataWord: string;
    therapie: Entry;
    tryOut: string;
    sourceCode: string;
  };
  forschung: {
    sources: string;
  };
}

export const WEB_TEXTS: Record<Language, WebTexts> = {
  de: {
    ueber: {
      makeTitle: 'Was kann ich damit machen?',
      eintraege: [
        ['Sätze vorlesen lassen', 'Tippen Sie auf ein Bild. Die App zeigt den Satz und liest ihn vor.'],
        ['Eigene Texte schreiben', 'Schreiben Sie, was Sie sagen möchten. Zeigen Sie den Text groß oder lassen Sie ihn vorlesen.'],
        ['Zeichnen und von Hand schreiben', 'Zeichnen Sie mit dem Finger Bilder, Zahlen oder Wörter. Sie können die Zeichnung direkt jemandem zeigen.'],
        ['Die App persönlich machen', 'Erstellen Sie Kacheln mit eigenen Wörtern, Sätzen und Fotos. Sie oder ein vertrauter Mensch können auch eine eigene Sprachaufnahme hinzufügen. Passen Sie Größe und Reihenfolge der Kacheln an. Ihre Kommunikationstafel können Sie auch ausdrucken.'],
        ['Den Aphasie-Ausweis zeigen', 'Der Ausweis erklärt anderen, was Ihnen im Gespräch hilft.'],
        ['Fehlende Wörter finden', 'Beschreiben Sie, was Sie meinen. Dann öffnet sich {anbieter}. Das Programm nutzt künstliche Intelligenz (KI) und schlägt Wörter vor.'],
      ],
      brauchen: ['Was brauche ich dafür?', 'Sie können Tap for Words direkt im Browser auf einem Handy, Tablet oder Computer nutzen. Eine Anmeldung ist nicht nötig. Auf Ihrem Handy können Sie die App auch zum Startbildschirm hinzufügen.'],
      daten: ['Sichern Sie Ihre Daten regelmäßig, damit Sie Ihre persönlichen Inhalte bei einem Gerätewechsel wiederherstellen können. Zeichnungen sind nicht Teil der Datensicherung.', 'Die Website verwendet eine Nutzungsstatistik ohne Tracking-Cookies. Ihre persönlichen Texte, Fotos und Sprachaufnahmen werden dabei nicht erfasst.'],
      dataWord: 'Geben Sie dort keine persönlichen Daten ein.',
      begleitung: ['Für Angehörige, Fachpersonen und Verbände', 'Erfahren Sie, für wen Tap for Words geeignet sein kann, wie Sie die App gemeinsam einrichten und welche Grenzen zu beachten sind.', 'Hinweise für Angehörige'],
      gruppen: ['Angehörige können gemeinsam mit der Person Kacheln gestalten: mit vertrauten Worten, eigenen Fotos und wichtigen Sätzen aus dem Alltag.', 'Verbände und Selbsthilfegruppen können den Link und die Tafeln zum Ausdrucken frei weitergeben.'],
      therapie: ['Ist Tap for Words eine Therapie?', 'Nein. Tap for Words hilft bei Gesprächen. Die App ersetzt keine Therapie und stellt keine Diagnose.'],
      tryOut: 'Tap for Words ausprobieren',
      sourceCode: 'Quellcode ansehen',
    },
    forschung: {
      sources: 'Quellen',
    },
  },
  en: {
    ueber: {
      makeTitle: 'What can I do with it?',
      eintraege: [
        ['Hear phrases read aloud', 'Tap a picture. The app shows the phrase and reads it aloud.'],
        ['Write your own text', 'Write what you want to say. Show it in large letters or have it read aloud.'],
        ['Draw or write by hand', 'Use your finger to draw pictures, numbers or words. Show your drawing directly to someone.'],
        ['Make the app your own', 'Create tiles with your own words, phrases and photos. You or someone close to you can also add a personal voice recording. Change the size and order of the tiles. You can also print your communication board.'],
        ['Show your aphasia card', 'The card tells others what helps you in a conversation.'],
        ['Find missing words', 'Describe what you mean. {anbieter} then opens. This artificial intelligence (AI) tool suggests words.'],
      ],
      brauchen: ['What do I need?', 'You can use Tap for Words right in the browser on a phone, tablet or computer. You do not need to sign up. On your phone, you can also add the app to your home screen.'],
      daten: ['Back up your data regularly so that you can restore your personal content when you change devices. Drawings are not part of the backup.', 'The website uses usage statistics without tracking cookies. Your personal texts, photos and voice recordings are not collected.'],
      dataWord: 'Do not enter personal details there.',
      begleitung: ['For families, professionals and associations', 'Find out who Tap for Words may suit, how to set it up together and which limits to keep in mind.', 'Information for family and friends'],
      gruppen: ['Families can create tiles together with the person, using familiar words, personal photos and important everyday phrases.', 'Associations and self-help groups are free to share the link and the printable boards.'],
      therapie: ['Is Tap for Words a therapy?', 'No. Tap for Words helps you in conversations. It does not replace therapy and does not diagnose anything.'],
      tryOut: 'Try Tap for Words',
      sourceCode: 'View source code',
    },
    forschung: {
      sources: 'Sources',
    },
  },
  fr: {
    ueber: {
      makeTitle: 'Que puis-je faire avec l’application ?',
      eintraege: [
        ['Écouter des phrases', 'Touchez une image. L’application affiche la phrase et la lit à voix haute.'],
        ['Écrire votre texte', 'Écrivez ce que vous voulez dire. Affichez le texte en grand ou faites-le lire à voix haute.'],
        ['Dessiner et écrire à la main', 'Dessinez avec le doigt des images, des chiffres ou des mots. Vous pouvez montrer le dessin directement à quelqu’un.'],
        ['Personnaliser l’application', 'Créez des cases avec vos propres mots, phrases et photos. Vous ou un proche pouvez aussi ajouter un enregistrement de voix. Changez la taille et l’ordre des cases. Vous pouvez aussi imprimer votre tableau de communication.'],
        ['Montrer votre carte d’aphasie', 'La carte explique aux autres ce qui vous aide dans la conversation.'],
        ['Trouver les mots qui manquent', 'Décrivez ce que vous voulez dire. {anbieter} s’ouvre alors. Cette intelligence artificielle (IA) propose des mots.'],
      ],
      brauchen: ['De quoi ai-je besoin ?', 'Vous pouvez utiliser Tap for Words directement dans le navigateur, sur un téléphone, une tablette ou un ordinateur. Aucune inscription n’est nécessaire. Sur votre téléphone, vous pouvez aussi ajouter l’application à l’écran d’accueil.'],
      daten: ['Sauvegardez régulièrement vos données pour pouvoir restaurer vos contenus personnels si vous changez d’appareil. Les dessins ne font pas partie de la sauvegarde.', 'Le site utilise une statistique d’utilisation sans cookies de suivi. Vos textes, photos et enregistrements de voix personnels ne sont pas collectés.'],
      dataWord: 'N’y saisissez pas de données personnelles.',
      begleitung: ['Pour les proches, les professionnels et les associations', 'Découvrez à qui Tap for Words peut convenir, comment configurer l’application ensemble et quelles limites prendre en compte.', 'Informations pour les proches'],
      gruppen: ['Les proches peuvent créer des cases avec la personne : des mots familiers, des photos personnelles et des phrases importantes du quotidien.', 'Les associations et les groupes d’entraide peuvent partager librement le lien et les tableaux à imprimer.'],
      therapie: ['Tap for Words est-il une thérapie ?', 'Non. Tap for Words aide à converser. L’application ne remplace pas une thérapie et ne pose aucun diagnostic.'],
      tryOut: 'Essayer Tap for Words',
      sourceCode: 'Voir le code source',
    },
    forschung: {
      sources: 'Sources ',
    },
  },
  it: {
    ueber: {
      makeTitle: 'Che cosa posso fare con l’app?',
      eintraege: [
        ['Ascoltare delle frasi', 'Tocchi un’immagine. L’app mostra la frase e la legge ad alta voce.'],
        ['Scrivere un testo proprio', 'Scriva quello che vuole dire. Mostri il testo in grande o lo faccia leggere ad alta voce.'],
        ['Disegnare e scrivere a mano', 'Disegni con il dito immagini, numeri o parole. Può mostrare subito il disegno a qualcuno.'],
        ['Personalizzare l’app', 'Crei caselle con parole, frasi e foto Sue. Lei o una persona vicina può anche aggiungere una registrazione della voce. Cambi la dimensione e l’ordine delle caselle. Può anche stampare la Sua tavola di comunicazione.'],
        ['Mostrare la scheda afasia', 'La scheda spiega agli altri che cosa La aiuta nella conversazione.'],
        ['Trovare le parole che mancano', 'Descriva quello che intende. Si apre {anbieter}. Questa intelligenza artificiale (IA) propone delle parole.'],
      ],
      brauchen: ['Che cosa mi serve?', 'Può usare Tap for Words direttamente nel browser su un telefono, un tablet o un computer. Non serve registrarsi. Sul telefono può anche aggiungere l’app alla schermata Home.'],
      daten: ['Faccia regolarmente una copia dei Suoi dati, così potrà recuperare i contenuti personali se cambia dispositivo. I disegni non fanno parte della copia di sicurezza.', 'Il sito usa una statistica di utilizzo senza cookie di tracciamento. I Suoi testi, le foto e le registrazioni personali non vengono raccolti.'],
      dataWord: 'Non inserisca dati personali.',
      begleitung: ['Per familiari, professionisti e associazioni', 'Scopra a chi può essere adatta Tap for Words, come configurare l’app insieme e quali limiti considerare.', 'Indicazioni per i familiari'],
      gruppen: ['I familiari possono creare caselle insieme alla persona, con parole conosciute, foto personali e frasi importanti di ogni giorno.', 'Associazioni e gruppi di auto-aiuto possono condividere liberamente il link e le tavole da stampare.'],
      therapie: ['Tap for Words è una terapia?', 'No. Tap for Words aiuta a conversare. Non sostituisce una terapia e non fa diagnosi.'],
      tryOut: 'Prova Tap for Words',
      sourceCode: 'Vedi il codice sorgente',
    },
    forschung: {
      sources: 'Fonti',
    },
  },
  sv: {
    ueber: {
      makeTitle: 'Vad kan jag göra med appen?',
      eintraege: [
        ['Få meningar upplästa', 'Tryck på en bild. Appen visar meningen och läser upp den.'],
        ['Skriva en egen text', 'Skriv det du vill säga. Visa texten stort eller få den uppläst.'],
        ['Rita och skriva för hand', 'Rita bilder, siffror eller ord med fingret. Du kan visa teckningen direkt för någon.'],
        ['Gör appen personlig', 'Skapa rutor med egna ord, meningar och foton. Du eller någon som står dig nära kan också lägga till en egen röstinspelning. Ändra rutornas storlek och ordning. Du kan också skriva ut din kommunikationstavla.'],
        ['Visa ditt afasikort', 'Kortet förklarar för andra vad som hjälper dig i ett samtal.'],
        ['Hitta ord som saknas', 'Beskriv vad du menar. Då öppnas {anbieter}. Det är en artificiell intelligens (AI) som föreslår ord.'],
      ],
      brauchen: ['Vad behöver jag?', 'Du kan använda Tap for Words direkt i webbläsaren på en mobil, surfplatta eller dator. Du behöver inget konto. På mobilen kan du också lägga till appen på hemskärmen.'],
      daten: ['Säkerhetskopiera dina data regelbundet, så att du kan återskapa ditt personliga innehåll när du byter enhet. Teckningar ingår inte i säkerhetskopian.', 'Webbplatsen använder användningsstatistik utan spårningskakor. Dina personliga texter, foton och röstinspelningar samlas inte in.'],
      dataWord: 'Skriv inga personuppgifter där.',
      begleitung: ['För närstående, yrkesverksamma och föreningar', 'Läs om vem Tap for Words kan passa för, hur ni ställer in appen tillsammans och vilka gränser som finns.', 'Information för närstående'],
      gruppen: ['Närstående kan skapa rutor tillsammans med personen, med välkända ord, egna foton och viktiga fraser från vardagen.', 'Föreningar och självhjälpsgrupper får gärna dela länken och tavlorna för utskrift.'],
      therapie: ['Är Tap for Words en behandling?', 'Nej. Tap for Words är ett stöd i samtal. Appen ersätter inte behandling och ställer ingen diagnos.'],
      tryOut: 'Prova Tap for Words',
      sourceCode: 'Visa källkoden',
    },
    forschung: {
      sources: 'Källor',
    },
  },
  es: {
    ueber: {
      makeTitle: '¿Qué puedo hacer con ella?',
      eintraege: [
        ['Escuchar frases', 'Toque una imagen. La aplicación muestra la frase y la lee en voz alta.'],
        ['Escribir su propio texto', 'Escriba lo que quiere decir. Muestre el texto en grande o haga que se lea en voz alta.'],
        ['Dibujar y escribir a mano', 'Dibuje con el dedo imágenes, números o palabras. Puede enseñar el dibujo directamente a alguien.'],
        ['Hacer suya la aplicación', 'Cree casillas con sus propias palabras, frases y fotos. Usted o una persona cercana también puede añadir una grabación de voz. Cambie el tamaño y el orden de las casillas. También puede imprimir su tablero de comunicación.'],
        ['Mostrar su tarjeta de afasia', 'La tarjeta explica a los demás qué le ayuda al conversar.'],
        ['Encontrar palabras que faltan', 'Describa lo que quiere decir. Entonces se abre {anbieter}. Esta inteligencia artificial (IA) propone palabras.'],
      ],
      brauchen: ['¿Qué necesito?', 'Puede usar Tap for Words directamente en el navegador, en un móvil, una tableta o un ordenador. No hace falta registrarse. En el móvil también puede añadir la aplicación a la pantalla de inicio.'],
      daten: ['Haga una copia de sus datos con regularidad para poder restaurar sus contenidos personales si cambia de dispositivo. Los dibujos no forman parte de la copia de seguridad.', 'El sitio web utiliza una estadística de uso sin cookies de seguimiento. No se recogen sus textos, fotos ni grabaciones de voz personales.'],
      dataWord: 'No escriba allí datos personales.',
      begleitung: ['Para familiares, profesionales y asociaciones', 'Descubra para quién puede ser adecuada Tap for Words, cómo configurarla en compañía y qué límites hay que tener en cuenta.', 'Información para familiares'],
      gruppen: ['La familia puede crear casillas junto con la persona, con palabras conocidas, fotos propias y frases importantes del día a día.', 'Las asociaciones y los grupos de ayuda mutua pueden compartir libremente el enlace y los tableros para imprimir.'],
      therapie: ['¿Es Tap for Words una terapia?', 'No. Tap for Words ayuda a conversar. No sustituye una terapia ni hace diagnósticos.'],
      tryOut: 'Probar Tap for Words',
      sourceCode: 'Ver el código fuente',
    },
    forschung: {
      sources: 'Fuentes',
    },
  },
  pt: {
    ueber: {
      makeTitle: 'O que posso fazer com ele?',
      eintraege: [
        ['Ouvir frases', 'Toque em uma imagem. O aplicativo mostra a frase e a lê em voz alta.'],
        ['Escrever seu próprio texto', 'Escreva o que você quer dizer. Mostre o texto em letras grandes ou ouça a leitura em voz alta.'],
        ['Desenhar e escrever à mão', 'Desenhe com o dedo figuras, números ou palavras. Você pode mostrar o desenho direto a alguém.'],
        ['Personalizar o aplicativo', 'Crie blocos com suas próprias palavras, frases e fotos. Você ou uma pessoa próxima também pode adicionar uma gravação de voz. Mude o tamanho e a ordem dos blocos. Você também pode imprimir sua prancha de comunicação.'],
        ['Mostrar seu cartão de afasia', 'O cartão explica aos outros o que ajuda você na conversa.'],
        ['Encontrar palavras que faltam', 'Descreva o que você quer dizer. O {anbieter} será aberto. Essa inteligência artificial (IA) sugere palavras.'],
      ],
      brauchen: ['Do que preciso?', 'Você pode usar o Tap for Words direto no navegador, em um celular, tablet ou computador. Não é preciso fazer cadastro. No celular, você também pode adicionar o aplicativo à tela inicial.'],
      daten: ['Faça backup dos seus dados regularmente para poder restaurar seus conteúdos pessoais se trocar de dispositivo. Os desenhos não fazem parte do backup.', 'O site usa uma estatística de uso sem cookies de rastreamento. Seus textos, fotos e gravações de voz pessoais não são coletados.'],
      dataWord: 'Não digite dados pessoais lá.',
      begleitung: ['Para familiares, profissionais e associações', 'Saiba para quem o Tap for Words pode ser adequado, como configurar o aplicativo em conjunto e quais limites considerar.', 'Informações para familiares'],
      gruppen: ['A família pode criar blocos junto com a pessoa, com palavras conhecidas, fotos próprias e frases importantes do dia a dia.', 'Associações e grupos de apoio podem compartilhar livremente o link e as pranchas para imprimir.'],
      therapie: ['O Tap for Words é uma terapia?', 'Não. O Tap for Words ajuda a conversar. Ele não substitui uma terapia nem faz diagnóstico.'],
      tryOut: 'Experimentar o Tap for Words',
      sourceCode: 'Ver o código-fonte',
    },
    forschung: {
      sources: 'Fontes',
    },
  },
  nl: {
    ueber: {
      makeTitle: 'Wat kan ik ermee doen?',
      eintraege: [
        ['Zinnen laten voorlezen', 'Tik op een afbeelding. De app toont de zin en leest hem voor.'],
        ['Zelf een tekst schrijven', 'Schrijf wat u wilt zeggen. Toon de tekst groot of laat hem voorlezen.'],
        ['Tekenen en met de hand schrijven', 'Teken met uw vinger plaatjes, cijfers of woorden. U kunt de tekening meteen aan iemand laten zien.'],
        ['De app persoonlijk maken', 'Maak tegels met uw eigen woorden, zinnen en foto’s. U of iemand die u vertrouwt kan ook een eigen stemopname toevoegen. Verander de grootte en volgorde van de tegels. U kunt uw communicatiebord ook printen.'],
        ['Uw afasiekaart laten zien', 'De kaart legt anderen uit wat u helpt in een gesprek.'],
        ['Woorden vinden die u zoekt', 'Beschrijf wat u bedoelt. Dan gaat {anbieter} open. Deze kunstmatige intelligentie (AI) stelt woorden voor.'],
      ],
      brauchen: ['Wat heb ik nodig?', 'U kunt Tap for Words direct in de browser gebruiken op een telefoon, tablet of computer. U hoeft zich niet aan te melden. Op uw telefoon kunt u de app ook aan het beginscherm toevoegen.'],
      daten: ['Maak regelmatig een back-up van uw gegevens. Dan kunt u uw persoonlijke inhoud terugzetten als u een ander apparaat krijgt. Tekeningen zitten niet in de back-up.', 'De website gebruikt gebruiksstatistieken zonder trackingcookies. Uw persoonlijke teksten, foto’s en stemopnamen worden daarbij niet verzameld.'],
      dataWord: 'Vul daar geen persoonlijke gegevens in.',
      begleitung: ['Voor naasten, professionals en verenigingen', 'Lees voor wie Tap for Words geschikt kan zijn, hoe u de app samen instelt en met welke grenzen u rekening houdt.', 'Informatie voor naasten'],
      gruppen: ['Naasten kunnen samen met de persoon tegels maken, met vertrouwde woorden, eigen foto’s en belangrijke zinnen uit het dagelijks leven.', 'Verenigingen en zelfhulpgroepen mogen de link en de borden om te printen vrij doorgeven.'],
      therapie: ['Is Tap for Words een therapie?', 'Nee. Tap for Words helpt bij gesprekken. De app vervangt geen therapie en stelt geen diagnose.'],
      tryOut: 'Tap for Words uitproberen',
      sourceCode: 'Broncode bekijken',
    },
    forschung: {
      sources: 'Bronnen',
    },
  },
  pl: {
    ueber: {
      makeTitle: 'Co można robić w aplikacji?',
      eintraege: [
        ['Słuchać zdań', 'Dotknij obrazka. Aplikacja pokaże zdanie i je przeczyta.'],
        ['Pisać własny tekst', 'Napisz, co chcesz powiedzieć. Pokaż tekst dużymi literami lub odsłuchaj go.'],
        ['Rysować i pisać ręcznie', 'Rysuj palcem obrazki, liczby lub słowa. Rysunek możesz od razu komuś pokazać.'],
        ['Dopasować aplikację do siebie', 'Twórz kafelki z własnymi słowami, zdaniami i zdjęciami. Ty lub bliska osoba możecie też dodać własne nagranie głosu. Zmień wielkość i kolejność kafelków. Możesz też wydrukować swoją tablicę komunikacyjną.'],
        ['Pokazać kartę afazji', 'Karta wyjaśnia innym, co pomaga Ci w rozmowie.'],
        ['Znajdować brakujące słowa', 'Opisz, co masz na myśli. Otworzy się {anbieter}. To sztuczna inteligencja (AI), która proponuje słowa.'],
      ],
      brauchen: ['Czego potrzebuję?', 'Z Tap for Words możesz korzystać bezpośrednio w przeglądarce na telefonie, tablecie lub komputerze. Rejestracja nie jest potrzebna. Na telefonie możesz też dodać aplikację do ekranu początkowego.'],
      daten: ['Regularnie twórz kopię danych, aby po zmianie urządzenia móc przywrócić swoje treści. Rysunki nie są częścią kopii zapasowej.', 'Strona korzysta ze statystyk użycia bez śledzących plików cookie. Twoje osobiste teksty, zdjęcia i nagrania głosu nie są przy tym zbierane.'],
      dataWord: 'Nie wpisuj tam danych osobowych.',
      begleitung: ['Dla bliskich, specjalistów i stowarzyszeń', 'Dowiedz się, dla kogo Tap for Words może być odpowiednie, jak wspólnie przygotować aplikację i jakie ma ograniczenia.', 'Informacje dla bliskich'],
      gruppen: ['Bliscy mogą tworzyć kafelki razem z osobą z afazją: ze znanymi słowami, własnymi zdjęciami i ważnymi zdaniami z życia codziennego.', 'Stowarzyszenia i grupy samopomocy mogą swobodnie przekazywać link i tablice do druku.'],
      therapie: ['Czy Tap for Words to terapia?', 'Nie. Tap for Words pomaga w rozmowie. Nie zastępuje terapii i nie stawia diagnozy.'],
      tryOut: 'Wypróbuj Tap for Words',
      sourceCode: 'Zobacz kod źródłowy',
    },
    forschung: {
      sources: 'Źródła',
    },
  },
  tr: {
    ueber: {
      makeTitle: 'Bununla ne yapabilirim?',
      eintraege: [
        ['Cümleleri sesli dinlemek', 'Bir resme dokunun. Uygulama cümleyi gösterir ve sesli okur.'],
        ['Kendi yazınızı yazmak', 'Söylemek istediğinizi yazın. Büyük harflerle gösterin ya da sesli okutun.'],
        ['Elle çizmek ya da yazmak', 'Parmağınızla resim, sayı ya da kelime çizin. Çiziminizi hemen birine gösterin.'],
        ['Uygulamayı kendinize göre düzenlemek', 'Kendi kelimeleriniz, cümleleriniz ve fotoğraflarınızla kutucuklar oluşturun. Siz ya da bir yakınınız ses kaydı da ekleyebilir. Kutucukların boyunu ve sırasını değiştirin. İletişim panonuzu yazdırabilirsiniz.'],
        ['Afazi kartınızı göstermek', 'Kart, konuşurken size neyin yardım ettiğini başkalarına anlatır.'],
        ['Eksik kelimeleri bulmak', 'Ne demek istediğinizi tarif edin. Sonra {anbieter} açılır. Bu yapay zekâ aracı kelimeler önerir.'],
      ],
      brauchen: ['Neye ihtiyacım var?', 'Tap for Words uygulamasını telefonda, tablette ya da bilgisayarda doğrudan tarayıcıda kullanabilirsiniz. Kayıt olmanız gerekmez. Telefonda uygulamayı ana ekrana da ekleyebilirsiniz.'],
      daten: ['Cihaz değiştirdiğinizde kişisel içeriklerinizi geri yükleyebilmek için verilerinizi düzenli olarak yedekleyin. Çizimler yedeğe girmez.', 'Web sitesi, izleme çerezleri olmadan kullanım istatistiği tutar. Kişisel yazılarınız, fotoğraflarınız ve ses kayıtlarınız toplanmaz.'],
      dataWord: 'Oraya kişisel bilgi yazmayın.',
      begleitung: ['Yakınlar, uzmanlar ve dernekler için', 'Tap for Words kimler için uygun olabilir, birlikte nasıl hazırlanır ve sınırları nelerdir, öğrenin.', 'Yakınlar için bilgi'],
      gruppen: ['Yakınlar, kişiyle birlikte tanıdık kelimeler, kendi fotoğrafları ve günlük hayattan önemli cümlelerle kutucuklar hazırlayabilir.', 'Dernekler ve öz yardım grupları bağlantıyı ve yazdırılabilir panoları serbestçe paylaşabilir.'],
      therapie: ['Tap for Words bir terapi mi?', 'Hayır. Tap for Words konuşmalarda size yardım eder. Terapinin yerini tutmaz ve tanı koymaz.'],
      tryOut: 'Tap for Words uygulamasını dene',
      sourceCode: 'Kaynak kodunu gör',
    },
    forschung: {
      sources: 'Kaynaklar',
    },
  },
  uk: {
    ueber: {
      makeTitle: 'Що можна з ним робити?',
      eintraege: [
        ['Слухати фрази', 'Торкніться малюнка. Застосунок покаже фразу й озвучить її.'],
        ['Писати власний текст', 'Напишіть, що хочете сказати. Покажіть це великими літерами або озвучте.'],
        ['Малювати або писати рукою', 'Малюйте пальцем малюнки, числа або слова. Одразу покажіть це комусь.'],
        ['Пристосувати застосунок до себе', 'Створюйте плитки з власними словами, реченнями й фото. Ви або хтось із близьких можете додати запис голосу. Змінюйте розмір і порядок плиток. Дошку для спілкування можна надрукувати.'],
        ['Показати картку афазії', 'Картка пояснює іншим, що допомагає Вам у розмові.'],
        ['Знаходити слова, яких бракує', 'Опишіть, що Ви маєте на увазі. Тоді відкриється {anbieter}. Цей інструмент штучного інтелекту пропонує слова.'],
      ],
      brauchen: ['Що мені потрібно?', 'Tap for Words працює просто у браузері на телефоні, планшеті чи комп’ютері. Реєструватися не потрібно. На телефоні застосунок можна додати на початковий екран.'],
      daten: ['Регулярно зберігайте копію даних, щоб відновити їх на іншому пристрої. Малюнки до копії не входять.', 'Сайт веде статистику використання без відстежувальних файлів cookie. Ваші тексти, фото й записи голосу не збираються.'],
      dataWord: 'Не вводьте там особистих даних.',
      begleitung: ['Для близьких, фахівців і спільнот', 'Дізнайтеся, кому може підійти Tap for Words, як налаштувати його разом і які є обмеження.', 'Інформація для близьких'],
      gruppen: ['Близькі можуть створювати плитки разом із людиною: зі знайомими словами, власними фото й важливими щоденними фразами.', 'Об’єднання та групи взаємодопомоги можуть вільно поширювати посилання й дошки для друку.'],
      therapie: ['Чи Tap for Words є терапією?', 'Ні. Tap for Words допомагає у розмовах. Він не замінює терапії та не ставить діагнозів.'],
      tryOut: 'Спробувати Tap for Words',
      sourceCode: 'Переглянути вихідний код',
    },
    forschung: {
      sources: 'Джерела',
    },
  },
  ru: {
    ueber: {
      makeTitle: 'Что можно с ним делать?',
      eintraege: [
        ['Слушать фразы', 'Коснитесь картинки. Приложение покажет фразу и озвучит её.'],
        ['Писать свой текст', 'Напишите, что хотите сказать. Покажите это крупными буквами или озвучьте.'],
        ['Рисовать или писать рукой', 'Рисуйте пальцем картинки, числа или слова. Сразу покажите это кому-нибудь.'],
        ['Настроить приложение под себя', 'Создавайте плитки со своими словами, предложениями и фото. Вы или кто-то из близких можете добавить запись голоса. Меняйте размер и порядок плиток. Доску для общения можно распечатать.'],
        ['Показать карточку афазии', 'Карточка объясняет другим, что помогает вам в разговоре.'],
        ['Находить слова, которых не хватает', 'Опишите, что вы имеете в виду. Тогда откроется {anbieter}. Этот инструмент искусственного интеллекта предлагает слова.'],
      ],
      brauchen: ['Что мне нужно?', 'Tap for Words работает прямо в браузере на телефоне, планшете или компьютере. Регистрация не нужна. На телефоне приложение можно добавить на главный экран.'],
      daten: ['Регулярно сохраняйте копию данных, чтобы восстановить их на другом устройстве. Рисунки в копию не входят.', 'Сайт ведёт статистику использования без отслеживающих файлов cookie. Ваши тексты, фото и записи голоса не собираются.'],
      dataWord: 'Не вводите там личных данных.',
      begleitung: ['Для близких, специалистов и объединений', 'Узнайте, кому может подойти Tap for Words, как настроить его вместе и какие есть ограничения.', 'Информация для близких'],
      gruppen: ['Близкие могут создавать плитки вместе с человеком: со знакомыми словами, своими фото и важными повседневными фразами.', 'Объединения и группы взаимопомощи могут свободно делиться ссылкой и досками для печати.'],
      therapie: ['Является ли Tap for Words терапией?', 'Нет. Tap for Words помогает в разговорах. Приложение не заменяет терапию и не ставит диагнозов.'],
      tryOut: 'Попробовать Tap for Words',
      sourceCode: 'Посмотреть исходный код',
    },
    forschung: {
      sources: 'Источники',
    },
  },
  zh: {
    ueber: {
      makeTitle: '可以用它做什么？',
      eintraege: [
        ['听句子', '点一张图。应用会显示句子并读出来。'],
        ['写自己的话', '写下您想说的话。用大字显示，或读出来。'],
        ['画画或手写', '用手指画图、写数字或写字，马上就能给别人看。'],
        ['按自己的需要调整', '用自己的词、句子和照片制作图卡。您或家人可以录音。可以改变图卡的大小和顺序。沟通板可以打印。'],
        ['出示失语症卡片', '卡片告诉别人，谈话时什么对您有帮助。'],
        ['找想不起来的词', '描述您的意思，然后会打开 {anbieter}。这个人工智能工具会给出一些词。'],
      ],
      brauchen: ['我需要什么？', 'Tap for Words 直接在手机、平板或电脑的浏览器里使用。不用注册。在手机上可以添加到主屏幕。'],
      daten: ['请经常备份数据，这样换设备时可以恢复。备份不包括画。', '网站使用统计功能，不使用跟踪 Cookie。我们不收集您的文字、照片和录音。'],
      dataWord: '请不要在那里写个人信息。',
      begleitung: ['给家人、专业人员和协会', '了解 Tap for Words 适合谁，怎样一起设置，有哪些限制。', '给家人的信息'],
      gruppen: ['家人可以和本人一起制作图卡，用熟悉的词、自己的照片和日常生活中重要的句子。', '协会和互助小组可以自由分享链接和可打印的沟通板。'],
      therapie: ['Tap for Words 是治疗吗？', '不是。Tap for Words 帮助谈话，不能代替治疗，也不做诊断。'],
      tryOut: '试用 Tap for Words',
      sourceCode: '查看源代码',
    },
    forschung: {
      sources: '来源',
    },
  },
};
