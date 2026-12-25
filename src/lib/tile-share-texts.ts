/**
 * Texts for passing on single own tiles. `{settings}` and `{myData}` are filled with the names of the pages, `{n}` with
 * a number that stands after a colon, so that no language needs plural forms.
 */
import type { Language } from './bases';

export interface TileShareTexts {
  info: string;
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
    info: 'Eigene Kacheln an ein anderes Gerät weitergeben, zum Beispiel an die Familie. Dort kommen sie dazu. Alles andere bleibt, wie es ist.',
    give: 'Kacheln weitergeben', add: 'Kacheln hinzufügen',
    giveHint: 'Wählen Sie die Kacheln aus. Die Datei enthält auch ihre Fotos und Aufnahmen. Geben Sie sie nur Menschen, denen Sie vertrauen.',
    addHint: 'Wählen Sie, welche Kacheln Sie möchten. Sie kommen an das Ende Ihrer Tafel.',
    all: 'Alle auswählen', none: 'Auswahl aufheben', giveButton: 'Weitergeben', addButton: 'Hinzufügen',
    present: 'Schon vorhanden', full: 'Kein Platz mehr', photo: 'Foto', recording: 'Mit Aufnahme', listen: 'Aufnahme anhören',
    empty: 'Es gibt noch keine eigenen Kacheln.',
    ready: 'Die Datei ist fertig.', saved: 'Die Datei ist auf diesem Gerät gespeichert. Schicken Sie sie an das andere Gerät, zum Beispiel per E-Mail.',
    created: 'Auf dem anderen Gerät: „{settings}“, dann „{myData}“, dann „Kacheln hinzufügen“.',
    added: 'Hinzugefügt: {n}. Die neuen Kacheln sind am Ende Ihrer Tafel.',
    wrong: 'In dieser Datei sind keine Kacheln von Tap for Words.', isBackup: 'Das ist eine Sicherung mit allen Daten. Sie würde Ihre Aphasiekarte und Ihre Reihenfolge ersetzen. Bitten Sie um eine Datei aus „Kacheln weitergeben“. Nur für Ihre eigene Sicherung: „Daten wiederherstellen“.',
    newer: 'Diese Datei kommt aus einer neueren Version. Bitte aktualisieren Sie Tap for Words.', tooLarge: 'Diese Datei ist zu groß.', damaged: 'Ein Teil der Datei ist beschädigt und fehlt.',
  },
  en: {
    info: 'Pass on your own tiles to another device, for example to your family. They are added there. Everything else stays as it is.',
    give: 'Pass on tiles', add: 'Add tiles',
    giveHint: 'Choose the tiles. The file also contains their photos and recordings. Only give it to people you trust.',
    addHint: 'Choose which tiles you want. They go to the end of your board.',
    all: 'Select all', none: 'Clear selection', giveButton: 'Pass on', addButton: 'Add',
    present: 'Already there', full: 'No more space', photo: 'Photo', recording: 'With recording', listen: 'Listen to the recording',
    empty: 'There are no tiles of your own yet.',
    ready: 'The file is ready.', saved: 'The file is saved on this device. Send it to the other device, for example by email.',
    created: 'On the other device: “{settings}”, then “{myData}”, then “Add tiles”.',
    added: 'Added: {n}. The new tiles are at the end of your board.',
    wrong: 'This file does not contain tiles from Tap for Words.', isBackup: 'This is a backup with all data. It would replace your aphasia card and your order. Ask for a file from “Pass on tiles”. Only for your own backup: “Restore data”.',
    newer: 'This file comes from a newer version. Please update Tap for Words.', tooLarge: 'This file is too large.', damaged: 'Part of the file is damaged and missing.',
  },
  fr: {
    info: 'Transmettez vos propres cases à un autre appareil, par exemple à votre famille. Elles y sont ajoutées. Tout le reste ne change pas.',
    give: 'Transmettre des cases', add: 'Ajouter des cases',
    giveHint: 'Choisissez les cases. Le fichier contient aussi leurs photos et enregistrements. Donnez-le seulement à des personnes de confiance.',
    addHint: 'Choisissez les cases que vous voulez. Elles vont à la fin de votre tableau.',
    all: 'Tout sélectionner', none: 'Annuler la sélection', giveButton: 'Transmettre', addButton: 'Ajouter',
    present: 'Déjà présente', full: 'Plus de place', photo: 'Photo', recording: 'Avec enregistrement', listen: 'Écouter l’enregistrement',
    empty: 'Il n’y a pas encore de cases personnelles.',
    ready: 'Le fichier est prêt.', saved: 'Le fichier est enregistré sur cet appareil. Envoyez-le à l’autre appareil, par exemple par e-mail.',
    created: 'Sur l’autre appareil : « {settings} », puis « {myData} », puis « Ajouter des cases ».',
    added: 'Cases ajoutées : {n}. Elles sont à la fin de votre tableau.',
    wrong: 'Ce fichier ne contient pas de cases de Tap for Words.', isBackup: 'C’est une sauvegarde avec toutes les données. Elle remplacerait votre carte d’aphasie et votre ordre. Demandez un fichier créé avec « Transmettre des cases ». Seulement pour votre propre sauvegarde : « Restaurer les données ».',
    newer: 'Ce fichier vient d’une version plus récente. Mettez Tap for Words à jour.', tooLarge: 'Ce fichier est trop grand.', damaged: 'Une partie du fichier est endommagée et manque.',
  },
  it: {
    info: 'Passi le sue caselle a un altro dispositivo, per esempio alla famiglia. Lì vengono aggiunte. Tutto il resto rimane com’è.',
    give: 'Passa le caselle', add: 'Aggiungi caselle',
    giveHint: 'Scelga le caselle. Il file contiene anche le loro foto e registrazioni. Lo dia solo a persone di fiducia.',
    addHint: 'Scelga le caselle che desidera. Vanno alla fine della sua tavola.',
    all: 'Seleziona tutto', none: 'Annulla la selezione', giveButton: 'Passa', addButton: 'Aggiungi',
    present: 'Già presente', full: 'Non c’è più posto', photo: 'Foto', recording: 'Con registrazione', listen: 'Ascolta la registrazione',
    empty: 'Non ci sono ancora caselle personali.',
    ready: 'Il file è pronto.', saved: 'Il file è salvato su questo dispositivo. Lo invii all’altro dispositivo, per esempio per e-mail.',
    created: 'Sull’altro dispositivo: «{settings}», poi «{myData}», poi «Aggiungi caselle».',
    added: 'Caselle aggiunte: {n}. Sono alla fine della sua tavola.',
    wrong: 'Questo file non contiene caselle di Tap for Words.', isBackup: 'Questo è un salvataggio con tutti i dati. Sostituirebbe la sua scheda afasia e il suo ordine. Chieda un file creato con «Passa le caselle». Solo per il suo salvataggio: «Recupera i dati».',
    newer: 'Questo file viene da una versione più recente. Aggiorni Tap for Words.', tooLarge: 'Questo file è troppo grande.', damaged: 'Una parte del file è danneggiata e manca.',
  },
  es: {
    info: 'Pase sus propias casillas a otro dispositivo, por ejemplo a su familia. Allí se añaden. Todo lo demás queda como está.',
    give: 'Pasar casillas', add: 'Añadir casillas',
    giveHint: 'Elija las casillas. El archivo también contiene sus fotos y grabaciones. Déselo solo a personas de confianza.',
    addHint: 'Elija las casillas que quiere. Van al final de su tablero.',
    all: 'Seleccionar todo', none: 'Quitar la selección', giveButton: 'Pasar', addButton: 'Añadir',
    present: 'Ya está', full: 'No hay más espacio', photo: 'Foto', recording: 'Con grabación', listen: 'Escuchar la grabación',
    empty: 'Todavía no hay casillas propias.',
    ready: 'El archivo está listo.', saved: 'El archivo está guardado en este dispositivo. Envíelo al otro dispositivo, por ejemplo por correo electrónico.',
    created: 'En el otro dispositivo: «{settings}», luego «{myData}», luego «Añadir casillas».',
    added: 'Casillas añadidas: {n}. Están al final de su tablero.',
    wrong: 'Este archivo no contiene casillas de Tap for Words.', isBackup: 'Es una copia con todos los datos. Reemplazaría su tarjeta de afasia y su orden. Pida un archivo creado con «Pasar casillas». Solo para su propia copia: «Restaurar datos».',
    newer: 'Este archivo viene de una versión más nueva. Actualice Tap for Words.', tooLarge: 'Este archivo es demasiado grande.', damaged: 'Una parte del archivo está dañada y falta.',
  },
  pt: {
    info: 'Passe seus próprios blocos para outro dispositivo, por exemplo para a família. Lá eles são adicionados. Todo o resto fica como está.',
    give: 'Passar blocos', add: 'Adicionar blocos',
    giveHint: 'Escolha os blocos. O arquivo também contém as fotos e gravações deles. Entregue-o só a pessoas de confiança.',
    addHint: 'Escolha os blocos que você quer. Eles vão para o fim da sua prancha.',
    all: 'Selecionar tudo', none: 'Limpar seleção', giveButton: 'Passar', addButton: 'Adicionar',
    present: 'Já existe', full: 'Não há mais espaço', photo: 'Foto', recording: 'Com gravação', listen: 'Ouvir a gravação',
    empty: 'Ainda não há blocos próprios.',
    ready: 'O arquivo está pronto.', saved: 'O arquivo está salvo neste dispositivo. Envie-o para o outro dispositivo, por exemplo por e-mail.',
    created: 'No outro dispositivo: «{settings}», depois «{myData}», depois «Adicionar blocos».',
    added: 'Blocos adicionados: {n}. Eles estão no fim da sua prancha.',
    wrong: 'Este arquivo não contém blocos do Tap for Words.', isBackup: 'Este é um backup com todos os dados. Ele substituiria seu cartão de afasia e sua ordem. Peça um arquivo criado com «Passar blocos». Somente para o seu próprio backup: «Restaurar dados».',
    newer: 'Este arquivo vem de uma versão mais nova. Atualize o Tap for Words.', tooLarge: 'Este arquivo é grande demais.', damaged: 'Uma parte do arquivo está danificada e falta.',
  },
  nl: {
    info: 'Geef eigen tegels door aan een ander apparaat, bijvoorbeeld aan uw familie. Daar komen ze erbij. Al het andere blijft zoals het is.',
    give: 'Tegels doorgeven', add: 'Tegels toevoegen',
    giveHint: 'Kies de tegels. Het bestand bevat ook hun foto’s en opnamen. Geef het alleen aan mensen die u vertrouwt.',
    addHint: 'Kies welke tegels u wilt. Ze komen aan het einde van uw bord.',
    all: 'Alles selecteren', none: 'Selectie wissen', giveButton: 'Doorgeven', addButton: 'Toevoegen',
    present: 'Al aanwezig', full: 'Geen plaats meer', photo: 'Foto', recording: 'Met opname', listen: 'Opname beluisteren',
    empty: 'Er zijn nog geen eigen tegels.',
    ready: 'Het bestand is klaar.', saved: 'Het bestand staat op dit apparaat. Stuur het naar het andere apparaat, bijvoorbeeld per e-mail.',
    created: 'Op het andere apparaat: ‘{settings}’, dan ‘{myData}’, dan ‘Tegels toevoegen’.',
    added: 'Toegevoegd: {n}. De nieuwe tegels staan aan het einde van uw bord.',
    wrong: 'In dit bestand staan geen tegels van Tap for Words.', isBackup: 'Dit is een back-up met alle gegevens. Die zou uw afasiekaart en uw volgorde vervangen. Vraag om een bestand uit ‘Tegels doorgeven’. Alleen voor uw eigen back-up: ‘Gegevens terugzetten’.',
    newer: 'Dit bestand komt uit een nieuwere versie. Werk Tap for Words bij.', tooLarge: 'Dit bestand is te groot.', damaged: 'Een deel van het bestand is beschadigd en ontbreekt.',
  },
  pl: {
    info: 'Przekaż własne kafelki na inne urządzenie, na przykład rodzinie. Zostaną tam dodane. Wszystko inne pozostanie bez zmian.',
    give: 'Przekaż kafelki', add: 'Dodaj kafelki',
    giveHint: 'Wybierz kafelki. Plik zawiera też ich zdjęcia i nagrania. Daj go tylko zaufanym osobom.',
    addHint: 'Wybierz kafelki, które chcesz mieć. Trafią na koniec Twojej tablicy.',
    all: 'Zaznacz wszystkie', none: 'Usuń zaznaczenie', giveButton: 'Przekaż', addButton: 'Dodaj',
    present: 'Już jest', full: 'Brak miejsca', photo: 'Zdjęcie', recording: 'Z nagraniem', listen: 'Posłuchaj nagrania',
    empty: 'Nie ma jeszcze własnych kafelków.',
    ready: 'Plik jest gotowy.', saved: 'Plik jest zapisany na tym urządzeniu. Wyślij go na drugie urządzenie, na przykład e-mailem.',
    created: 'Na drugim urządzeniu: „{settings}”, potem „{myData}”, potem „Dodaj kafelki”.',
    added: 'Dodane kafelki: {n}. Są na końcu Twojej tablicy.',
    wrong: 'W tym pliku nie ma kafelków z Tap for Words.', isBackup: 'To jest kopia wszystkich danych. Zastąpiłaby Twoją kartę afazji i kolejność kafelków. Poproś o plik utworzony przez „Przekaż kafelki”. Tylko dla Twojej własnej kopii: „Przywróć dane”.',
    newer: 'Ten plik pochodzi z nowszej wersji. Zaktualizuj Tap for Words.', tooLarge: 'Ten plik jest za duży.', damaged: 'Część pliku jest uszkodzona i jej brakuje.',
  },
  sv: {
    info: 'Ge egna rutor vidare till en annan enhet, till exempel till familjen. Där läggs de till. Allt annat förblir som det är.',
    give: 'Ge rutor vidare', add: 'Lägg till rutor',
    giveHint: 'Välj rutorna. Filen innehåller även deras foton och inspelningar. Ge den bara till personer du litar på.',
    addHint: 'Välj vilka rutor du vill ha. De hamnar sist på din tavla.',
    all: 'Markera alla', none: 'Avmarkera', giveButton: 'Ge vidare', addButton: 'Lägg till',
    present: 'Finns redan', full: 'Ingen plats kvar', photo: 'Foto', recording: 'Med inspelning', listen: 'Lyssna på inspelningen',
    empty: 'Det finns inga egna rutor än.',
    ready: 'Filen är klar.', saved: 'Filen är sparad på den här enheten. Skicka den till den andra enheten, till exempel med e-post.',
    created: 'På den andra enheten: ”{settings}”, sedan ”{myData}”, sedan ”Lägg till rutor”.',
    added: 'Tillagda rutor: {n}. De ligger sist på din tavla.',
    wrong: 'Den här filen innehåller inga rutor från Tap for Words.', isBackup: 'Det här är en säkerhetskopia med alla data. Den skulle ersätta ditt afasikort och din ordning. Be om en fil från ”Ge rutor vidare”. Bara för din egen säkerhetskopia: ”Återskapa data”.',
    newer: 'Den här filen kommer från en nyare version. Uppdatera Tap for Words.', tooLarge: 'Den här filen är för stor.', damaged: 'En del av filen är skadad och saknas.',
  },
  tr: {
    info: 'Kendi kutucuklarınızı başka bir cihaza, örneğin ailenize aktarın. Orada eklenirler. Diğer her şey olduğu gibi kalır.',
    give: 'Kutucukları aktar', add: 'Kutucuk ekle',
    giveHint: 'Kutucukları seçin. Dosyada fotoğrafları ve kayıtları da bulunur. Dosyayı yalnızca güvendiğiniz kişilere verin.',
    addHint: 'İstediğiniz kutucukları seçin. Panonuzun sonuna eklenirler.',
    all: 'Tümünü seç', none: 'Seçimi kaldır', giveButton: 'Aktar', addButton: 'Ekle',
    present: 'Zaten var', full: 'Yer kalmadı', photo: 'Fotoğraf', recording: 'Ses kaydı var', listen: 'Kaydı dinle',
    empty: 'Henüz kendi kutucuğunuz yok.',
    ready: 'Dosya hazır.', saved: 'Dosya bu cihaza kaydedildi. Dosyayı diğer cihaza gönderin, örneğin e-postayla.',
    created: 'Diğer cihazda: “{settings}”, sonra “{myData}”, sonra “Kutucuk ekle”.',
    added: 'Eklenen kutucuk: {n}. Panonuzun sonundalar.',
    wrong: 'Bu dosyada Tap for Words kutucuğu yok.', isBackup: 'Bu, tüm verileri içeren bir yedektir. Afazi kartınızın ve sıralamanızın yerine geçer. “Kutucukları aktar” ile oluşturulmuş bir dosya isteyin. Yalnızca kendi yedeğiniz için: “Verileri geri yükle”.',
    newer: 'Bu dosya daha yeni bir sürümden geliyor. Lütfen Tap for Words’ü güncelleyin.', tooLarge: 'Bu dosya çok büyük.', damaged: 'Dosyanın bir kısmı bozuk ve eksik.',
  },
  uk: {
    info: 'Передайте власні плитки на інший пристрій, наприклад родині. Там їх буде додано. Усе інше залишиться без змін.',
    give: 'Передати плитки', add: 'Додати плитки',
    giveHint: 'Виберіть плитки. Файл містить також їхні фото й записи. Давайте його лише тим, кому довіряєте.',
    addHint: 'Виберіть плитки, які хочете мати. Вони з’являться в кінці Вашої дошки.',
    all: 'Вибрати всі', none: 'Скасувати вибір', giveButton: 'Передати', addButton: 'Додати',
    present: 'Уже є', full: 'Більше немає місця', photo: 'Фото', recording: 'Із записом', listen: 'Прослухати запис',
    empty: 'Власних плиток ще немає.',
    ready: 'Файл готовий.', saved: 'Файл збережено на цьому пристрої. Надішліть його на інший пристрій, наприклад електронною поштою.',
    created: 'На іншому пристрої: «{settings}», потім «{myData}», потім «Додати плитки».',
    added: 'Додано плиток: {n}. Вони в кінці Вашої дошки.',
    wrong: 'У цьому файлі немає плиток Tap for Words.', isBackup: 'Це копія всіх даних. Вона замінила б Вашу картку афазії та порядок плиток. Попросіть файл, створений через «Передати плитки». Лише для Вашої власної копії: «Відновити дані».',
    newer: 'Цей файл створено в новішій версії. Оновіть Tap for Words.', tooLarge: 'Цей файл завеликий.', damaged: 'Частину файлу пошкоджено, її бракує.',
  },
  ru: {
    info: 'Передайте свои плитки на другое устройство, например семье. Там они добавятся. Всё остальное останется как есть.',
    give: 'Передать плитки', add: 'Добавить плитки',
    giveHint: 'Выберите плитки. В файле будут и их фото, и записи. Давайте его только тем, кому доверяете.',
    addHint: 'Выберите плитки, которые хотите получить. Они появятся в конце вашей доски.',
    all: 'Выбрать все', none: 'Снять выбор', giveButton: 'Передать', addButton: 'Добавить',
    present: 'Уже есть', full: 'Больше нет места', photo: 'Фото', recording: 'С записью', listen: 'Прослушать запись',
    empty: 'Своих плиток пока нет.',
    ready: 'Файл готов.', saved: 'Файл сохранён на этом устройстве. Отправьте его на другое устройство, например по электронной почте.',
    created: 'На другом устройстве: «{settings}», затем «{myData}», затем «Добавить плитки».',
    added: 'Добавлено плиток: {n}. Они в конце вашей доски.',
    wrong: 'В этом файле нет плиток Tap for Words.', isBackup: 'Это копия всех данных. Она заменила бы вашу карточку афазии и порядок плиток. Попросите файл, созданный через «Передать плитки». Только для вашей собственной копии: «Восстановить данные».',
    newer: 'Этот файл создан в более новой версии. Обновите Tap for Words.', tooLarge: 'Этот файл слишком большой.', damaged: 'Часть файла повреждена и отсутствует.',
  },
  zh: {
    info: '把自己的图卡传给另一台设备，例如家人的手机。图卡会添加到那里，其他内容都不变。',
    give: '传出图卡', add: '添加图卡',
    giveHint: '请选择图卡。文件里也有图卡的照片和录音，请只交给您信任的人。',
    addHint: '请选择您想要的图卡。它们会放在沟通板的最后。',
    all: '全选', none: '取消选择', giveButton: '传出', addButton: '添加',
    present: '已经有了', full: '没有空位了', photo: '照片', recording: '有录音', listen: '听录音',
    empty: '还没有自己的图卡。',
    ready: '文件准备好了。', saved: '文件已保存在这台设备上。请把它发送到另一台设备，例如用电子邮件。',
    created: '在另一台设备上：点“{settings}”，再点“{myData}”，再点“添加图卡”。',
    added: '已添加：{n}。新图卡在沟通板的最后。',
    wrong: '这个文件里没有 Tap for Words 的图卡。', isBackup: '这是包含全部数据的备份。它会替换您的失语症卡片和图卡顺序。请对方用“传出图卡”重新创建文件。只有您自己的备份才用“恢复数据”。',
    newer: '这个文件来自更新的版本。请更新 Tap for Words。', tooLarge: '这个文件太大了。', damaged: '文件有一部分已损坏，缺少内容。',
  },
};
