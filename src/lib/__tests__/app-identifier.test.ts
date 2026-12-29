import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const ID = 'app.tapforwords';
const read = (path: string) => readFileSync(path, 'utf8');
const all = (path: string, pattern: RegExp) => [...read(path).matchAll(pattern)].map((m) => m[1]);

// Permanent once uploaded to a store; `cap add` or an IDE rename must not change it unnoticed.
describe('Application identifier', () => {
  it('is the same for Capacitor, iOS and Android', () => {
    expect(JSON.parse(read('capacitor.config.json')).appId).toBe(ID);
    expect(new Set(all('ios/App/App.xcodeproj/project.pbxproj', /PRODUCT_BUNDLE_IDENTIFIER = ([^;]+);/g))).toEqual(new Set([ID]));
    expect(all('android/app/build.gradle', /(?:applicationId|namespace =) "([^"]+)"/g)).toEqual([ID, ID]);
    expect(all('android/app/src/main/res/values/strings.xml', /name="(?:package_name|custom_url_scheme)">([^<]+)</g)).toEqual([ID, ID]);
  });

  it('is the one the association files name', () => {
    expect(JSON.parse(read('native/templates/assetlinks.json'))[0].target.package_name).toBe(ID);
    expect(JSON.parse(read('native/templates/apple-app-site-association')).applinks.details[0].appIDs).toEqual([`<TEAM_ID>.${ID}`]);
  });
});
