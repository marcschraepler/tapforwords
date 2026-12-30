/**
 * Texts for passing on single own tiles. `{settings}` and `{myData}` are filled with the names of the pages, `{n}` with
 * a number that stands after a colon, so that no language needs plural forms.
 */
import type { Language } from './bases';

export interface TileShareTexts {
  give: string;
  add: string;
  giveHint: string;
  addHint: string;
  all: string;
  none: string;
  giveButton: string;
  addButton: string;
  present: string;
  full: string;
  photo: string;
  recording: string;
  listen: string;
  empty: string;
  allThere: string;
  /** After the share menu of the device. */
  ready: string;
  /** After a download or the save dialog: the file still has to be sent. */
  saved: string;
  /** Follows `ready` or `saved`: what to do on the other device. */
  created: string;
  added: string;
  wrong: string;
  isBackup: string;
  newer: string;
  tooLarge: string;
  damaged: string;
}

export const TILE_SHARE_TEXTS: Record<Language, TileShareTexts> = {
  de: {
    give: 'Kacheln weitergeben', add: 'Kacheln aus Datei hinzufügen',
    giveHint: 'Wählen Sie die Kacheln aus. Die Datei enthält auch ihre Fotos und Aufnahmen. Geben Sie sie nur Menschen, denen Sie vertrauen.',
    addHint: 'Wählen Sie, welche Kacheln Sie möchten. Sie kommen an das Ende Ihrer Startseite.',
    all: 'Alle auswählen', none: 'Auswahl aufheben', giveButton: 'Weitergeben', addButton: 'Hinzufügen',
    present: 'Schon vorhanden', full: 'Kein Platz mehr', photo: 'Foto', recording: 'Mit Aufnahme', listen: 'Aufnahme anhören',
    empty: 'Es gibt noch keine eigenen Kacheln. Erstellen Sie zuerst eine unter „Meine Startseite“.',
    allThere: 'Diese Kacheln sind schon auf Ihrer Startseite.',
    ready: 'Die Datei ist fertig.', saved: 'Die Datei ist auf diesem Gerät gespeichert. Schicken Sie sie an das andere Gerät, zum Beispiel per E-Mail.',
    created: 'Auf dem anderen Gerät: „{settings}“, dann „{myData}“, dann „Kacheln aus Datei hinzufügen“.',
    added: 'Hinzugefügt: {n}. Die neuen Kacheln sind am Ende Ihrer Startseite.',
    wrong: 'In dieser Datei sind keine Kacheln von Tap for Words.', isBackup: 'Das ist eine Sicherung mit allen Daten. Sie würde Ihren Aphasie-Ausweis und Ihre Reihenfolge ersetzen. Bitten Sie um eine Datei aus „Kacheln weitergeben“. Nur für Ihre eigene Sicherung: „{restore}“.',
    newer: 'Diese Datei kommt aus einer neueren Version. Bitte aktualisieren Sie Tap for Words.', tooLarge: 'Diese Datei ist zu groß.', damaged: 'Ein Teil der Datei ist beschädigt und fehlt.',
  },
  en: {
    give: 'Pass on tiles', add: 'Add tiles from a file',
    giveHint: 'Choose the tiles. The file also contains their photos and recordings. Only give it to people you trust.',
    addHint: 'Choose which tiles you want. They go to the end of Home.',
    all: 'Select all', none: 'Clear selection', giveButton: 'Pass on', addButton: 'Add',
    present: 'Already there', full: 'No more space', photo: 'Photo', recording: 'With recording', listen: 'Listen to the recording',
    empty: 'There are no tiles of your own yet. First create one under “My Home”.',
    allThere: 'These tiles are already on Home.',
    ready: 'The file is ready.', saved: 'The file is saved on this device. Send it to the other device, for example by email.',
    created: 'On the other device: “{settings}”, then “{myData}”, then “Add tiles from a file”.',
    added: 'Added: {n}. The new tiles are at the end of Home.',
    wrong: 'This file does not contain tiles from Tap for Words.', isBackup: 'This is a backup with all data. It would replace your aphasia card and your order. Ask for a file from “Pass on tiles”. Only for your own backup: “{restore}”.',
    newer: 'This file comes from a newer version. Please update Tap for Words.', tooLarge: 'This file is too large.', damaged: 'Part of the file is damaged and missing.',
  },
  fr: {
    give: 'Transmettre des cases', add: 'Ajouter des cases d’un fichier',
    giveHint: 'Choisissez les cases. Le fichier contient aussi leurs photos et enregistrements. Donnez-le seulement à des personnes de confiance.',
    addHint: 'Choisissez les cases que vous voulez. Elles vont à la fin de l’accueil.',
    all: 'Tout sélectionner', none: 'Annuler la sélection', giveButton: 'Transmettre', addButton: 'Ajouter',
    present: 'Déjà présente', full: 'Plus de place', photo: 'Photo', recording: 'Avec enregistrement', listen: 'Écouter l’enregistrement',
    empty: 'Il n’y a pas encore de cases personnelles. Créez-en d’abord une sous « Mon accueil ».',
    allThere: 'Ces cases sont déjà sur l’accueil.',
    ready: 'Le fichier est prêt.', saved: 'Le fichier est enregistré sur cet appareil. Envoyez-le à l’autre appareil, par exemple par e-mail.',
    created: 'Sur l’autre appareil : « {settings} », puis « {myData} », puis « Ajouter des cases d’un fichier ».',
    added: 'Cases ajoutées : {n}. Elles sont à la fin de l’accueil.',
    wrong: 'Ce fichier ne contient pas de cases de Tap for Words.', isBackup: 'C’est une sauvegarde avec toutes les données. Elle remplacerait votre carte d’aphasie et votre ordre. Demandez un fichier créé avec « Transmettre des cases ». Seulement pour votre propre sauvegarde : « {restore} ».',
    newer: 'Ce fichier vient d’une version plus récente. Mettez Tap for Words à jour.', tooLarge: 'Ce fichier est trop grand.', damaged: 'Une partie du fichier est endommagée et manque.',
  },
  it: {
    give: 'Passa le caselle', add: 'Aggiungi caselle da un file',
    giveHint: 'Scelga le caselle. Il file contiene anche le loro foto e registrazioni. Lo dia solo a persone di fiducia.',
    addHint: 'Scelga le caselle che desidera. Vanno alla fine della Sua pagina iniziale.',
    all: 'Seleziona tutto', none: 'Annulla la selezione', giveButton: 'Passa', addButton: 'Aggiungi',
    present: 'Già presente', full: 'Non c’è più posto', photo: 'Foto', recording: 'Con registrazione', listen: 'Ascolta la registrazione',
    empty: 'Non ci sono ancora caselle personali. Ne crei prima una in «La mia pagina iniziale».',
    allThere: 'Queste caselle sono già nella Sua pagina iniziale.',
    ready: 'Il file è pronto.', saved: 'Il file è salvato su questo dispositivo. Lo invii all’altro dispositivo, per esempio per e-mail.',
    created: 'Sull’altro dispositivo: «{settings}», poi «{myData}», poi «Aggiungi caselle da un file».',
    added: 'Caselle aggiunte: {n}. Sono alla fine della Sua pagina iniziale.',
    wrong: 'Questo file non contiene caselle di Tap for Words.', isBackup: 'Questa è una copia con tutti i dati. Sostituirebbe la Sua scheda afasia e il Suo ordine. Chieda un file creato con «Passa le caselle». Solo per la Sua copia: «{restore}».',
    newer: 'Questo file viene da una versione più recente. Aggiorni Tap for Words.', tooLarge: 'Questo file è troppo grande.', damaged: 'Una parte del file è danneggiata e manca.',
  },
  es: {
    give: 'Pasar casillas', add: 'Añadir casillas de un archivo',
    giveHint: 'Elija las casillas. El archivo también contiene sus fotos y grabaciones. Déselo solo a personas de confianza.',
    addHint: 'Elija las casillas que quiere. Van al final de su página de inicio.',
    all: 'Seleccionar todo', none: 'Quitar la selección', giveButton: 'Pasar', addButton: 'Añadir',
    present: 'Ya está', full: 'No hay más espacio', photo: 'Foto', recording: 'Con grabación', listen: 'Escuchar la grabación',
    empty: 'Todavía no hay casillas propias. Primero cree una en «Mi página de inicio».',
    allThere: 'Estas casillas ya están en su página de inicio.',
    ready: 'El archivo está listo.', saved: 'El archivo está guardado en este dispositivo. Envíelo al otro dispositivo, por ejemplo por correo electrónico.',
    created: 'En el otro dispositivo: «{settings}», luego «{myData}», luego «Añadir casillas de un archivo».',
    added: 'Casillas añadidas: {n}. Están al final de su página de inicio.',
    wrong: 'Este archivo no contiene casillas de Tap for Words.', isBackup: 'Es una copia con todos los datos. Reemplazaría su tarjeta de afasia y su orden. Pida un archivo creado con «Pasar casillas». Solo para su propia copia: «{restore}».',
    newer: 'Este archivo viene de una versión más nueva. Actualice Tap for Words.', tooLarge: 'Este archivo es demasiado grande.', damaged: 'Una parte del archivo está dañada y falta.',
  },
  pt: {
    give: 'Passar blocos', add: 'Adicionar blocos de um arquivo',
    giveHint: 'Escolha os blocos. O arquivo também contém as fotos e gravações deles. Entregue-o só a pessoas de confiança.',
    addHint: 'Escolha os blocos que você quer. Eles vão para o fim da sua página inicial.',
    all: 'Selecionar tudo', none: 'Limpar seleção', giveButton: 'Passar', addButton: 'Adicionar',
    present: 'Já existe', full: 'Não há mais espaço', photo: 'Foto', recording: 'Com gravação', listen: 'Ouvir a gravação',
    empty: 'Ainda não há blocos próprios. Primeiro crie um em «Minha página inicial».',
    allThere: 'Estes blocos já estão na sua página inicial.',
    ready: 'O arquivo está pronto.', saved: 'O arquivo está salvo neste dispositivo. Envie-o para o outro dispositivo, por exemplo por e-mail.',
    created: 'No outro dispositivo: «{settings}», depois «{myData}», depois «Adicionar blocos de um arquivo».',
    added: 'Blocos adicionados: {n}. Eles estão no fim da sua página inicial.',
    wrong: 'Este arquivo não contém blocos do Tap for Words.', isBackup: 'Este é um backup com todos os dados. Ele substituiria seu cartão de afasia e sua ordem. Peça um arquivo criado com «Passar blocos». Somente para o seu próprio backup: «{restore}».',
    newer: 'Este arquivo vem de uma versão mais nova. Atualize o Tap for Words.', tooLarge: 'Este arquivo é grande demais.', damaged: 'Uma parte do arquivo está danificada e falta.',
  },
  nl: {
    give: 'Tegels doorgeven', add: 'Tegels uit bestand toevoegen',
    giveHint: 'Kies de tegels. Het bestand bevat ook hun foto’s en opnamen. Geef het alleen aan mensen die u vertrouwt.',
    addHint: 'Kies welke tegels u wilt. Ze komen aan het einde van uw startpagina.',
    all: 'Alles selecteren', none: 'Selectie wissen', giveButton: 'Doorgeven', addButton: 'Toevoegen',
    present: 'Al aanwezig', full: 'Geen plaats meer', photo: 'Foto', recording: 'Met opname', listen: 'Opname beluisteren',
    empty: 'Er zijn nog geen eigen tegels. Maak er eerst een bij ‘Mijn startpagina’.',
    allThere: 'Deze tegels staan al op uw startpagina.',
    ready: 'Het bestand is klaar.', saved: 'Het bestand staat op dit apparaat. Stuur het naar het andere apparaat, bijvoorbeeld per e-mail.',
    created: 'Op het andere apparaat: ‘{settings}’, dan ‘{myData}’, dan ‘Tegels uit bestand toevoegen’.',
    added: 'Toegevoegd: {n}. De nieuwe tegels staan aan het einde van uw startpagina.',
    wrong: 'In dit bestand staan geen tegels van Tap for Words.', isBackup: 'Dit is een back-up met alle gegevens. Die zou uw afasiekaart en uw volgorde vervangen. Vraag om een bestand uit ‘Tegels doorgeven’. Alleen voor uw eigen back-up: ‘{restore}’.',
    newer: 'Dit bestand komt uit een nieuwere versie. Werk Tap for Words bij.', tooLarge: 'Dit bestand is te groot.', damaged: 'Een deel van het bestand is beschadigd en ontbreekt.',
  },
  pl: {
    give: 'Przekaż kafelki', add: 'Dodaj kafelki z pliku',
    giveHint: 'Wybierz kafelki. Plik zawiera też ich zdjęcia i nagrania. Daj go tylko zaufanym osobom.',
    addHint: 'Wybierz kafelki, które chcesz mieć. Trafią na koniec Twojej strony startowej.',
    all: 'Zaznacz wszystkie', none: 'Usuń zaznaczenie', giveButton: 'Przekaż', addButton: 'Dodaj',
    present: 'Już jest', full: 'Brak miejsca', photo: 'Zdjęcie', recording: 'Z nagraniem', listen: 'Posłuchaj nagrania',
    empty: 'Nie ma jeszcze własnych kafelków. Najpierw utwórz kafelek w „Moja strona startowa”.',
    allThere: 'Te kafelki są już na Twojej stronie startowej.',
    ready: 'Plik jest gotowy.', saved: 'Plik jest zapisany na tym urządzeniu. Wyślij go na drugie urządzenie, na przykład e-mailem.',
    created: 'Na drugim urządzeniu: „{settings}”, potem „{myData}”, potem „Dodaj kafelki z pliku”.',
    added: 'Dodane kafelki: {n}. Są na końcu Twojej strony startowej.',
    wrong: 'W tym pliku nie ma kafelków z Tap for Words.', isBackup: 'To jest kopia wszystkich danych. Zastąpiłaby Twoją kartę afazji i kolejność kafelków. Poproś o plik utworzony przez „Przekaż kafelki”. Tylko dla Twojej własnej kopii: „{restore}”.',
    newer: 'Ten plik pochodzi z nowszej wersji. Zaktualizuj Tap for Words.', tooLarge: 'Ten plik jest za duży.', damaged: 'Część pliku jest uszkodzona i jej brakuje.',
  },
  sv: {
    give: 'Ge rutor vidare', add: 'Lägg till rutor från en fil',
    giveHint: 'Välj rutorna. Filen innehåller även deras foton och inspelningar. Ge den bara till personer du litar på.',
    addHint: 'Välj vilka rutor du vill ha. De hamnar sist på din startsida.',
    all: 'Markera alla', none: 'Avmarkera', giveButton: 'Ge vidare', addButton: 'Lägg till',
    present: 'Finns redan', full: 'Ingen plats kvar', photo: 'Foto', recording: 'Med inspelning', listen: 'Lyssna på inspelningen',
    empty: 'Det finns inga egna rutor än. Skapa först en under ”Min startsida”.',
    allThere: 'De här rutorna finns redan på din startsida.',
    ready: 'Filen är klar.', saved: 'Filen är sparad på den här enheten. Skicka den till den andra enheten, till exempel med e-post.',
    created: 'På den andra enheten: ”{settings}”, sedan ”{myData}”, sedan ”Lägg till rutor från en fil”.',
    added: 'Tillagda rutor: {n}. De ligger sist på din startsida.',
    wrong: 'Den här filen innehåller inga rutor från Tap for Words.', isBackup: 'Det här är en säkerhetskopia med alla data. Den skulle ersätta ditt afasikort och din ordning. Be om en fil från ”Ge rutor vidare”. Bara för din egen säkerhetskopia: ”{restore}”.',
    newer: 'Den här filen kommer från en nyare version. Uppdatera Tap for Words.', tooLarge: 'Den här filen är för stor.', damaged: 'En del av filen är skadad och saknas.',
  },
  tr: {
    give: 'Kutucukları aktar', add: 'Dosyadan kutucuk ekle',
    giveHint: 'Kutucukları seçin. Dosyada fotoğrafları ve kayıtları da bulunur. Dosyayı yalnızca güvendiğiniz kişilere verin.',
    addHint: 'İstediğiniz kutucukları seçin. Başlangıç sayfanızın sonuna eklenirler.',
    all: 'Tümünü seç', none: 'Seçimi kaldır', giveButton: 'Aktar', addButton: 'Ekle',
    present: 'Zaten var', full: 'Yer kalmadı', photo: 'Fotoğraf', recording: 'Ses kaydı var', listen: 'Kaydı dinle',
    empty: 'Henüz kendi kutucuğunuz yok. Önce “Başlangıç sayfam” altında bir tane oluşturun.',
    allThere: 'Bu kutucuklar zaten başlangıç sayfanızda.',
    ready: 'Dosya hazır.', saved: 'Dosya bu cihaza kaydedildi. Dosyayı diğer cihaza gönderin, örneğin e-postayla.',
    created: 'Diğer cihazda: “{settings}”, sonra “{myData}”, sonra “Dosyadan kutucuk ekle”.',
    added: 'Eklenen kutucuk: {n}. Başlangıç sayfanızın sonundalar.',
    wrong: 'Bu dosyada Tap for Words kutucuğu yok.', isBackup: 'Bu, tüm verileri içeren bir yedektir. Afazi kartınızın ve sıralamanızın yerine geçer. “Kutucukları aktar” ile oluşturulmuş bir dosya isteyin. Yalnızca kendi yedeğiniz için: “{restore}”.',
    newer: 'Bu dosya daha yeni bir sürümden geliyor. Lütfen Tap for Words’ü güncelleyin.', tooLarge: 'Bu dosya çok büyük.', damaged: 'Dosyanın bir kısmı bozuk ve eksik.',
  },
  uk: {
    give: 'Передати плитки', add: 'Додати плитки з файлу',
    giveHint: 'Виберіть плитки. Файл містить також їхні фото й записи. Давайте його лише тим, кому довіряєте.',
    addHint: 'Виберіть плитки, які хочете мати. Вони з’являться в кінці Вашої початкової сторінки.',
    all: 'Вибрати всі', none: 'Скасувати вибір', giveButton: 'Передати', addButton: 'Додати',
    present: 'Уже є', full: 'Більше немає місця', photo: 'Фото', recording: 'Із записом', listen: 'Прослухати запис',
    empty: 'Власних плиток ще немає. Спершу створіть плитку в розділі «Моя початкова сторінка».',
    allThere: 'Ці плитки вже є на Вашій початковій сторінці.',
    ready: 'Файл готовий.', saved: 'Файл збережено на цьому пристрої. Надішліть його на інший пристрій, наприклад електронною поштою.',
    created: 'На іншому пристрої: «{settings}», потім «{myData}», потім «Додати плитки з файлу».',
    added: 'Додано плиток: {n}. Вони в кінці Вашої початкової сторінки.',
    wrong: 'У цьому файлі немає плиток Tap for Words.', isBackup: 'Це копія всіх даних. Вона замінила б Вашу картку афазії та порядок плиток. Попросіть файл, створений через «Передати плитки». Лише для Вашої власної копії: «{restore}».',
    newer: 'Цей файл створено в новішій версії. Оновіть Tap for Words.', tooLarge: 'Цей файл завеликий.', damaged: 'Частину файлу пошкоджено, її бракує.',
  },
  ru: {
    give: 'Передать плитки', add: 'Добавить плитки из файла',
    giveHint: 'Выберите плитки. В файле будут и их фото, и записи. Давайте его только тем, кому доверяете.',
    addHint: 'Выберите плитки, которые хотите получить. Они появятся в конце вашей главной страницы.',
    all: 'Выбрать все', none: 'Снять выбор', giveButton: 'Передать', addButton: 'Добавить',
    present: 'Уже есть', full: 'Больше нет места', photo: 'Фото', recording: 'С записью', listen: 'Прослушать запись',
    empty: 'Своих плиток пока нет. Сначала создайте плитку в разделе «Моя главная страница».',
    allThere: 'Эти плитки уже есть на вашей главной странице.',
    ready: 'Файл готов.', saved: 'Файл сохранён на этом устройстве. Отправьте его на другое устройство, например по электронной почте.',
    created: 'На другом устройстве: «{settings}», затем «{myData}», затем «Добавить плитки из файла».',
    added: 'Добавлено плиток: {n}. Они в конце вашей главной страницы.',
    wrong: 'В этом файле нет плиток Tap for Words.', isBackup: 'Это копия всех данных. Она заменила бы вашу карточку афазии и порядок плиток. Попросите файл, созданный через «Передать плитки». Только для вашей собственной копии: «{restore}».',
    newer: 'Этот файл создан в более новой версии. Обновите Tap for Words.', tooLarge: 'Этот файл слишком большой.', damaged: 'Часть файла повреждена и отсутствует.',
  },
  zh: {
    give: '分享图卡', add: '从文件添加图卡',
    giveHint: '请选择图卡。文件里也有图卡的照片和录音，请只交给您信任的人。',
    addHint: '请选择您想要的图卡。它们会放在首页的最后。',
    all: '全选', none: '取消选择', giveButton: '分享', addButton: '添加',
    present: '已经有了', full: '没有空位了', photo: '照片', recording: '有录音', listen: '听录音',
    empty: '还没有自己的图卡。请先在“我的首页”里创建一张。',
    allThere: '这些图卡已经在您的首页上了。',
    ready: '文件准备好了。', saved: '文件已保存在这台设备上。请把它发送到另一台设备，例如用电子邮件。',
    created: '在另一台设备上：点“{settings}”，再点“{myData}”，再点“从文件添加图卡”。',
    added: '已添加：{n}。新图卡在首页的最后。',
    wrong: '这个文件里没有 Tap for Words 的图卡。', isBackup: '这是包含全部数据的备份。它会替换您的失语症卡片和图卡顺序。请对方用“分享图卡”重新创建文件。只有您自己的备份才用“{restore}”。',
    newer: '这个文件来自更新的版本。请更新 Tap for Words。', tooLarge: '这个文件太大了。', damaged: '文件有一部分已损坏，缺少内容。',
  },
};
