import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { onRequestPost } from '../../../functions/api/kachel';
import { TILES } from '../tile-count';
import { appContent } from '../app';
import { OLD_START_IDS } from '../board';

const call = vi.fn(async (..._: unknown[]) => new Response('{}'));

beforeEach(() => vi.stubGlobal('fetch', call));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
  call.mockClear();
});

async function send(body: string, head: Record<string, string> = {}) {
  const open: Promise<unknown>[] = [];
  const request = new Request('https://tapforwords.app/api/kachel', {
    method: 'POST',
    body,
    headers: { Origin: 'https://tapforwords.app', 'CF-Connecting-IP': '203.0.113.7', 'User-Agent': 'Besucher', ...head },
  });
  const response = await onRequestPost({ request, waitUntil: (p) => void open.push(p) });
  await Promise.all(open);
  return response.status;
}

describe('Tile counting', () => {
  it('knows exactly yes, no, don’t know and the predefined start tiles', () => {
    expect(TILES).toEqual(['ja', 'nein', 'weiss-nicht', ...OLD_START_IDS]);
    expect(appContent('de').antworten).toHaveLength(3);
  });

  it('passes on only the name, nothing about the visitor', async () => {
    expect(await send('durst')).toBe(204);
    const [address, request] = call.mock.calls[0] as [string, RequestInit];
    expect(address).toBe('https://stats.msvg.eu/api/send');
    expect(JSON.parse(request.body as string).payload).toMatchObject({ name: 'durst', ip: '192.0.2.1', url: '/' });
    expect(JSON.stringify(request)).not.toMatch(/203\.0\.113\.7|Besucher/);
  });

  it('rejects unknown values, foreign origin and opt-out', async () => {
    expect(await send('Mir ist schlecht')).toBe(400);
    expect(await send('ja', { Origin: 'https://example.com' })).toBe(403);
    expect(await send('ja', { 'Sec-GPC': '1' })).toBe(204);
    expect(await send('ja', { DNT: '1' })).toBe(204);
    expect(call).not.toHaveBeenCalled();
  });

  it('reports each tile in the browser at most once and only on the real address', async () => {
    vi.stubGlobal('location', { hostname: 'tapforwords.app' });
    vi.stubGlobal('navigator', {});
    const { countTile } = await import('../umami-track');
    countTile('ja');
    countTile('ja');
    countTile('eigene-1');
    countTile(undefined);
    expect(call.mock.calls).toEqual([['/api/kachel', expect.objectContaining({ method: 'POST', body: 'ja', credentials: 'omit' })]]);
    vi.stubGlobal('location', { hostname: 'localhost' });
    countTile('nein');
    vi.stubGlobal('location', { hostname: 'tapforwords.app' });
    vi.stubGlobal('navigator', { globalPrivacyControl: true });
    countTile('nein');
    expect(call).toHaveBeenCalledTimes(1);
  });
});
