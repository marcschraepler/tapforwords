const PATH = /^\/app(\/(?:(?:de|fr|it|sv|es|pt|nl|pl|tr|uk|ru|zh)\/)?write\/)$/;

/** Only the word search return link leads into the app. The writing page checks the word itself (`readWordReturnLink`). */
export function backTarget(address: string): string | null {
  let url: URL;
  try {
    url = new URL(address);
  } catch {
    return null;
  }
  const path = PATH.exec(url.pathname)?.[1];
  if (url.origin !== 'https://tapforwords.app' || !path || !url.hash.startsWith('#wort=') || url.hash.length > 400) return null;
  return path + url.hash;
}
