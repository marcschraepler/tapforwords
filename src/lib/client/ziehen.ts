import Sortable from 'sortablejs';

/** Ziehen und Ablegen wie in der Merkliste: gleich am Finger und mit der Maus, mit Mitscrollen am Rand. */
export function ziehbar(ul: HTMLElement, optionen: Sortable.Options): Sortable {
  return new Sortable(ul, {
    // Das native Ziehen des Browsers zeigt nur ein blasses Abbild und gibt es am Finger nicht einheitlich.
    forceFallback: true,
    fallbackTolerance: 4,
    animation: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 0 : 180,
    forceAutoScrollFallback: true,
    scrollSensitivity: 100,
    scrollSpeed: 14,
    ...optionen,
  });
}
