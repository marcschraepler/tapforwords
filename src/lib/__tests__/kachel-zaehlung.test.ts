import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { onRequestPost } from '../../../functions/api/kachel';
import { KACHELN } from '../kachel-zaehlung';
import { sprechhilfe } from '../sprechhilfe';
import { STANDARD_START_IDS } from '../sprechhilfe-bibliothek';

const rufe = vi.fn(async (..._: unknown[]) => new Response('{}'));

beforeEach(() => vi.stubGlobal('fetch', rufe));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
  rufe.mockClear();
});

async function sende(body: string, kopf: Record<string, string> = {}) {
  const offen: Promise<unknown>[] = [];
  const request = new Request('https://tapforwords.app/api/kachel', {
    method: 'POST',
    body,
    headers: { Origin: 'https://tapforwords.app', 'CF-Connecting-IP': '203.0.113.7', 'User-Agent': 'Besucher', ...kopf },
  });
  const antwort = await onRequestPost({ request, waitUntil: (p) => void offen.push(p) });
  await Promise.all(offen);
  return antwort.status;
}

describe('Kachelzählung', () => {
  it('kennt genau Ja, Nein, Weiß nicht und die vorgegebenen Startkacheln', () => {
    expect(KACHELN).toEqual(['ja', 'nein', 'weiss-nicht', ...STANDARD_START_IDS]);
    expect(sprechhilfe('de').antworten).toHaveLength(3);
  });

  it('reicht nur den Namen weiter, nichts vom Besucher', async () => {
    expect(await sende('durst')).toBe(204);
    const [adresse, anfrage] = rufe.mock.calls[0] as [string, RequestInit];
    expect(adresse).toBe('https://stats.msvg.eu/api/send');
    expect(JSON.parse(anfrage.body as string).payload).toMatchObject({ name: 'durst', ip: '192.0.2.1', url: '/' });
    expect(JSON.stringify(anfrage)).not.toMatch(/203\.0\.113\.7|Besucher/);
  });

  it('lehnt Unbekanntes, fremde Herkunft und Widerspruch ab', async () => {
    expect(await sende('Mir ist schlecht')).toBe(400);
    expect(await sende('ja', { Origin: 'https://example.com' })).toBe(403);
    expect(await sende('ja', { 'Sec-GPC': '1' })).toBe(204);
    expect(await sende('ja', { DNT: '1' })).toBe(204);
    expect(rufe).not.toHaveBeenCalled();
  });

  it('meldet im Browser jede Kachel höchstens einmal und nur auf der echten Adresse', async () => {
    vi.stubGlobal('location', { hostname: 'tapforwords.app' });
    vi.stubGlobal('navigator', {});
    const { zaehleKachel } = await import('../umami-track');
    zaehleKachel('ja');
    zaehleKachel('ja');
    zaehleKachel('eigene-1');
    zaehleKachel(undefined);
    expect(rufe.mock.calls).toEqual([['/api/kachel', expect.objectContaining({ method: 'POST', body: 'ja', credentials: 'omit' })]]);
    vi.stubGlobal('location', { hostname: 'localhost' });
    zaehleKachel('nein');
    vi.stubGlobal('location', { hostname: 'tapforwords.app' });
    vi.stubGlobal('navigator', { globalPrivacyControl: true });
    zaehleKachel('nein');
    expect(rufe).toHaveBeenCalledTimes(1);
  });
});
