/** Single choice: check mark via `aria-checked`, one tab stop per group, arrow keys select. */
export function markiere(knoepfe: HTMLElement[], gewaehlt: (k: HTMLElement) => boolean): void {
  const aktiv = knoepfe.find(gewaehlt);
  knoepfe.forEach((k, i) => {
    k.setAttribute('aria-checked', String(k === aktiv));
    k.tabIndex = k === aktiv || (!aktiv && i === 0) ? 0 : -1;
  });
}

export function pfeilWahl(root: HTMLElement, signal: AbortSignal): void {
  root.addEventListener(
    'keydown',
    (e) => {
      const schritt = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      const knopf = (e.target as HTMLElement).closest<HTMLElement>('[role="radio"]');
      const gruppe = knopf?.closest('[role="radiogroup"]');
      if (!schritt || !knopf || !gruppe) return;
      e.preventDefault();
      const alle = [...gruppe.querySelectorAll<HTMLElement>('[role="radio"]')];
      const neu = alle[(alle.indexOf(knopf) + schritt + alle.length) % alle.length];
      neu.focus();
      neu.click();
    },
    { signal },
  );
}

/** The settings show on the right what currently applies; the static HTML does not know the storage. */
export function einstellungsWerte(root: HTMLElement, gespeichert: () => string): void {
  root.querySelectorAll<HTMLElement>('[data-sh-wert]').forEach((el) => {
    const werte = JSON.parse(el.dataset.werte ?? '{}') as Record<string, string>;
    el.textContent = werte[gespeichert()] ?? '';
  });
}
