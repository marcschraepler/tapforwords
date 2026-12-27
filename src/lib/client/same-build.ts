import { hasUnsavedDraft } from './drawing-draft';
import { runningRelease } from './update';

type Preparation = Event & { loader: () => Promise<void>; newDocument: Document; navigationType: string; to: URL };

const buildOf = (page: Document) => page.querySelector<HTMLMetaElement>('meta[name="app-build"]')?.content;

/** The page as the worker stored it, if that is still the build running here. */
async function storedPage(path: string, build: string): Promise<Document | null> {
  try {
    const stored = await caches.match(path);
    const page = stored && new DOMParser().parseFromString(await stored.text(), 'text/html');
    if (!page || buildOf(page) !== build) return null;
    page.querySelectorAll('noscript').forEach((e) => e.remove());
    // The router has waited for the styles of the other page only.
    await Promise.all([...page.querySelectorAll<HTMLLinkElement>('head link[rel="stylesheet"]')].map(({ href }) => fetch(href).catch(() => undefined)));
    return page;
  } catch {
    return null;
  }
}

/**
 * The page router keeps the scripts of the first page. After a deployment the next page would bring its own ones, both would
 * answer the same tap, and every sentence would be spoken twice. An open app therefore stays with its stored pages until it
 * is updated or started again; without them the next page is loaded as a whole.
 */
export function stayInOneBuild(): void {
  const { build } = runningRelease();
  document.addEventListener('astro:before-preparation', (e) => {
    const event = e as Preparation;
    const load = event.loader;
    event.loader = async () => {
      await load();
      const next = buildOf(event.newDocument);
      // Pages up to 1.18.0 carry no mark; an old worker can still deliver them.
      if (event.defaultPrevented || next === build) return;
      const stored = await storedPage(event.to.pathname, build);
      if (stored) {
        event.newDocument = stored;
        return;
      }
      // A drawing whose photo could not be stored exists only in this document.
      if (hasUnsavedDraft()) return;
      if (event.navigationType === 'traverse') {
        // Going back has already set the address. Assigning it again, as the router would, counts as a new visit (the card
        // held out would close) and only scrolls if it has a fragment; hence the wait, which the reload ends.
        location.reload();
        await new Promise(() => {});
      }
      event.preventDefault();
    };
  });
}
