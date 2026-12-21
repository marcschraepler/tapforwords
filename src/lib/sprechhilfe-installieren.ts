/**
 * Which way onto the home screen suits this device. iPhones have no
 * install prompt; in-app browsers of other apps (Instagram, Facebook)
 * do not offer “Zum Home-Bildschirm” at all. The WhatsApp browser on the iPhone
 * identifies itself like Safari, so the iPhone path names Safari as a way out.
 */
export type InstallWeg = 'knopf' | 'iphone' | 'android' | 'app' | 'computer';

const ANDERE_APP = /FBAN|FBAV|FB_IAB|Instagram|LinkedInApp|Snapchat|\bLine\/|MicroMessenger|; wv\)/i;

export function installWeg(ua: string, o: { alsApp: boolean; angebot: boolean; touchMac?: boolean }): InstallWeg | null {
  if (o.alsApp) return null;
  if (o.angebot) return 'knopf';
  const android = /Android/i.test(ua);
  // iPads identify themselves as Mac; Android devices with a desktop identifier never do.
  const ios = /iPhone|iPad|iPod/.test(ua) || (Boolean(o.touchMac) && !android);
  if (ANDERE_APP.test(ua)) return ios || android ? 'app' : 'computer';
  if (android) return 'android';
  if (ios) return 'iphone';
  return 'computer';
}

/** Where to download further voices on this device; unknown means: show all ways. */
export type StimmenGeraet = 'iphone' | 'android' | 'mac' | 'windows';

export function stimmenGeraet(ua: string, touchMac = false): StimmenGeraet | null {
  if (/Android/i.test(ua)) return 'android';
  if (/iPhone|iPad|iPod/.test(ua) || touchMac) return 'iphone';
  if (/Macintosh|Mac OS X/.test(ua)) return 'mac';
  if (/Windows/.test(ua)) return 'windows';
  return null;
}
