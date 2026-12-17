const PFAD = /^\/app(\/(?:(?:de|fr|it|sv|es|pt|nl|pl)\/)?write\/)$/;

/** Nur der Rücklink der Wortsuche führt in die App. Das Wort selbst prüft die Schreibseite (`leseWortRuecklink`). */
export function rueckZiel(adresse: string): string | null {
  let url: URL;
  try {
    url = new URL(adresse);
  } catch {
    return null;
  }
  const pfad = PFAD.exec(url.pathname)?.[1];
  if (url.origin !== 'https://tapforwords.app' || !pfad || !url.hash.startsWith('#wort=') || url.hash.length > 400) return null;
  return pfad + url.hash;
}
