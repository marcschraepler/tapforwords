/** “Einsatz und Grenzen” for professionals: what the app may suit, what it does not, and what nobody has examined yet. */
import type { Language } from './app';

export interface ScopeTexts {
  fits: string;
  fitsList: string[];
  notFor: string;
  notForList: string[];
  unknown: string;
  unknownText: string;
  setUp: string;
  setUpText: string;
  costs: string;
}

export const SCOPE_TEXTS: Record<Language, ScopeTexts> = {
  de: {
    fits: 'Könnte passen',
    fitsList: ['Für Erwachsene mit Aphasie, die Bilder oder kurze Wörter erkennen und darauf tippen können.', 'Für Gespräche im Alltag, bei denen das Gegenüber sich Zeit nimmt.', 'Als Ergänzung zu Sprechen, Gesten, Schreiben und Zeichnen.'],
    notFor: 'Passt nicht',
    notForList: ['Wenn Bilder und Wörter auch mit Hilfe nicht verstanden werden.', 'Für Notrufe, medizinische Entscheidungen oder Einwilligungen.', 'Als Ersatz für Sprachtherapie oder eine individuell angepasste Kommunikationshilfe.'],
    unknown: 'Noch nicht untersucht',
    unknownText: 'Offen ist auch, wie gut die einzelnen Bilder verstanden werden. Bisher prüfen automatische Tests Funktionen, Darstellung und Nutzung ohne Internet. Sie ersetzen keine Erprobung mit Menschen.',
    setUp: 'Gemeinsam einrichten',
    setUpText: 'Probieren Sie die App zuerst gemeinsam aus. Angehörige können beim Anlegen von Kacheln, Fotos und Sprachaufnahmen helfen. Die Person entscheidet selbst, was auf ihre Tafel kommt.',
    costs: 'Kosten und Daten',
  },
  en: {
    fits: 'May suit',
    fitsList: ['Adults with aphasia who can recognise pictures or short words and tap them.', 'Everyday conversations in which the other person takes their time.', 'Use alongside speech, gestures, writing and drawing.'],
    notFor: 'Not suitable',
    notForList: ['If pictures and words are not understood, even with help.', 'For emergency calls, medical decisions or consent.', 'As a replacement for speech and language therapy or an individually adapted communication aid.'],
    unknown: 'Not yet studied',
    unknownText: 'It is also not known how well each picture is understood. So far, automated tests check the functions, the display and offline use. They do not replace trials with people.',
    setUp: 'Setting up together',
    setUpText: 'Try the app together first. Family and friends can help create tiles and add photos and voice recordings. The person decides what goes on their board.',
    costs: 'Costs and data',
  },
  fr: {
    fits: 'Peut convenir',
    fitsList: ['Aux adultes avec aphasie qui reconnaissent des images ou des mots courts et peuvent les toucher.', 'Aux conversations du quotidien où l’autre personne prend son temps.', 'En complément de la parole, des gestes, de l’écriture et du dessin.'],
    notFor: 'Ne convient pas',
    notForList: ['Si les images et les mots ne sont pas compris, même avec de l’aide.', 'Pour les appels d’urgence, les décisions médicales ou les consentements.', 'Pour remplacer l’orthophonie ou une aide à la communication adaptée individuellement.'],
    unknown: 'Pas encore étudié',
    unknownText: 'On ne sait pas non plus si chaque image est bien comprise. Pour l’instant, des tests automatiques vérifient les fonctions, l’affichage et l’usage hors ligne. Ils ne remplacent pas des essais avec des personnes.',
    setUp: 'Configurer ensemble',
    setUpText: 'Essayez d’abord l’application ensemble. Les proches peuvent aider à créer des cases et à ajouter des photos et des enregistrements de voix. La personne décide elle-même de ce qui figure sur son tableau.',
    costs: 'Coûts et données',
  },
  it: {
    fits: 'Può essere adatta',
    fitsList: ['Ad adulti con afasia che riconoscono immagini o parole brevi e riescono a toccarle.', 'A conversazioni quotidiane in cui l’altra persona si prende il tempo necessario.', 'Come complemento a parola, gesti, scrittura e disegno.'],
    notFor: 'Non è adatta',
    notForList: ['Se immagini e parole non vengono comprese nemmeno con un aiuto.', 'Per chiamate di emergenza, decisioni mediche o consensi.', 'Per sostituire la logopedia o un ausilio di comunicazione adattato alla persona.'],
    unknown: 'Non ancora studiato',
    unknownText: 'Non si sa nemmeno quanto siano comprese le singole immagini. Finora test automatici verificano funzioni, visualizzazione e uso offline. Non sostituiscono le prove con le persone.',
    setUp: 'Configurare insieme',
    setUpText: 'Provate prima l’app insieme. I familiari possono aiutare a creare caselle e ad aggiungere foto e registrazioni della voce. È la persona a decidere che cosa mettere sulla propria tavola.',
    costs: 'Costi e dati',
  },
  sv: {
    fits: 'Kan passa',
    fitsList: ['Vuxna med afasi som känner igen bilder eller korta ord och kan trycka på dem.', 'Vardagliga samtal där den andra personen tar sig tid.', 'Som komplement till tal, gester, skrift och teckningar.'],
    notFor: 'Passar inte',
    notForList: ['Om bilder och ord inte förstås ens med hjälp.', 'För nödsamtal, medicinska beslut eller samtycke.', 'Som ersättning för logopedi eller ett individuellt anpassat kommunikationshjälpmedel.'],
    unknown: 'Ännu inte undersökt',
    unknownText: 'Det är inte heller känt hur väl varje bild förstås. Hittills kontrollerar automatiska tester funktioner, visning och användning offline. De ersätter inte tester med människor.',
    setUp: 'Ställa in tillsammans',
    setUpText: 'Prova appen tillsammans först. Närstående kan hjälpa till att skapa rutor och lägga till foton och röstinspelningar. Personen bestämmer själv vad som ska finnas på tavlan.',
    costs: 'Kostnader och data',
  },
  es: {
    fits: 'Puede ser adecuada',
    fitsList: ['Para personas adultas con afasia que reconocen imágenes o palabras cortas y pueden tocarlas.', 'Para conversaciones cotidianas en las que la otra persona se toma su tiempo.', 'Como complemento del habla, los gestos, la escritura y el dibujo.'],
    notFor: 'No es adecuada',
    notForList: ['Si las imágenes y las palabras no se comprenden ni con ayuda.', 'Para llamadas de emergencia, decisiones médicas o consentimientos.', 'Para sustituir la logopedia o una ayuda de comunicación adaptada a la persona.'],
    unknown: 'Aún sin estudiar',
    unknownText: 'Tampoco se sabe en qué medida se comprende cada imagen. Hasta ahora, pruebas automáticas revisan las funciones, la presentación y el uso sin conexión. No sustituyen las pruebas con personas.',
    setUp: 'Configurar en compañía',
    setUpText: 'Prueben primero la aplicación en compañía. La familia puede ayudar a crear casillas y añadir fotos y grabaciones de voz. La persona decide qué aparece en su tablero.',
    costs: 'Costes y datos',
  },
  pt: {
    fits: 'Pode ser adequado',
    fitsList: ['Para adultos com afasia que reconhecem imagens ou palavras curtas e conseguem tocar nelas.', 'Para conversas do dia a dia em que a outra pessoa tem paciência e tempo.', 'Como complemento da fala, dos gestos, da escrita e do desenho.'],
    notFor: 'Não é adequado',
    notForList: ['Se as imagens e as palavras não são compreendidas nem com ajuda.', 'Para chamadas de emergência, decisões médicas ou consentimentos.', 'Para substituir a fonoaudiologia ou um recurso de comunicação adaptado à pessoa.'],
    unknown: 'Ainda não estudado',
    unknownText: 'Também não se sabe o quanto cada imagem é compreendida. Até agora, testes automáticos verificam as funções, a exibição e o uso sem internet. Eles não substituem testes com pessoas.',
    setUp: 'Configurar em conjunto',
    setUpText: 'Experimentem primeiro o aplicativo em conjunto. A família pode ajudar a criar blocos e adicionar fotos e gravações de voz. A pessoa decide o que entra na sua prancha.',
    costs: 'Custos e dados',
  },
  nl: {
    fits: 'Kan passen',
    fitsList: ['Bij volwassenen met afasie die plaatjes of korte woorden herkennen en erop kunnen tikken.', 'Bij dagelijkse gesprekken waarin de ander de tijd neemt.', 'Als aanvulling op spreken, gebaren, schrijven en tekenen.'],
    notFor: 'Past niet',
    notForList: ['Als plaatjes en woorden ook met hulp niet worden begrepen.', 'Voor noodoproepen, medische beslissingen of toestemming.', 'Als vervanging van logopedie of een persoonlijk aangepast communicatiehulpmiddel.'],
    unknown: 'Nog niet onderzocht',
    unknownText: 'Ook is niet bekend hoe goed elk plaatje wordt begrepen. Tot nu toe controleren automatische tests de functies, de weergave en het gebruik zonder internet. Ze vervangen geen test met mensen.',
    setUp: 'Samen instellen',
    setUpText: 'Probeer de app eerst samen uit. Naasten kunnen helpen bij het maken van tegels en het toevoegen van foto’s en stemopnamen. De persoon beslist zelf wat er op het bord komt.',
    costs: 'Kosten en gegevens',
  },
  pl: {
    fits: 'Może pasować',
    fitsList: ['Dorosłym osobom z afazją, które rozpoznają obrazki lub krótkie słowa i mogą ich dotknąć.', 'W codziennych rozmowach, w których druga osoba daje czas.', 'Jako uzupełnienie mowy, gestów, pisania i rysowania.'],
    notFor: 'Nie pasuje',
    notForList: ['Gdy obrazki i słowa są niezrozumiałe nawet z pomocą.', 'Do wzywania pomocy w nagłych wypadkach, decyzji medycznych i udzielania zgody.', 'Zamiast terapii logopedycznej lub indywidualnie dobranej pomocy komunikacyjnej.'],
    unknown: 'Jeszcze niezbadane',
    unknownText: 'Nie wiadomo też, jak dobrze rozumiane są poszczególne obrazki. Dotąd testy automatyczne sprawdzają funkcje, wygląd i działanie bez internetu. Nie zastępują prób z udziałem ludzi.',
    setUp: 'Wspólne przygotowanie',
    setUpText: 'Najpierw wypróbujcie aplikację razem. Bliscy mogą pomóc w tworzeniu kafelków oraz dodawaniu zdjęć i nagrań głosu. Osoba z afazją sama decyduje, co znajdzie się na jej tablicy.',
    costs: 'Koszty i dane',
  },
  tr: {
    fits: 'Uygun olabilir',
    fitsList: ['Resimleri ya da kısa kelimeleri tanıyıp dokunabilen afazili yetişkinler.', 'Karşıdaki kişinin zaman tanıdığı günlük konuşmalar.', 'Konuşma, el hareketleri, yazma ve çizmeyle birlikte kullanım.'],
    notFor: 'Uygun değil',
    notForList: ['Resimler ve kelimeler yardımla da anlaşılmıyorsa.', 'Acil çağrılar, tıbbi kararlar ya da onay vermek için.', 'Dil ve konuşma terapisinin ya da kişiye özel uyarlanmış bir iletişim yardımcısının yerine.'],
    unknown: 'Henüz araştırılmadı',
    unknownText: 'Her resmin ne kadar iyi anlaşıldığı da bilinmiyor. Şimdiye kadar otomatik testler işlevleri, görünümü ve internetsiz kullanımı denetledi. Bunlar insanlarla yapılan denemelerin yerini tutmaz.',
    setUp: 'Birlikte hazırlamak',
    setUpText: 'Uygulamayı önce birlikte deneyin. Yakınlar kutucuk oluşturmaya, fotoğraf ve ses kaydı eklemeye yardım edebilir. Panoda ne olacağına kişinin kendisi karar verir.',
    costs: 'Ücret ve veriler',
  },
  uk: {
    fits: 'Може підійти',
    fitsList: ['Дорослим з афазією, які впізнають малюнки або короткі слова й можуть їх торкнутися.', 'Для щоденних розмов, у яких співрозмовник не поспішає.', 'Разом із мовленням, жестами, письмом і малюванням.'],
    notFor: 'Не підходить',
    notForList: ['Якщо малюнки й слова незрозумілі навіть із допомогою.', 'Для екстрених викликів, медичних рішень чи згоди.', 'Як заміна логопедичної терапії або індивідуально підібраного засобу спілкування.'],
    unknown: 'Ще не досліджено',
    unknownText: 'Також невідомо, наскільки зрозумілий кожен малюнок. Досі автоматичні тести перевіряли функції, вигляд і роботу без інтернету. Вони не замінюють випробувань із людьми.',
    setUp: 'Налаштувати разом',
    setUpText: 'Спершу спробуйте застосунок разом. Близькі можуть допомогти створити плитки, додати фото й записи голосу. Що буде на дошці, вирішує сама людина.',
    costs: 'Вартість і дані',
  },
};
