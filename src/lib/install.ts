/**
 * Which way onto the home screen suits this device. iPhones have no
 * install prompt; in-app browsers of other apps (Instagram, Facebook)
 * do not offer “Zum Home-Bildschirm” at all. The WhatsApp browser on the iPhone
 * identifies itself like Safari, so the iPhone path names Safari as a way out.
 */
export type InstallRoute = 'knopf' | 'iphone' | 'android' | 'app' | 'computer';

const OTHER_APP = /FBAN|FBAV|FB_IAB|Instagram|LinkedInApp|Snapchat|\bLine\/|MicroMessenger|; wv\)/i;

export function installRoute(ua: string, o: { asApp: boolean; offer: boolean; touchMac?: boolean }): InstallRoute | null {
  if (o.asApp) return null;
  if (o.offer) return 'knopf';
  const android = /Android/i.test(ua);
  // iPads identify themselves as Mac; Android devices with a desktop identifier never do.
  const ios = /iPhone|iPad|iPod/.test(ua) || (Boolean(o.touchMac) && !android);
  if (OTHER_APP.test(ua)) return ios || android ? 'app' : 'computer';
  if (android) return 'android';
  if (ios) return 'iphone';
  return 'computer';
}

/** Where to download further voices on this device; unknown means: show all ways. */
export type VoicesDevice = 'iphone' | 'android' | 'mac' | 'windows';

export function voicesDevice(ua: string, touchMac = false): VoicesDevice | null {
  if (/Android/i.test(ua)) return 'android';
  if (/iPhone|iPad|iPod/.test(ua) || touchMac) return 'iphone';
  if (/Macintosh|Mac OS X/.test(ua)) return 'mac';
  if (/Windows/.test(ua)) return 'windows';
  return null;
}

/**
 * Browser tabs whose engine deletes website data of its own accord. On iPhone and iPad every browser is built on WebKit,
 * on the Mac only Safari; `touch` also decides whether there is a home screen that is exempt from it.
 */
export function deletesUnusedData(ua: string, touchMac = false): 'touch' | 'mac' | null {
  const device = voicesDevice(ua, touchMac);
  if (device === 'iphone') return 'touch';
  return device === 'mac' && /Safari\//.test(ua) && !/Chrome|Chromium|CriOS|Edg|Firefox/.test(ua) ? 'mac' : null;
}
