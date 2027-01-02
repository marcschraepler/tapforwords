/**
 * “Try it” in the header of the website. From another page the link simply leads to the app. Beside the app itself it moves
 * the focus there and shows it with a ring around the phone frame, otherwise the click would seem to do nothing. No tile gets
 * the focus: a second press of Enter would make it speak.
 */
export function tryApp(link: HTMLAnchorElement | null, signal: AbortSignal): void {
  link?.addEventListener(
    'click',
    (e) => {
      const root = document.querySelector<HTMLElement>('[data-app-root]');
      // While the tiles are being arranged the link leads back to the board.
      if (!root?.querySelector('[data-app-start]') || location.hash || root.dataset.appMode === 'anordnen') return;
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      focusApp(root, signal);
    },
    { signal },
  );
}

function focusApp(root: HTMLElement, signal: AbortSignal): void {
  const added = { tabindex: '-1', role: 'group', 'aria-label': root.querySelector('h1')?.textContent?.trim() ?? '', 'data-app-focused': '' };
  for (const [name, value] of Object.entries(added)) root.setAttribute(name, value);
  // Only for this moment: a frame that stays focusable would take the focus with every tap between the tiles.
  const clear = () => Object.keys(added).forEach((name) => root.removeAttribute(name));
  root.addEventListener('blur', clear, { once: true, signal });
  root.addEventListener('pointerdown', clear, { once: true, signal });
  window.scrollTo({ top: 0, behavior: 'instant' });
  root.focus({ preventScroll: true });
}
