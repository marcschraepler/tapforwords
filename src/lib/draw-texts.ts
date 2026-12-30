/**
 * Texts of the lower communication bar (writing, drawing, settings), the drawing area and tile management.
 * “Rückgängig” is the existing word of the app (`meineseite.rueckgaengig`); only what is new is listed here.
 */
import type { Language } from './bases';

export interface DrawTexts {
  /** Short label at the bottom, opens the existing text editor. */
  schreiben: string;
  /** Label at the bottom and page title. */
  zeichnen: string;
  description: string;
  /** Name of the area for screen readers. */
  surface: string;
  /** Clear button of the Write page and its help. */
  leeren: string;
  /** Empties the drawing area. Names the goal, a new sheet, not the loss; “Rückgängig” brings the drawing back. */
  restart: string;
  /** Announced after “restart”. */
  cleared: string;
  /** Announced after “Rückgängig” when a cleared drawing comes back. */
  retrieved: string;
  /** Chooses a photo to draw on. */
  photo: string;
  /** The same button while a photo is shown. */
  photoChange: string;
  /** Name of the area with a photo, also announced when the photo appears. */
  surfacePhoto: string;
  /** The browser refuses to keep the photo. Says nothing about full storage: a private tab refuses as well. */
  photoNotKept: string;
  /** Entry in the settings and title of the page where the home page is arranged. */
  myStartPage: string;
}

export const DRAW_TEXTS: Record<Language, DrawTexts> = {
  de: { schreiben: 'Schreiben', zeichnen: 'Zeichnen', description: 'Mit dem Finger zeichnen oder schreiben und es dem Gegenüber zeigen.', surface: 'Zeichenfläche', leeren: 'Leeren', restart: 'Neu beginnen', cleared: 'Neue leere Fläche. „Rückgängig“ holt die Zeichnung zurück.', retrieved: 'Zeichnung wiederhergestellt.', photo: 'Foto wählen', photoChange: 'Foto wechseln', surfacePhoto: 'Zeichenfläche mit Ihrem Foto', photoNotKept: 'Sie können auf dem Foto zeichnen. Es kann hier aber nicht gespeichert werden.', myStartPage: 'Meine Startseite' },
  en: { schreiben: 'Write', zeichnen: 'Draw', description: 'Draw or write with your finger and show it to the other person.', surface: 'Drawing area', leeren: 'Clear', restart: 'Start over', cleared: 'New empty area. “Undo” brings the drawing back.', retrieved: 'Drawing restored.', photo: 'Choose photo', photoChange: 'Change photo', surfacePhoto: 'Drawing area with your photo', photoNotKept: 'You can draw on the photo. But it cannot be saved here.', myStartPage: 'My start page' },
  es: { schreiben: 'Escribir', zeichnen: 'Dibujar', description: 'Dibuje o escriba con el dedo y muéstrelo a la otra persona.', surface: 'Zona de dibujo', leeren: 'Vaciar', restart: 'Empezar de nuevo', cleared: 'Nueva zona vacía. «Deshacer» recupera el dibujo.', retrieved: 'Dibujo recuperado.', photo: 'Elegir foto', photoChange: 'Cambiar foto', surfacePhoto: 'Zona de dibujo con su foto', photoNotKept: 'Puede dibujar en la foto. Pero aquí no se puede guardar.', myStartPage: 'Mi página de inicio' },
  fr: { schreiben: 'Écrire', zeichnen: 'Dessiner', description: 'Dessinez ou écrivez avec le doigt et montrez-le à votre interlocuteur.', surface: 'Zone de dessin', leeren: 'Vider', restart: 'Recommencer', cleared: 'Nouvelle zone vide. « Annuler l’action » fait revenir le dessin.', retrieved: 'Dessin rétabli.', photo: 'Choisir une photo', photoChange: 'Changer de photo', surfacePhoto: 'Zone de dessin avec votre photo', photoNotKept: 'Vous pouvez dessiner sur la photo. Mais elle ne peut pas être enregistrée ici.', myStartPage: 'Ma page d’accueil' },
  it: { schreiben: 'Scrivi', zeichnen: 'Disegna', description: 'Disegni o scriva con il dito e lo mostri all’altra persona.', surface: 'Area di disegno', leeren: 'Svuota', restart: 'Ricomincia', cleared: 'Nuova area vuota. «Annulla azione» riporta il disegno.', retrieved: 'Disegno ripristinato.', photo: 'Scegli foto', photoChange: 'Cambia foto', surfacePhoto: 'Area di disegno con la sua foto', photoNotKept: 'Può disegnare sulla foto. Ma qui non è possibile salvarla.', myStartPage: 'La mia pagina iniziale' },
  nl: { schreiben: 'Schrijven', zeichnen: 'Tekenen', description: 'Teken of schrijf met uw vinger en laat het de ander zien.', surface: 'Tekenvlak', leeren: 'Leegmaken', restart: 'Opnieuw beginnen', cleared: 'Nieuw leeg tekenvlak. “Ongedaan maken” haalt de tekening terug.', retrieved: 'Tekening teruggezet.', photo: 'Foto kiezen', photoChange: 'Andere foto', surfacePhoto: 'Tekenvlak met uw foto', photoNotKept: 'U kunt op de foto tekenen. Maar de foto kan hier niet worden opgeslagen.', myStartPage: 'Mijn startpagina' },
  pl: { schreiben: 'Pisz', zeichnen: 'Rysuj', description: 'Rysuj lub pisz palcem i pokaż to rozmówcy.', surface: 'Pole do rysowania', leeren: 'Wyczyść', restart: 'Zacznij od nowa', cleared: 'Nowe puste pole. „Cofnij” przywraca rysunek.', retrieved: 'Rysunek przywrócony.', photo: 'Wybierz zdjęcie', photoChange: 'Zmień zdjęcie', surfacePhoto: 'Pole do rysowania z twoim zdjęciem', photoNotKept: 'Możesz rysować na zdjęciu. Nie można go jednak tutaj zapisać.', myStartPage: 'Moja strona startowa' },
  tr: { schreiben: 'Yaz', zeichnen: 'Çiz', description: 'Parmağınızla çizin ya da yazın ve karşınızdaki kişiye gösterin.', surface: 'Çizim alanı', leeren: 'Temizle', restart: 'Yeniden başla', cleared: 'Yeni boş alan. “Geri al” çizimi geri getirir.', retrieved: 'Çizim geri geldi.', photo: 'Fotoğraf seç', photoChange: 'Fotoğrafı değiştir', surfacePhoto: 'Fotoğrafınızla çizim alanı', photoNotKept: 'Fotoğrafın üzerine çizebilirsiniz. Ancak fotoğraf burada kaydedilemiyor.', myStartPage: 'Başlangıç sayfam' },
  uk: { schreiben: 'Написати', zeichnen: 'Малювати', description: 'Малюйте або пишіть пальцем і покажіть це співрозмовнику.', surface: 'Поле для малювання', leeren: 'Очистити', restart: 'Почати заново', cleared: 'Нове порожнє поле. «Скасувати дію» повертає малюнок.', retrieved: 'Малюнок повернуто.', photo: 'Вибрати фото', photoChange: 'Змінити фото', surfacePhoto: 'Поле для малювання з Вашим фото', photoNotKept: 'Ви можете малювати на фото. Але зберегти його тут не вдасться.', myStartPage: 'Моя початкова сторінка' },
  ru: { schreiben: 'Написать', zeichnen: 'Рисовать', description: 'Рисуйте или пишите пальцем и покажите это собеседнику.', surface: 'Поле для рисования', leeren: 'Очистить', restart: 'Начать заново', cleared: 'Новое пустое поле. «Отменить действие» возвращает рисунок.', retrieved: 'Рисунок возвращён.', photo: 'Выбрать фото', photoChange: 'Сменить фото', surfacePhoto: 'Поле для рисования с вашим фото', photoNotKept: 'Вы можете рисовать на фото. Но сохранить его здесь не получится.', myStartPage: 'Моя главная страница' },
  zh: { schreiben: '写字', zeichnen: '画画', description: '用手指画或写，然后给对方看。', surface: '画板', leeren: '清空', restart: '重新开始', cleared: '新的空白画板。“撤销”可以找回刚才的画。', retrieved: '画已找回。', photo: '选择照片', photoChange: '更换照片', surfacePhoto: '带有您照片的画板', photoNotKept: '您可以在照片上画。但照片无法保存在这里。', myStartPage: '我的首页' },
  pt: { schreiben: 'Escrever', zeichnen: 'Desenhar', description: 'Desenhe ou escreva com o dedo e mostre à outra pessoa.', surface: 'Área de desenho', leeren: 'Limpar', restart: 'Recomeçar', cleared: 'Nova área vazia. “Desfazer” traz o desenho de volta.', retrieved: 'Desenho restaurado.', photo: 'Escolher foto', photoChange: 'Trocar foto', surfacePhoto: 'Área de desenho com sua foto', photoNotKept: 'Você pode desenhar na foto. Mas não é possível salvá-la aqui.', myStartPage: 'Minha página inicial' },
  sv: { schreiben: 'Skriv', zeichnen: 'Rita', description: 'Rita eller skriv med fingret och visa det för den andra personen.', surface: 'Rityta', leeren: 'Töm', restart: 'Börja om', cleared: 'Ny tom rityta. ”Ångra” tar tillbaka teckningen.', retrieved: 'Teckningen är tillbaka.', photo: 'Välj foto', photoChange: 'Byt foto', surfacePhoto: 'Rityta med ditt foto', photoNotKept: 'Du kan rita på fotot. Men det kan inte sparas här.', myStartPage: 'Min startsida' },
};
