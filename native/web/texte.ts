/** Meldungen, die nur die App braucht; in der Sprache der Seite. */
const TEXTE = {
  de: { dateiFehler: 'Die Datei konnte nicht gespeichert werden.', druckFehler: 'Drucken ist gerade nicht möglich.' },
  en: { dateiFehler: 'The file could not be saved.', druckFehler: 'Printing is not possible right now.' },
  fr: { dateiFehler: 'Le fichier n’a pas pu être enregistré.', druckFehler: 'L’impression n’est pas possible pour le moment.' },
  it: { dateiFehler: 'Non è stato possibile salvare il file.', druckFehler: 'Al momento non è possibile stampare.' },
  sv: { dateiFehler: 'Filen kunde inte sparas.', druckFehler: 'Det går inte att skriva ut just nu.' },
  es: { dateiFehler: 'No se pudo guardar el archivo.', druckFehler: 'Ahora no es posible imprimir.' },
  pt: { dateiFehler: 'Não foi possível salvar o arquivo.', druckFehler: 'Não é possível imprimir agora.' },
  nl: { dateiFehler: 'Het bestand kon niet worden opgeslagen.', druckFehler: 'Afdrukken is nu niet mogelijk.' },
  pl: { dateiFehler: 'Nie udało się zapisać pliku.', druckFehler: 'Drukowanie nie jest teraz możliwe.' },
} as const;

export function text(schluessel: keyof (typeof TEXTE)['de']): string {
  const sprache = document.documentElement.lang.slice(0, 2);
  return (TEXTE[sprache as keyof typeof TEXTE] ?? TEXTE.en)[schluessel];
}
