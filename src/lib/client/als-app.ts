/** Vom Startbildschirm geöffnet (eigenes Fenster statt Browser-Tab). */
export const alsApp = (): boolean =>
  window.matchMedia?.('(display-mode: standalone)').matches === true || (navigator as Navigator & { standalone?: boolean }).standalone === true;
