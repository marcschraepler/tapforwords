import { describe, expect, it } from 'vitest';
import { sprachweicheZiel } from '../sprechhilfe-sprachweiche';

const u = (p: string) => new URL(`https://tapforwords.app${p}`);

describe('Sprachweiche auf dem Server', () => {
  it('leitet Erstbesuch nach Browsersprache um', () => {
    expect(sprachweicheZiel(u('/'), 'GET', 'de-AT,de;q=0.9,en;q=0.8', null)).toBe('/de/');
    expect(sprachweicheZiel(u('/'), 'GET', 'fr-CA,fr;q=0.9', null)).toBe('/fr/');
    expect(sprachweicheZiel(u('/?utm_source=x'), 'HEAD', 'pl', null)).toBe('/pl/?utm_source=x');
    expect(sprachweicheZiel(u('/'), 'GET', 'ja-JP,sv;q=0.5', null)).toBe('/sv/');
  });
  it('leitet beim Wechsel innerhalb der Seite nicht um, auch wenn das Cookie der Sprachwahl fehlt', () => {
    expect(sprachweicheZiel(u('/'), 'GET', 'de', null, 'https://tapforwords.app/write/')).toBeNull();
    expect(sprachweicheZiel(u('/'), 'GET', 'de', null, 'https://www.facebook.com/')).toBe('/de/');
    expect(sprachweicheZiel(u('/'), 'GET', 'de', null, 'https://tapforwords.app.example/')).toBe('/de/');
  });
  it('bleibt auf Englisch', () => {
    expect(sprachweicheZiel(u('/'), 'GET', 'en-US,de;q=0.9', null)).toBeNull();
    expect(sprachweicheZiel(u('/'), 'GET', 'ja-JP', null)).toBeNull();
    expect(sprachweicheZiel(u('/'), 'GET', null, null)).toBeNull();
    expect(sprachweicheZiel(u('/'), 'GET', 'de', 'a=1; sh_lang=en')).toBeNull();
    expect(sprachweicheZiel(u('/?von=startbildschirm'), 'GET', 'de', null)).toBeNull();
    expect(sprachweicheZiel(u('/about/'), 'GET', 'de', null)).toBeNull();
    expect(sprachweicheZiel(u('/'), 'POST', 'de', null)).toBeNull();
  });
});

describe('Sprachweiche: eigene Wahl', () => {
  const frage = (cookie: string, pfad = '/', referer: string | null = null) => sprachweicheZiel(new URL(pfad, 'https://tapforwords.app'), 'GET', 'de', cookie, referer);
  it('geht vor der Gerätesprache, aber nicht vor Startbildschirm und Wechsel innerhalb der Seite', () => {
    expect(frage('sh_lang=fr')).toBe('/fr/');
    expect(frage('a=1; sh_lang=fr', '/?x=1')).toBe('/fr/?x=1');
    expect(frage('sh_lang=en')).toBeNull();
    expect(frage('sh_lang=xx')).toBeNull();
    expect(frage('sh_lang=fr', '/?von=startbildschirm')).toBeNull();
    expect(frage('sh_lang=fr', '/', 'https://tapforwords.app/write/')).toBeNull();
  });
});
