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

/** “Recommend”: passes on the public address in `data-app-recommend`, nothing else. Without a share menu the text is copied, and shown if that fails too. */
export function recommending(root: HTMLElement, signal: AbortSignal): void {
  const button = root.querySelector<HTMLButtonElement>('[data-app-recommend]');
  const status = root.querySelector<HTMLElement>('[data-app-recommend-status]');
  button?.addEventListener(
    'click',
    async () => {
      const text = button.dataset.appRecommend!;
      if (status) status.textContent = '';
      if (canShareText() && (await partsText(text)) !== 'fehler') return;
      const copied = await copyText(text);
      if (status) status.textContent = copied ? (status.dataset.copied ?? '') : text;
    },
    { signal },
  );
}
