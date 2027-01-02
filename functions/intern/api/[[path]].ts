import { json, type PartnerContext } from '../../../src/lib/server/env';
import { PartnerError, partnerStore } from '../../../src/lib/server/partner-store';

/** Largest request: a logo of 64 KB as text, and the introductions. */
const MAX_BODY = 128 * 1024;

/**
 * Data of the administration, behind functions/intern/_middleware.ts.
 *   GET  partners                     all, with drafts
 *   POST partners                     new draft
 *   GET  partners/<key>               one
 *   PUT  partners/<key>               save the draft
 *   POST partners/<key>/publish       make this draft public; the first time with `consent: true`
 *   POST partners/<key>/deactivate    end it
 *   POST partners/<key>/delete        remove a draft or an ended partner for good
 *   GET  export                       everything as a file
 */
export async function onRequest({ request, env, params }: PartnerContext): Promise<Response> {
  if (!env.PARTNERS_DB) return json({ error: 'The database is not connected.' }, 503);
  const store = partnerStore(env.PARTNERS_DB, env.TFW_DEMO_PARTNERS === '1');
  const [what, keyText, action, more] = [params.path ?? []].flat();
  const route = `${request.method} ${what ?? ''}${keyText === undefined ? '' : '/key'}${action === undefined ? '' : `/${action}`}`;
  const key = Number(keyText);
  if (more !== undefined || (keyText !== undefined && !/^[1-9]\d{0,9}$/.test(keyText))) return json({ error: 'Not found.' }, 404);

  const body = async () => {
    const text = await request.text();
    if (text.length > MAX_BODY) throw new PartnerError(400, 'The data sent is too large.');
    try {
      const data: unknown = JSON.parse(text);
      if (data && typeof data === 'object') return data as Record<string, unknown>;
    } catch {}
    throw new PartnerError(400, 'The data sent cannot be read.');
  };

  try {
    switch (route) {
      case 'GET partners':
        return json(await store.list());
      case 'POST partners': {
        const { id, content } = await body();
        return json(await store.create(String(id ?? ''), content), 201);
      }
      case 'GET partners/key':
        return json(await store.get(key));
      case 'PUT partners/key': {
        const { version, id, content } = await body();
        return json(await store.save(key, Number(version), String(id ?? ''), content));
      }
      case 'POST partners/key/publish': {
        const { version, consent } = await body();
        return json(await store.publish(key, Number(version), consent === true));
      }
      case 'POST partners/key/deactivate':
        return json(await store.deactivate(key, Number((await body()).version)));
      case 'POST partners/key/delete':
        return json(await store.remove(key, Number((await body()).version)));
      case 'GET export': {
        const at = new Date().toISOString();
        return json({ format: 'tap-for-words-partners', exportedAt: at, partners: await store.list() }, 200, { 'Content-Disposition': `attachment; filename="tap-for-words-partner-${at.slice(0, 10)}.json"` });
      }
      default:
        return json({ error: 'Not found.' }, 404);
    }
  } catch (error) {
    if (error instanceof PartnerError) return json({ error: error.message, problems: error.problems }, error.status);
    console.error('Partner administration:', error);
    return json({ error: 'That did not work. Please try again later.' }, 500);
  }
}
