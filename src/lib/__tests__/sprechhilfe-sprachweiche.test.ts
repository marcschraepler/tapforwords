import { describe, expect, it } from 'vitest';
import { sprachweicheZiel } from '../sprechhilfe-sprachweiche';

const u = (p: string) => new URL(`https://tapforwords.app${p}`);

describe('language switch on the server', () => {
  it('redirects the first visit by browser language', () => {
    expect(sprachweicheZiel(u('/'), 'GET', 'de-AT,de;q=0.9,en;q=0.8', null)).toBe('/de/');
    expect(sprachweicheZiel(u('/'), 'GET', 'fr-CA,fr;q=0.9', null)).toBe('/fr/');
    expect(sprachweicheZiel(u('/?utm_source=x'), 'HEAD', 'pl', null)).toBe('/pl/?utm_source=x');
    expect(sprachweicheZiel(u('/'), 'GET', 'ja-JP,sv;q=0.5', null)).toBe('/sv/');
  });
  it('does not redirect when navigating within the site, even if the language choice cookie is missing', () => {
    expect(sprachweicheZiel(u('/'), 'GET', 'de', null, 'https://tapforwords.app/write/')).toBeNull();
    expect(sprachweicheZiel(u('/'), 'GET', 'de', null, 'https://www.facebook.com/')).toBe('/de/');
    expect(sprachweicheZiel(u('/'), 'GET', 'de', null, 'https://tapforwords.app.example/')).toBe('/de/');
  });
  it('stays on English', () => {
    expect(sprachweicheZiel(u('/'), 'GET', 'en-US,de;q=0.9', null)).toBeNull();
    expect(sprachweicheZiel(u('/'), 'GET', 'ja-JP', null)).toBeNull();
    expect(sprachweicheZiel(u('/'), 'GET', null, null)).toBeNull();
    expect(sprachweicheZiel(u('/'), 'GET', 'de', 'a=1; sh_lang=en')).toBeNull();
    expect(sprachweicheZiel(u('/?von=startbildschirm'), 'GET', 'de', null)).toBeNull();
    expect(sprachweicheZiel(u('/about/'), 'GET', 'de', null)).toBeNull();
    expect(sprachweicheZiel(u('/'), 'POST', 'de', null)).toBeNull();
  });
});

describe('language switch: own choice', () => {
  const frage = (cookie: string, pfad = '/', referer: string | null = null) => sprachweicheZiel(new URL(pfad, 'https://tapforwords.app'), 'GET', 'de', cookie, referer);
  it('takes precedence over the device language, but not over home screen launch and navigation within the site', () => {
    expect(frage('sh_lang=fr')).toBe('/fr/');
    expect(frage('a=1; sh_lang=fr', '/?x=1')).toBe('/fr/?x=1');
    expect(frage('sh_lang=en')).toBeNull();
    expect(frage('sh_lang=xx')).toBeNull();
    expect(frage('sh_lang=fr', '/?von=startbildschirm')).toBeNull();
    expect(frage('sh_lang=fr', '/', 'https://tapforwords.app/write/')).toBeNull();
  });
});
