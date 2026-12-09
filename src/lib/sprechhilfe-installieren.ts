/**
 * Welcher Weg auf den Startbildschirm passt zu diesem Gerät. iPhones kennen keine
 * Installationsabfrage; eingebaute Browser anderer Apps (Instagram, Facebook)
 * bieten „Zum Home-Bildschirm“ gar nicht an. Der WhatsApp-Browser auf dem iPhone
 * meldet sich wie Safari, deshalb nennt der iPhone-Weg Safari als Ausweg.
 */
export type InstallWeg = 'knopf' | 'iphone' | 'android' | 'app' | 'computer';

const ANDERE_APP = /FBAN|FBAV|FB_IAB|Instagram|LinkedInApp|Snapchat|\bLine\/|MicroMessenger|; wv\)/i;

export function installWeg(ua: string, o: { alsApp: boolean; angebot: boolean; touchMac?: boolean }): InstallWeg | null {
  if (o.alsApp) return null;
  if (o.angebot) return 'knopf';
  const android = /Android/i.test(ua);
  // iPads melden sich als Mac; Android-Geräte mit Desktop-Kennung nie.
  const ios = /iPhone|iPad|iPod/.test(ua) || (Boolean(o.touchMac) && !android);
  if (ANDERE_APP.test(ua)) return ios || android ? 'app' : 'computer';
  if (android) return 'android';
  if (ios) return 'iphone';
  return 'computer';
}

/** Wo man auf diesem Gerät weitere Stimmen lädt; unbekannt heißt: alle Wege zeigen. */
export type StimmenGeraet = 'iphone' | 'android' | 'mac' | 'windows';

export function stimmenGeraet(ua: string, touchMac = false): StimmenGeraet | null {
  if (/Android/i.test(ua)) return 'android';
  if (/iPhone|iPad|iPod/.test(ua) || touchMac) return 'iphone';
  if (/Macintosh|Mac OS X/.test(ua)) return 'mac';
  if (/Windows/.test(ua)) return 'windows';
  return null;
}
