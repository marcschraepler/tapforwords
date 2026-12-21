import { describe, expect, it } from 'vitest';
import { languageRedirectTarget } from '../language-redirect';

const u = (p: string) => new URL(`https://tapforwords.app${p}`);

describe('language switch on the server', () => {
  it('redirects the first visit by browser language', () => {
    expect(languageRedirectTarget(u('/'), 'GET', 'de-AT,de;q=0.9,en;q=0.8', null)).toBe('/de/');
    expect(languageRedirectTarget(u('/'), 'GET', 'fr-CA,fr;q=0.9', null)).toBe('/fr/');
    expect(languageRedirectTarget(u('/?utm_source=x'), 'HEAD', 'pl', null)).toBe('/pl/?utm_source=x');
    expect(languageRedirectTarget(u('/'), 'GET', 'ja-JP,sv;q=0.5', null)).toBe('/sv/');
  });
  it('does not redirect when navigating within the site, even if the language choice cookie is missing', () => {
    expect(languageRedirectTarget(u('/'), 'GET', 'de', null, 'https://tapforwords.app/write/')).toBeNull();
    expect(languageRedirectTarget(u('/'), 'GET', 'de', null, 'https://www.facebook.com/')).toBe('/de/');
    expect(languageRedirectTarget(u('/'), 'GET', 'de', null, 'https://tapforwords.app.example/')).toBe('/de/');
  });
  it('stays on English', () => {
    expect(languageRedirectTarget(u('/'), 'GET', 'en-US,de;q=0.9', null)).toBeNull();
    expect(languageRedirectTarget(u('/'), 'GET', 'ja-JP', null)).toBeNull();
    expect(languageRedirectTarget(u('/'), 'GET', null, null)).toBeNull();
    expect(languageRedirectTarget(u('/'), 'GET', 'de', 'a=1; sh_lang=en')).toBeNull();
    expect(languageRedirectTarget(u('/?von=startbildschirm'), 'GET', 'de', null)).toBeNull();
    expect(languageRedirectTarget(u('/about/'), 'GET', 'de', null)).toBeNull();
    expect(languageRedirectTarget(u('/'), 'POST', 'de', null)).toBeNull();
  });
});

describe('language switch: own choice', () => {
  const question = (cookie: string, path = '/', referer: string | null = null) => languageRedirectTarget(new URL(path, 'https://tapforwords.app'), 'GET', 'de', cookie, referer);
  it('takes precedence over the device language, but not over home screen launch and navigation within the site', () => {
    expect(question('sh_lang=fr')).toBe('/fr/');
    expect(question('a=1; sh_lang=fr', '/?x=1')).toBe('/fr/?x=1');
    expect(question('sh_lang=en')).toBeNull();
    expect(question('sh_lang=xx')).toBeNull();
    expect(question('sh_lang=fr', '/?von=startbildschirm')).toBeNull();
    expect(question('sh_lang=fr', '/', 'https://tapforwords.app/write/')).toBeNull();
  });
});
