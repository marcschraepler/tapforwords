export type PartResult = 'geteilt' | 'abgebrochen' | 'fehler';

export function canShareText(): boolean {
  if (typeof navigator.share !== 'function') return false;
  return typeof navigator.canShare !== 'function' || navigator.canShare({ text: 'a' });
}

/** Call without a preceding `await`: sharing needs the immediate tap. */
export async function partsText(text: string): Promise<PartResult> {
  try {
    await navigator.share({ text });
    return 'geteilt';
  } catch (e) {
    return (e as { name?: string } | null)?.name === 'AbortError' ? 'abgebrochen' : 'fehler';
  }
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const field = Object.assign(document.createElement('textarea'), { value: text, readOnly: true });
    field.style.position = 'fixed';
    field.style.opacity = '0';
    document.body.append(field);
    field.select();
    try {
      return document.execCommand('copy');
    } catch {
      return false;
    } finally {
      field.remove();
    }
  }
}
