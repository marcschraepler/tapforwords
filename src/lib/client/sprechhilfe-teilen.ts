export type TeilErgebnis = 'geteilt' | 'abgebrochen' | 'fehler';

export function kannTextTeilen(): boolean {
  if (typeof navigator.share !== 'function') return false;
  return typeof navigator.canShare !== 'function' || navigator.canShare({ text: 'a' });
}

/** Ohne vorheriges `await` aufrufen: Teilen braucht den unmittelbaren Tipp. */
export async function teileText(text: string): Promise<TeilErgebnis> {
  try {
    await navigator.share({ text });
    return 'geteilt';
  } catch (e) {
    return (e as { name?: string } | null)?.name === 'AbortError' ? 'abgebrochen' : 'fehler';
  }
}

export async function kopiereText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const feld = Object.assign(document.createElement('textarea'), { value: text, readOnly: true });
    feld.style.position = 'fixed';
    feld.style.opacity = '0';
    document.body.append(feld);
    feld.select();
    try {
      return document.execCommand('copy');
    } catch {
      return false;
    } finally {
      feld.remove();
    }
  }
}
