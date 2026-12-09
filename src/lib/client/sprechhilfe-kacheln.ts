import { haptik } from './haptik';

/**
 * Sechs Kacheln je Seite (Marc, 05.12.2026). Weitere erreicht man durch Wischen oder über
 * „Vorherige“ und „Weitere“; Wischen allein wäre mit gelähmter Hand zu unsicher.
 */
export const KACHELN_JE_SEITE = 6;
const WISCHWEG = 50;

export function kachelRaster(root: HTMLElement, signal: AbortSignal, startBlatt = 0): void {
  root.querySelectorAll<HTMLElement>('[data-sh-kacheln]').forEach((raster) => {
    const leiste = raster.parentElement?.querySelector<HTMLElement>(':scope > [data-sh-blaettern]');
    if (!leiste) return;
    const knoepfe = [...leiste.querySelectorAll<HTMLButtonElement>('[data-sh-seite]')];
    const stand = leiste.querySelector<HTMLElement>('[data-sh-stand]');
    const modus = raster.closest<HTMLElement>('[data-sh-ordnen-box]');
    // Eigene Fotos kommen erst nach dem ersten Verteilen dazu; die gewünschte Seite bleibt deshalb gemerkt.
    let wunsch = startBlatt;
    let blatt = 0;
    let blaetter = 1;

    const verteile = () => {
      const bearbeiten = modus?.dataset.bearbeiten === 'true';
      const kacheln = [...raster.querySelectorAll<HTMLElement>('li')].filter((li) => bearbeiten || !li.hasAttribute('data-sh-ausgeblendet'));
      blaetter = bearbeiten ? 1 : Math.max(1, Math.ceil(kacheln.length / KACHELN_JE_SEITE));
      blatt = Math.min(wunsch, blaetter - 1);
      raster.dataset.shSeitennr = String(blatt);
      kacheln.forEach((li, i) => li.toggleAttribute('data-sh-aus', blaetter > 1 && Math.floor(i / KACHELN_JE_SEITE) !== blatt));
      leiste.hidden = blaetter === 1;
      leiste.toggleAttribute('data-zwei', blaetter === 2);
      knoepfe.forEach((k) => (k.disabled = Number(k.dataset.shSeite) < 0 ? blatt === 0 : blatt === blaetter - 1));
      const text = (stand?.dataset.vorlage ?? '{n} / {max}').replace('{n}', String(blatt + 1)).replace('{max}', String(blaetter));
      if (stand) stand.textContent = text;
      leiste.querySelectorAll('[data-sh-stand-knopf]').forEach((s) => (s.textContent = text));
    };
    const blaettere = (schritt: number) => {
      const naechstes = Math.max(0, Math.min(blaetter - 1, blatt + schritt));
      if (naechstes !== blatt) haptik('leicht');
      wunsch = naechstes;
      verteile();
    };

    knoepfe.forEach((k) => k.addEventListener('click', () => blaettere(Number(k.dataset.shSeite)), { signal }));

    let start: { x: number; y: number } | null = null;
    let gewischt = false;
    raster.addEventListener(
      'pointerdown',
      (e) => {
        start = { x: e.clientX, y: e.clientY };
        gewischt = false;
      },
      { signal },
    );
    raster.addEventListener(
      'pointerup',
      (e) => {
        if (!start || blaetter === 1) return;
        const x = e.clientX - start.x;
        gewischt = Math.abs(x) > WISCHWEG && Math.abs(x) > Math.abs(e.clientY - start.y);
        if (gewischt) blaettere(x < 0 ? 1 : -1);
        start = null;
      },
      { signal },
    );
    // Ein Wischen darf nicht zugleich die Kachel darunter auslösen.
    raster.addEventListener(
      'click',
      (e) => {
        if (!gewischt) return;
        gewischt = false;
        e.preventDefault();
        e.stopPropagation();
      },
      { capture: true, signal },
    );

    const waechter = new MutationObserver(verteile);
    waechter.observe(raster, { childList: true, subtree: true });
    if (modus) waechter.observe(modus, { attributes: true, attributeFilter: ['data-bearbeiten'] });
    signal.addEventListener('abort', () => waechter.disconnect());
    verteile();
  });
}
