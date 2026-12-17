/** 17 px ist die Standardgröße des Textstils; mehr als das Doppelte verlangt Apple nicht, kleiner wird nichts. */
export const schriftfaktor = (bodyPx: number): number => Math.round(Math.min(2, Math.max(1, bodyPx / 17 || 1)) * 100);

/** Die Schriftgröße des iPhones gilt nur für Textstile; der Faktor daraus skaliert alle rem-Werte der App. */
export function folgeSchriftgroesse(): void {
  const stelle = () => {
    const wurzel = document.documentElement;
    wurzel.style.fontSize = '';
    const vorher = wurzel.style.font;
    wurzel.style.font = '-apple-system-body';
    const groesse = parseFloat(getComputedStyle(wurzel).fontSize);
    wurzel.style.font = vorher;
    const faktor = schriftfaktor(groesse);
    wurzel.style.fontSize = `${faktor}%`;
    // `em` in Media Queries merkt davon nichts; die Layouts für sehr große Schrift hängen deshalb an dieser Klasse.
    wurzel.classList.toggle('sh-grosse-schrift', faktor >= 150);
  };
  stelle();
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && stelle());
  // Beim Seitenwechsel ersetzt Astro die Attribute von <html>.
  document.addEventListener('astro:after-swap', stelle);
}
