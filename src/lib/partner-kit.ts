import type { Language } from './bases';

/** Words of the material a partner passes on, next to those of the app itself: `text` for a website, `newsletter` for an email. Short posts are made from the texts of the app (admin/data.ts). */
export const KIT_TEXTS: Record<Language, { scan: string; free: string; text: string; newsletter: string }> = {
  de: {
    scan: 'Code mit der Kamera scannen',
    free: 'Ohne Werbung. Ohne Anmeldung.',
    text: 'Tap for Words ist eine kostenlose Kommunikationshilfe für Erwachsene mit Aphasie. Bebilderte Sätze lassen sich anzeigen und vorlesen. Eigene Kacheln, Schreiben, Zeichnen und ein persönlicher Aphasie-Ausweis unterstützen die Verständigung im Alltag. Ohne Werbung und Anmeldung. Die App ersetzt keine individuell angepasste Therapie.',
    newsletter: 'Tap for Words hilft Erwachsenen mit Aphasie, sich mitzuteilen. Ein Tipp auf ein Bild zeigt einen Satz in großer Schrift und liest ihn vor. Die App ist kostenlos, ohne Werbung und Anmeldung, in 13 Sprachen verfügbar und läuft im Browser. Sie ersetzt keine individuell angepasste Therapie.',
  },
  fr: {
    scan: 'Scannez le code avec l’appareil photo',
    free: 'Sans publicité. Sans inscription.',
    text: 'Tap for Words est une aide à la communication gratuite pour les adultes aphasiques. Les phrases illustrées peuvent être affichées en grand et lues à voix haute. On peut aussi personnaliser les cases, écrire, dessiner et créer une carte d’aphasie. Sans publicité ni inscription. L’application ne remplace pas un accompagnement thérapeutique individualisé.',
    newsletter: 'Tap for Words aide les adultes aphasiques à communiquer. Il suffit de toucher une image pour afficher une phrase en grand et l’entendre. L’application est gratuite, sans publicité ni inscription, disponible en 13 langues et s’utilise dans le navigateur. Elle ne remplace pas un accompagnement thérapeutique individualisé.',
  },
  en: {
    scan: 'Scan the code with the camera',
    free: 'No advertising. No sign-up.',
    text: 'Tap for Words is a free communication aid for adults with aphasia. Illustrated phrases can be shown in large type and read aloud. People can also personalise tiles, write, draw and create an aphasia card. No advertising or sign-up. It does not replace individualised therapy.',
    newsletter: 'Tap for Words helps adults with aphasia to communicate. One tap on a picture shows a phrase in large type and reads it aloud. The app is free, without advertising or sign-up, available in 13 languages and runs in the browser. It does not replace individualised therapy.',
  },
  es: {
    scan: 'Escanee el código con la cámara',
    free: 'Sin anuncios. Sin registro.',
    text: 'Tap for Words es una ayuda gratuita para comunicarse, pensada para adultos con afasia. Las frases con imágenes se pueden mostrar en grande y escuchar en voz alta. También se pueden adaptar las casillas, escribir, dibujar y crear una tarjeta de afasia. Sin anuncios ni registro. No sustituye una terapia individualizada.',
    newsletter: 'Tap for Words ayuda a comunicarse a los adultos con afasia. Al tocar una imagen, la frase aparece en grande y se lee en voz alta. La aplicación es gratuita, sin anuncios ni registro, está disponible en 13 idiomas y funciona en el navegador. No sustituye una terapia individualizada.',
  },
  pt: {
    scan: 'Escaneie o código com a câmera',
    free: 'Sem anúncios. Sem cadastro.',
    text: 'O Tap for Words é um recurso de comunicação gratuito para adultos com afasia. As frases com imagens podem ser mostradas em tamanho grande e lidas em voz alta. Também é possível adaptar os blocos, escrever, desenhar e criar um cartão de afasia. Sem anúncios e sem cadastro. Não substitui uma terapia individualizada.',
    newsletter: 'O Tap for Words ajuda adultos com afasia a se comunicar. Ao tocar em uma imagem, a frase aparece em tamanho grande e é lida em voz alta. O aplicativo é gratuito, sem anúncios e sem cadastro, está disponível em 13 idiomas e funciona no navegador. Não substitui uma terapia individualizada.',
  },
  it: {
    scan: 'Inquadri il codice con la fotocamera',
    free: 'Senza pubblicità. Senza registrazione.',
    text: 'Tap for Words è un aiuto gratuito per comunicare, pensato per adulti con afasia. Le frasi illustrate si possono mostrare in grande e far leggere ad alta voce. Si possono anche personalizzare le caselle, scrivere, disegnare e creare una scheda afasia. Senza pubblicità e senza registrazione. Non sostituisce una terapia individualizzata.',
    newsletter: 'Tap for Words aiuta gli adulti con afasia a comunicare. Basta toccare un’immagine per vedere la frase in grande e ascoltarla ad alta voce. L’app è gratuita, senza pubblicità e senza registrazione, disponibile in 13 lingue e funziona nel browser. Non sostituisce una terapia individualizzata.',
  },
  sv: {
    scan: 'Skanna koden med kameran',
    free: 'Utan reklam. Utan konto.',
    text: 'Tap for Words är ett gratis kommunikationsstöd för vuxna med afasi. Illustrerade fraser kan visas i stor text och läsas upp. Det går också att anpassa rutor, skriva, rita och skapa ett afasikort. Utan reklam och utan konto. Appen ersätter inte individuellt anpassad behandling.',
    newsletter: 'Tap for Words hjälper vuxna med afasi att kommunicera. Ett tryck på en bild visar en fras i stor text och läser upp den. Appen är gratis, utan reklam och utan konto, finns på 13 språk och fungerar i webbläsaren. Den ersätter inte individuellt anpassad behandling.',
  },
  nl: {
    scan: 'Scan de code met de camera',
    free: 'Zonder reclame. Zonder account.',
    text: 'Tap for Words is een gratis communicatiehulp voor volwassenen met afasie. Zinnen met een afbeelding kunnen groot worden getoond en voorgelezen. Het is ook mogelijk om tegels aan te passen, te schrijven, te tekenen en een afasiekaart te maken. Zonder reclame en zonder account. De app vervangt geen persoonlijk afgestemde therapie.',
    newsletter: 'Tap for Words helpt volwassenen met afasie om te communiceren. Eén tik op een afbeelding toont een zin in grote letters en leest die voor. De app is gratis, zonder reclame en zonder account, beschikbaar in 13 talen en werkt in de browser. De app vervangt geen persoonlijk afgestemde therapie.',
  },
  pl: {
    scan: 'Zeskanuj kod aparatem',
    free: 'Bez reklam. Bez rejestracji.',
    text: 'Tap for Words to bezpłatna pomoc w komunikacji dla dorosłych z afazją. Zdania z obrazkami można wyświetlić dużą czcionką i odczytać na głos. Można też dostosować kafelki, pisać, rysować i utworzyć kartę afazji. Bez reklam i bez rejestracji. Aplikacja nie zastępuje indywidualnie dobranej terapii.',
    newsletter: 'Tap for Words pomaga dorosłym z afazją porozumiewać się. Wystarczy dotknąć obrazka, aby wyświetlić zdanie dużą czcionką i odczytać je na głos. Aplikacja jest bezpłatna, bez reklam i rejestracji, dostępna w 13 językach i działa w przeglądarce. Nie zastępuje indywidualnie dobranej terapii.',
  },
  tr: {
    scan: 'Kodu kamerayla tarayın',
    free: 'Reklamsız. Kayıt yok.',
    text: 'Tap for Words, afazili yetişkinler için ücretsiz bir iletişim yardımcısıdır. Resimli cümleler büyük yazıyla gösterilebilir ve sesli okunabilir. Ayrıca kutucuklar kişiselleştirilebilir, yazı yazılabilir, çizim yapılabilir ve bir afazi kartı oluşturulabilir. Reklamsızdır, kayıt gerektirmez. Kişiye özel terapinin yerini tutmaz.',
    newsletter: 'Tap for Words, afazili yetişkinlerin iletişim kurmasına yardım eder. Bir resme dokununca cümle büyük yazıyla görünür ve sesli okunur. Uygulama ücretsiz ve reklamsızdır, kayıt gerektirmez, 13 dilde sunulur ve tarayıcıda çalışır. Kişiye özel terapinin yerini tutmaz.',
  },
  uk: {
    scan: 'Відскануйте код камерою',
    free: 'Без реклами. Без реєстрації.',
    text: 'Tap for Words — безкоштовна допомога у спілкуванні для дорослих з афазією. Фрази з малюнками можна показати великим шрифтом і озвучити. Також можна налаштувати плитки, писати, малювати та створити картку афазії. Без реклами й реєстрації. Застосунок не замінює індивідуально підібраної терапії.',
    newsletter: 'Tap for Words допомагає дорослим з афазією спілкуватися. Досить торкнутися малюнка: фраза з’явиться великим шрифтом і прозвучить уголос. Застосунок безкоштовний, без реклами й реєстрації, доступний 13 мовами та працює у браузері. Він не замінює індивідуально підібраної терапії.',
  },
  ru: {
    scan: 'Отсканируйте код камерой',
    free: 'Без рекламы. Без регистрации.',
    text: 'Tap for Words — бесплатная помощь в общении для взрослых с афазией. Фразы с картинками можно показать крупным шрифтом и озвучить. Также можно настроить плитки, писать, рисовать и создать карточку афазии. Без рекламы и регистрации. Приложение не заменяет индивидуально подобранную терапию.',
    newsletter: 'Tap for Words помогает взрослым с афазией общаться. Достаточно коснуться картинки: фраза появится крупным шрифтом и прозвучит вслух. Приложение бесплатное, без рекламы и регистрации, доступно на 13 языках и работает в браузере. Оно не заменяет индивидуально подобранную терапию.',
  },
  zh: {
    scan: '用相机扫描二维码',
    free: '没有广告。无需注册。',
    text: 'Tap for Words 是为成年失语症人士提供的免费沟通工具。带图片的语句可以用大字显示并朗读出来。还可以调整图卡、写字、画画，并制作失语症卡片。没有广告，无需注册。本应用不能代替个性化治疗。',
    newsletter: 'Tap for Words 帮助成年失语症人士沟通。点一张图片，语句就会用大字显示并朗读出来。应用免费，没有广告，无需注册，提供 13 种语言，在浏览器中即可使用。它不能代替个性化治疗。',
  },
};
