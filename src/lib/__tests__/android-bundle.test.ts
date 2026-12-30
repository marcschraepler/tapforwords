import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { APPLICATION_ID, archiveBundle, bundleProblems, PERMISSIONS, readManifest } from '../../../scripts/lib/android-bundle.mjs';

const field = (nr: number, data: Buffer | string): Buffer => {
  const content = Buffer.from(data as string);
  const length: number[] = [];
  let rest = content.length;
  for (; rest > 127; rest >>= 7) length.push((rest & 127) | 128);
  return Buffer.concat([Buffer.from([(nr << 3) | 2, ...length, rest]), content]);
};
const element = (name: string, attributes: Record<string, string>, ...children: Buffer[]): Buffer =>
  field(1, Buffer.concat([
    field(3, name),
    ...Object.entries(attributes).map(([key, value]) => field(4, Buffer.concat([field(1, 'http://schemas.android.com/apk/res/android'), field(2, key), field(3, value)]))),
    ...children.map((child) => field(5, child)),
  ]));

describe('Check of the Android bundle', () => {
  const expected = { version: '1.23.3', code: 1230300, commit: '2025fe5', certificate: 'AA:BB' };
  const good = {
    applicationId: APPLICATION_ID,
    version: '1.23.3',
    code: 1230300,
    debuggable: false,
    permissions: PERMISSIONS,
    web: { version: '1.23.3', build: '2025fe5' },
    certificate: 'AA:BB',
    files: [{ name: 'base/dex/classes.dex', size: 7_411_912 }],
  };

  it('reads the manifest of a bundle', () => {
    const manifest = element('manifest', { package: APPLICATION_ID, versionCode: '1230300', versionName: '1.23.3' },
      element('uses-permission', { name: 'android.permission.VIBRATE' }),
      element('uses-permission', { name: 'android.permission.INTERNET' }),
      element('application', { debuggable: 'true' }));
    expect(readManifest(manifest)).toEqual({
      applicationId: APPLICATION_ID,
      version: '1.23.3',
      code: 1230300,
      debuggable: true,
      permissions: ['android.permission.INTERNET', 'android.permission.VIBRATE'],
    });
    expect(() => readManifest(manifest.subarray(0, 40))).toThrow('unreadable');
  });

  it('accepts a bundle that matches the commit and the upload certificate', () => {
    expect(bundleProblems(good, expected)).toEqual([]);
  });

  it.each([
    ['another application ID', { applicationId: 'app.tapforwords.android' }],
    ['another version', { version: '1.23.2' }],
    ['another version code', { code: 1230301 }],
    ['a build from uncommitted files', { web: { version: '1.23.3', build: '2025fe5-my8ghvz7' } }],
    ['another signature', { certificate: 'none' }],
    ['an additional permission', { permissions: [...PERMISSIONS, 'android.permission.CAMERA'] }],
    ['a debuggable build', { debuggable: true }],
    ['a native library', { files: [...good.files, { name: 'base/lib/arm64-v8a/libx.so', size: 1 }] }],
    ['too much program code', { files: [{ name: 'base/dex/classes.dex', size: 10_000_001 }] }],
    ['no program code', { files: [] }],
  ])('rejects %s', (_, change) => {
    expect(bundleProblems({ ...good, ...change }, expected)).toHaveLength(1);
  });

  let folder = '';
  afterEach(() => folder && rmSync(folder, { recursive: true, force: true }));

  it('archives a bundle once and never overwrites it', () => {
    folder = mkdtempSync(join(tmpdir(), 'tfw-'));
    const bundle = join(folder, 'app-release.aab');
    const archive = join(folder, 'archive');
    writeFileSync(bundle, 'first');
    const sha256 = archiveBundle(bundle, archive, expected);
    expect(JSON.parse(readFileSync(join(archive, 'release.json'), 'utf8'))).toMatchObject({ ...expected, sha256 });
    writeFileSync(bundle, 'second');
    expect(() => archiveBundle(bundle, archive, expected)).toThrow('already exists');
    expect(readFileSync(join(archive, 'app-release.aab'), 'utf8')).toBe('first');
  });
});
