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
  /** Entry in the settings, opens tile management. */
  mineTiles: string;
}

export const DRAW_TEXTS: Record<Language, DrawTexts> = {
  de: { schreiben: 'Schreiben', zeichnen: 'Zeichnen', description: 'Mit dem Finger zeichnen oder schreiben und es dem Gegenüber zeigen.', surface: 'Zeichenfläche', leeren: 'Leeren', restart: 'Neu beginnen', cleared: 'Neue leere Fläche. „Rückgängig“ holt die Zeichnung zurück.', retrieved: 'Zeichnung wiederhergestellt.', mineTiles: 'Meine Kacheln' },
  en: { schreiben: 'Write', zeichnen: 'Draw', description: 'Draw or write with your finger and show it to the other person.', surface: 'Drawing area', leeren: 'Clear', restart: 'Start over', cleared: 'New empty area. “Undo” brings the drawing back.', retrieved: 'Drawing restored.', mineTiles: 'My tiles' },
  es: { schreiben: 'Escribir', zeichnen: 'Dibujar', description: 'Dibuje o escriba con el dedo y muéstrelo a la otra persona.', surface: 'Zona de dibujo', leeren: 'Vaciar', restart: 'Empezar de nuevo', cleared: 'Nueva zona vacía. «Deshacer» recupera el dibujo.', retrieved: 'Dibujo recuperado.', mineTiles: 'Mis casillas' },
  fr: { schreiben: 'Écrire', zeichnen: 'Dessiner', description: 'Dessinez ou écrivez avec le doigt et montrez-le à votre interlocuteur.', surface: 'Zone de dessin', leeren: 'Vider', restart: 'Recommencer', cleared: 'Nouvelle zone vide. « En arrière » fait revenir le dessin.', retrieved: 'Dessin rétabli.', mineTiles: 'Mes cases' },
  it: { schreiben: 'Scrivi', zeichnen: 'Disegna', description: 'Disegni o scriva con il dito e lo mostri all’altra persona.', surface: 'Area di disegno', leeren: 'Svuota', restart: 'Ricomincia', cleared: 'Nuova area vuota. «Passo indietro» riporta il disegno.', retrieved: 'Disegno ripristinato.', mineTiles: 'Le mie caselle' },
  nl: { schreiben: 'Schrijven', zeichnen: 'Tekenen', description: 'Teken of schrijf met uw vinger en laat het de ander zien.', surface: 'Tekenvlak', leeren: 'Leegmaken', restart: 'Opnieuw beginnen', cleared: 'Nieuw leeg tekenvlak. “Ongedaan maken” haalt de tekening terug.', retrieved: 'Tekening teruggezet.', mineTiles: 'Mijn tegels' },
  pl: { schreiben: 'Pisz', zeichnen: 'Rysuj', description: 'Rysuj lub pisz palcem i pokaż to rozmówcy.', surface: 'Pole do rysowania', leeren: 'Wyczyść', restart: 'Zacznij od nowa', cleared: 'Nowe puste pole. „Cofnij” przywraca rysunek.', retrieved: 'Rysunek przywrócony.', mineTiles: 'Moje kafelki' },
  tr: { schreiben: 'Yaz', zeichnen: 'Çiz', description: 'Parmağınızla çizin ya da yazın ve karşınızdaki kişiye gösterin.', surface: 'Çizim alanı', leeren: 'Temizle', restart: 'Yeniden başla', cleared: 'Yeni boş alan. “Geri al” çizimi geri getirir.', retrieved: 'Çizim geri geldi.', mineTiles: 'Kutucuklarım' },
  uk: { schreiben: 'Написати', zeichnen: 'Малювати', description: 'Малюйте або пишіть пальцем і покажіть це співрозмовнику.', surface: 'Поле для малювання', leeren: 'Очистити', restart: 'Почати заново', cleared: 'Нове порожнє поле. «Скасувати дію» повертає малюнок.', retrieved: 'Малюнок повернуто.', mineTiles: 'Мої плитки' },
  ru: { schreiben: 'Написать', zeichnen: 'Рисовать', description: 'Рисуйте или пишите пальцем и покажите это собеседнику.', surface: 'Поле для рисования', leeren: 'Очистить', restart: 'Начать заново', cleared: 'Новое пустое поле. «Отменить» возвращает рисунок.', retrieved: 'Рисунок возвращён.', mineTiles: 'Мои плитки' },
  zh: { schreiben: '写字', zeichnen: '画画', description: '用手指画或写，然后给对方看。', surface: '画板', leeren: '清空', restart: '重新开始', cleared: '新的空白画板。“撤销”可以找回刚才的画。', retrieved: '画已找回。', mineTiles: '我的图卡' },
  pt: { schreiben: 'Escrever', zeichnen: 'Desenhar', description: 'Desenhe ou escreva com o dedo e mostre à outra pessoa.', surface: 'Área de desenho', leeren: 'Limpar', restart: 'Recomeçar', cleared: 'Nova área vazia. “Desfazer” traz o desenho de volta.', retrieved: 'Desenho restaurado.', mineTiles: 'Meus blocos' },
  sv: { schreiben: 'Skriv', zeichnen: 'Rita', description: 'Rita eller skriv med fingret och visa det för den andra personen.', surface: 'Rityta', leeren: 'Töm', restart: 'Börja om', cleared: 'Ny tom rityta. ”Ångra” tar tillbaka teckningen.', retrieved: 'Teckningen är tillbaka.', mineTiles: 'Mina rutor' },
};
