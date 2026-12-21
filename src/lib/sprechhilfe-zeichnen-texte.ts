/**
 * Texts of the lower communication bar (writing, drawing, settings), the drawing area and tile management.
 * “Rückgängig” is the existing word of the app (`meineseite.rueckgaengig`); only what is new is listed here.
 */
import type { Sprache } from './sprechhilfe-basen';

export interface ZeichnenTexte {
  /** Short label at the bottom, opens the existing text editor. */
  schreiben: string;
  /** Label at the bottom and page title. */
  zeichnen: string;
  description: string;
  /** Name of the area for screen readers. */
  flaeche: string;
  leeren: string;
  /** Announced after “Leeren”. */
  geleert: string;
  /** Announced after “Rückgängig” when a cleared drawing comes back. */
  zurueckgeholt: string;
  /** Entry in the settings, opens tile management. */
  meineKacheln: string;
}

export const ZEICHNEN_TEXTE: Record<Sprache, ZeichnenTexte> = {
  de: { schreiben: 'Schreiben', zeichnen: 'Zeichnen', description: 'Mit dem Finger zeichnen oder schreiben und es dem Gegenüber zeigen.', flaeche: 'Zeichenfläche', leeren: 'Leeren', geleert: 'Zeichenfläche geleert. „Rückgängig“ holt die Zeichnung zurück.', zurueckgeholt: 'Zeichnung wiederhergestellt.', meineKacheln: 'Meine Kacheln' },
  en: { schreiben: 'Write', zeichnen: 'Draw', description: 'Draw or write with your finger and show it to the other person.', flaeche: 'Drawing area', leeren: 'Clear', geleert: 'Drawing area cleared. “Undo” brings the drawing back.', zurueckgeholt: 'Drawing restored.', meineKacheln: 'My tiles' },
  es: { schreiben: 'Escribir', zeichnen: 'Dibujar', description: 'Dibuje o escriba con el dedo y muéstrelo a la otra persona.', flaeche: 'Zona de dibujo', leeren: 'Vaciar', geleert: 'Zona de dibujo vaciada. «Deshacer» recupera el dibujo.', zurueckgeholt: 'Dibujo recuperado.', meineKacheln: 'Mis casillas' },
  fr: { schreiben: 'Écrire', zeichnen: 'Dessiner', description: 'Dessinez ou écrivez avec le doigt et montrez-le à votre interlocuteur.', flaeche: 'Zone de dessin', leeren: 'Vider', geleert: 'Zone de dessin vidée. « Annuler » fait revenir le dessin.', zurueckgeholt: 'Dessin rétabli.', meineKacheln: 'Mes cases' },
  it: { schreiben: 'Scrivi', zeichnen: 'Disegna', description: 'Disegni o scriva con il dito e lo mostri all’altra persona.', flaeche: 'Area di disegno', leeren: 'Svuota', geleert: 'Area di disegno svuotata. «Annulla» riporta il disegno.', zurueckgeholt: 'Disegno ripristinato.', meineKacheln: 'Le mie caselle' },
  nl: { schreiben: 'Schrijven', zeichnen: 'Tekenen', description: 'Teken of schrijf met uw vinger en laat het de ander zien.', flaeche: 'Tekenvlak', leeren: 'Leegmaken', geleert: 'Tekenvlak leeggemaakt. “Ongedaan maken” haalt de tekening terug.', zurueckgeholt: 'Tekening teruggezet.', meineKacheln: 'Mijn tegels' },
  pl: { schreiben: 'Pisz', zeichnen: 'Rysuj', description: 'Rysuj lub pisz palcem i pokaż to rozmówcy.', flaeche: 'Pole do rysowania', leeren: 'Wyczyść', geleert: 'Pole do rysowania wyczyszczone. „Cofnij” przywraca rysunek.', zurueckgeholt: 'Rysunek przywrócony.', meineKacheln: 'Moje kafelki' },
  pt: { schreiben: 'Escrever', zeichnen: 'Desenhar', description: 'Desenhe ou escreva com o dedo e mostre à outra pessoa.', flaeche: 'Área de desenho', leeren: 'Limpar', geleert: 'Área de desenho limpa. “Desfazer” traz o desenho de volta.', zurueckgeholt: 'Desenho restaurado.', meineKacheln: 'Meus blocos' },
  sv: { schreiben: 'Skriv', zeichnen: 'Rita', description: 'Rita eller skriv med fingret och visa det för den andra personen.', flaeche: 'Rityta', leeren: 'Töm', geleert: 'Rityta tömd. ”Ångra” tar tillbaka teckningen.', zurueckgeholt: 'Teckningen är tillbaka.', meineKacheln: 'Mina rutor' },
};
