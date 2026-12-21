/** Opened from the home screen (own window instead of browser tab). */
export const alsApp = (): boolean =>
  window.matchMedia?.('(display-mode: standalone)').matches === true || (navigator as Navigator & { standalone?: boolean }).standalone === true;
