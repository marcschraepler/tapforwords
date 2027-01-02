/** The dialog of the introduction on the board listens to this (client/first-use.ts). */
export const TRY_EVENT = 'app-try';

let asked = false;

/**
 * “Try it” in the header of the website is the way in on purpose. On the computer only this opens the introduction; who just
 * looks at the website is left alone. The page router keeps this module, so the board still knows it after the page change.
 */
export function tryApp(link: HTMLAnchorElement | null, signal: AbortSignal): void {
  link?.addEventListener(
    'click',
    (e) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (!document.querySelector('[data-app-firstuse]')?.hasAttribute('data-app-firstvisit')) {
        asked = true;
        return;
      }
      e.preventDefault();
      document.dispatchEvent(new CustomEvent(TRY_EVENT));
    },
    { signal },
  );
}

/** Whether “Try it” led to this page; answers once. */
export function triedApp(): boolean {
  const was = asked;
  asked = false;
  return was;
}
