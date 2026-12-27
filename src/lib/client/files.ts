/** On the iPhone a download lands in “Dateien”, not in Photos; the share menu offers both. */
export const iphone = (): boolean =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) || (!/Android/i.test(navigator.userAgent) && navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/** Native app (Android): there native/web/bridge.ts does the sharing. */
export const inApp = (): boolean => 'Capacitor' in globalThis;

/** `share`: whether the share menu is wanted; by default only where a download would be lost. `false` if the person cancelled the share menu: then report nothing as saved. */
export async function partsOrLoad(file: File, share = iphone() || inApp(), menu = false): Promise<false | 'shared' | 'saved'> {
  if (share && navigator.canShare?.({ files: [file] })) {
    try {
      // The Android app shares only when told so, otherwise it opens its dialog for saving (native/web/bridge.ts).
      await navigator.share({ files: [file], ...(menu && inApp() && !iphone() && { title: file.name }) });
      return 'shared';
    } catch (e) {
      // InvalidStateError: a share menu is still open, a second tap must not start a download.
      if (['AbortError', 'InvalidStateError'].includes((e as DOMException).name)) return false;
      // In the app the download link leads the same way and would fake a success.
      if (inApp()) throw e;
    }
  }
  const url = URL.createObjectURL(file);
  const a = Object.assign(document.createElement('a'), { href: url, download: file.name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return 'saved';
}

/** Longer than the slowest picture or PDF takes; after that something is missing, and waiting on without a word helps nobody. */
const LIMIT_MS = 12_000;

export const inTime = <T>(file: Promise<T>): Promise<T> =>
  Promise.race([file, new Promise<never>((_, fail) => setTimeout(() => fail(new Error('too slow')), LIMIT_MS))]);

export const asDataUrl = (image: Blob): Promise<string> =>
  new Promise((ok, error) => {
    const reader = new FileReader();
    reader.onload = () => ok(String(reader.result));
    reader.onerror = () => error(reader.error);
    reader.readAsDataURL(image);
  });

/** Without fetch(): data: URLs are not allowed in connect-src. */
export function asBlob(dataUrl: string): Blob {
  const [head, data] = dataUrl.split(',');
  const raw = atob(data);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return new Blob([bytes], { type: head.slice(5, head.indexOf(';')) });
}
