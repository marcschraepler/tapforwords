/** 17 px ist die Standardgröße des Textstils; mehr als das Doppelte verlangt Apple nicht, kleiner wird nichts. */
export const schriftfaktor = (bodyPx: number): number => Math.round(Math.min(2, Math.max(1, bodyPx / 17 || 1)) * 100);

/** Die Schriftgröße des iPhones gilt nur für Textstile; an einem davon lässt sie sich ablesen. */
export function iosSchriftPx(): number {
  const wurzel = document.documentElement;
  wurzel.style.fontSize = '';
  const vorher = wurzel.style.font;
  wurzel.style.font = '-apple-system-body';
  const groesse = parseFloat(getComputedStyle(wurzel).fontSize);
  wurzel.style.font = vorher;
  return groesse;
}

/** Android vergrößert von sich aus nur die Schrift, nicht die Maße; `MainActivity` schaltet das ab und nennt den Faktor. */
export const androidSchriftPx = (): number => 17 * ((window as Window & { TfwSchrift?: { faktor(): number } }).TfwSchrift?.faktor() ?? 1);

/** Skaliert alle rem-Werte der App mit der Schriftgröße des Systems. */
export function folgeSchriftgroesse(liesPx: () => number): void {
  const stelle = () => {
    const faktor = schriftfaktor(liesPx());
    const wurzel = document.documentElement;
    wurzel.style.fontSize = `${faktor}%`;
    // `em` in Media Queries merkt davon nichts; die Layouts für sehr große Schrift hängen deshalb an dieser Klasse.
    wurzel.classList.toggle('sh-grosse-schrift', faktor >= 150);
  };
  stelle();
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && stelle());
  // Android meldet eine neue Schriftgröße aus `MainActivity`, ohne die Seite neu zu laden.
  document.addEventListener('tfw:schrift', stelle);
  // Beim Seitenwechsel ersetzt Astro die Attribute von <html>.
  document.addEventListener('astro:after-swap', stelle);
}
