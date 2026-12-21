/** Single choice: check mark via `aria-checked`, one tab stop per group, arrow keys select. */
export function mark(buttons: HTMLElement[], chosen: (k: HTMLElement) => boolean): void {
  const active = buttons.find(chosen);
  buttons.forEach((k, i) => {
    k.setAttribute('aria-checked', String(k === active));
    k.tabIndex = k === active || (!active && i === 0) ? 0 : -1;
  });
}

export function arrowChoice(root: HTMLElement, signal: AbortSignal): void {
  root.addEventListener(
    'keydown',
    (e) => {
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      const button = (e.target as HTMLElement).closest<HTMLElement>('[role="radio"]');
      const group = button?.closest('[role="radiogroup"]');
      if (!step || !button || !group) return;
      e.preventDefault();
      const all = [...group.querySelectorAll<HTMLElement>('[role="radio"]')];
      const updated = all[(all.indexOf(button) + step + all.length) % all.length];
      updated.focus();
      updated.click();
    },
    { signal },
  );
}

/** The settings show on the right what currently applies; the static HTML does not know the storage. */
export function settingsValues(root: HTMLElement, stored: () => string): void {
  root.querySelectorAll<HTMLElement>('[data-app-value]').forEach((el) => {
    const values = JSON.parse(el.dataset.values ?? '{}') as Record<string, string>;
    el.textContent = values[stored()] ?? '';
  });
}
