import { ladeOrdnung, TAFEL } from '../sprechhilfe-ordnung';
import { bildeSeiten, KACHELN_JE_SEITE } from '../sprechhilfe-tafel';
import { jeSeite } from '../sprechhilfe-kachelgroesse';
import { lies, STORAGE_KEYS } from './sprechhilfe-speicher';
import { NATIV } from '../nativ';
import { haptik } from './haptik';

/**
 * Sechs Kacheln je Seite (Marc, 05.12.2026). Weitere erreicht man durch Wischen oder über
 * „Vorherige“ und „Weitere“; Wischen allein wäre mit gelähmter Hand zu unsicher.
 * Wer die Seiten bildet, steht in `bildeSeiten`: Seite 1 bleibt, wie gespeichert, eigene Kacheln folgen vor den übrigen.
 */
export { KACHELN_JE_SEITE };
const WISCHWEG = 50;

export function kachelRaster(root: HTMLElement, signal: AbortSignal, startBlatt = 0): void {
  root.querySelectorAll<HTMLElement>('[data-sh-kacheln]').forEach((raster) => {
    const leiste = raster.parentElement?.querySelector<HTMLElement>(':scope > [data-sh-blaettern]');
    if (!leiste) return;
    const knoepfe = [...leiste.querySelectorAll<HTMLButtonElement>('[data-sh-seite]')];
    const jetzigeDichte = () => (raster.dataset.shOrdnung === TAFEL ? jeSeite(raster.dataset.shGroesse) : KACHELN_JE_SEITE);
    let je = jetzigeDichte();
    const anfang = leiste.querySelector<HTMLButtonElement>('[data-sh-anfang]');
    const stand = leiste.querySelector<HTMLElement>('[data-sh-stand]');
    // Eigene Fotos kommen erst nach dem ersten Verteilen dazu; die gewünschte Seite bleibt deshalb gemerkt.
    let wunsch = startBlatt;
    let zeigeKennung: string | undefined;
    let blatt = 0;
    let blaetter = 1;
    let davor = 0;

    const verteile = () => {
      const andereDichte = je !== jetzigeDichte();
      je = jetzigeDichte();
      const kacheln = [...raster.querySelectorAll<HTMLElement>(':scope > li')].filter((li) => !li.hasAttribute('data-sh-ausgeblendet'));
      const seiten = bildeSeiten(
        kacheln.map((li) => li.dataset.shId ?? ''),
        (k) => raster.querySelector<HTMLElement>(`:scope > li[data-sh-id="${CSS.escape(k)}"]`)?.dataset.shEigen !== undefined,
        je,
        raster.dataset.shOrdnung === TAFEL ? ladeOrdnung(lies(STORAGE_KEYS.SPRECHHILFE_ORDNUNG))[TAFEL] : undefined,
      );
      const nachId = new Map(kacheln.map((li) => [li.dataset.shId ?? '', li]));
      blaetter = Math.max(1, seiten.length);
      // Nach einem Größenwechsel zählt der Platz: Die Seite, auf der die erste gezeigte Kachel nun liegt.
      if (andereDichte) {
        let bis = 0;
        wunsch = Math.max(0, seiten.findIndex((s) => (bis += s.length) > davor));
      }
      if (zeigeKennung) {
        const idx = seiten.findIndex((s) => s.includes(zeigeKennung!));
        if (idx >= 0) {
          wunsch = idx;
          zeigeKennung = undefined;
        }
      }
      blatt = Math.min(wunsch, blaetter - 1);
      seiten.forEach((gruppe, idx) => gruppe.forEach((k) => nachId.get(k)!.toggleAttribute('data-sh-aus', blaetter > 1 && idx !== blatt)));
      davor = seiten.slice(0, blatt).flat().length;
      raster.dataset.shSeitennr = String(blatt);
      anfang?.setAttribute('aria-disabled', String(blatt === 0));
      const eine = blaetter === 1;
      leiste.hidden = eine;
      leiste.toggleAttribute('data-eine', eine);
      leiste.toggleAttribute('data-spaeter', blatt > 0);
      leiste.toggleAttribute('data-zwei', blaetter === 2);
      const hatte = knoepfe.find((k) => k === document.activeElement);
      knoepfe.forEach((k) => (k.disabled = Number(k.dataset.shSeite) < 0 ? blatt === 0 : blatt === blaetter - 1));
      // Ein Knopf, der sich selbst ausblendet, nähme den Fokus mit.
      if (hatte?.disabled || (hatte && eine))
        (eine ? raster.querySelector<HTMLElement>(':scope > li:not([data-sh-aus]) .sh-kachel') : knoepfe.find((k) => !k.disabled))?.focus();
      const standText = (n: number) => (stand?.dataset.vorlage ?? '{n} / {max}').replace('{n}', String(n)).replace('{max}', String(blaetter));
      const text = standText(blatt + 1);
      if (stand) {
        stand.textContent = text;
        stand.dataset.breitester = standText(blaetter);
      }
      leiste.querySelectorAll('[data-sh-stand-knopf]').forEach((s) => (s.textContent = text));
      root.dispatchEvent(new Event('sh-seite-gezeigt'));
    };
    const blaettere = (schritt: number) => {
      const naechstes = Math.max(0, Math.min(blaetter - 1, blatt + schritt));
      if (naechstes !== blatt) haptik('leicht');
      wunsch = naechstes;
      verteile();
    };

    knoepfe.forEach((k) => k.addEventListener('click', () => blaettere(Number(k.dataset.shSeite)), { signal }));
    const zumAnfang = () => {
      if (blatt === 0) return;
      haptik('leicht');
      wunsch = 0;
      verteile();
    };
    anfang?.addEventListener('click', zumAnfang, { signal });
    // Zusätzliche Abkürzung für Zeiger; Tastatur und Vorlesen nutzen das Haus, deshalb bleibt der Titel eine Überschrift.
    if (raster.dataset.shOrdnung === TAFEL)
      root.querySelector('.sh-titel')?.addEventListener('click', () => root.dataset.shModus !== 'anordnen' && zumAnfang(), { signal });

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
        // In der App ist Zoomen erlaubt; vergrößert verschiebt der Finger den Ausschnitt statt zu blättern.
        if (NATIV && (window.visualViewport?.scale ?? 1) > 1) return;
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
    waechter.observe(raster, { childList: true, attributes: true, attributeFilter: ['data-sh-ausgeblendet'], subtree: true });
    root.addEventListener('sh-groesse', verteile, { signal });
    root.addEventListener(
      'sh-zeige-kachel',
      (e) => {
        zeigeKennung = (e as CustomEvent<string>).detail;
        verteile();
      },
      { signal },
    );
    signal.addEventListener('abort', () => waechter.disconnect());
    verteile();
  });
}
