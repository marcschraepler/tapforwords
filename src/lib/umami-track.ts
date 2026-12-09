/** Typisierte Umami-Hilfsfunktion (Skript lädt `window.umami` lazy). */
type UmamiLike = {
  track: (event: string, data?: Record<string, unknown>) => void;
};

export function trackUmami(event: string, data?: Record<string, unknown>): void {
  const u = (globalThis as typeof globalThis & { umami?: UmamiLike }).umami;
  u?.track(event, data);
}
