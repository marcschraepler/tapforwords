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
  leeren: string;
  /** Announced after “Leeren”. */
  cleared: string;
  /** Announced after “Rückgängig” when a cleared drawing comes back. */
  retrieved: string;
  /** Entry in the settings, opens tile management. */
  mineTiles: string;
}

export const DRAW_TEXTS: Record<Language, DrawTexts> = {
  de: { schreiben: 'Schreiben', zeichnen: 'Zeichnen', description: 'Mit dem Finger zeichnen oder schreiben und es dem Gegenüber zeigen.', surface: 'Zeichenfläche', leeren: 'Leeren', cleared: 'Zeichenfläche geleert. „Rückgängig“ holt die Zeichnung zurück.', retrieved: 'Zeichnung wiederhergestellt.', mineTiles: 'Meine Kacheln' },
  en: { schreiben: 'Write', zeichnen: 'Draw', description: 'Draw or write with your finger and show it to the other person.', surface: 'Drawing area', leeren: 'Clear', cleared: 'Drawing area cleared. “Undo” brings the drawing back.', retrieved: 'Drawing restored.', mineTiles: 'My tiles' },
  es: { schreiben: 'Escribir', zeichnen: 'Dibujar', description: 'Dibuje o escriba con el dedo y muéstrelo a la otra persona.', surface: 'Zona de dibujo', leeren: 'Vaciar', cleared: 'Zona de dibujo vaciada. «Deshacer» recupera el dibujo.', retrieved: 'Dibujo recuperado.', mineTiles: 'Mis casillas' },
  fr: { schreiben: 'Écrire', zeichnen: 'Dessiner', description: 'Dessinez ou écrivez avec le doigt et montrez-le à votre interlocuteur.', surface: 'Zone de dessin', leeren: 'Vider', cleared: 'Zone de dessin vidée. « Annuler » fait revenir le dessin.', retrieved: 'Dessin rétabli.', mineTiles: 'Mes cases' },
  it: { schreiben: 'Scrivi', zeichnen: 'Disegna', description: 'Disegni o scriva con il dito e lo mostri all’altra persona.', surface: 'Area di disegno', leeren: 'Svuota', cleared: 'Area di disegno svuotata. «Annulla» riporta il disegno.', retrieved: 'Disegno ripristinato.', mineTiles: 'Le mie caselle' },
  nl: { schreiben: 'Schrijven', zeichnen: 'Tekenen', description: 'Teken of schrijf met uw vinger en laat het de ander zien.', surface: 'Tekenvlak', leeren: 'Leegmaken', cleared: 'Tekenvlak leeggemaakt. “Ongedaan maken” haalt de tekening terug.', retrieved: 'Tekening teruggezet.', mineTiles: 'Mijn tegels' },
  pl: { schreiben: 'Pisz', zeichnen: 'Rysuj', description: 'Rysuj lub pisz palcem i pokaż to rozmówcy.', surface: 'Pole do rysowania', leeren: 'Wyczyść', cleared: 'Pole do rysowania wyczyszczone. „Cofnij” przywraca rysunek.', retrieved: 'Rysunek przywrócony.', mineTiles: 'Moje kafelki' },
  pt: { schreiben: 'Escrever', zeichnen: 'Desenhar', description: 'Desenhe ou escreva com o dedo e mostre à outra pessoa.', surface: 'Área de desenho', leeren: 'Limpar', cleared: 'Área de desenho limpa. “Desfazer” traz o desenho de volta.', retrieved: 'Desenho restaurado.', mineTiles: 'Meus blocos' },
  sv: { schreiben: 'Skriv', zeichnen: 'Rita', description: 'Rita eller skriv med fingret och visa det för den andra personen.', surface: 'Rityta', leeren: 'Töm', cleared: 'Rityta tömd. ”Ångra” tar tillbaka teckningen.', retrieved: 'Teckningen är tillbaka.', mineTiles: 'Mina rutor' },
};
