/** Checks the finished Android bundle and keeps a copy of it. See docs/native-apps.md, “Releases”. */
import { execFileSync } from 'node:child_process';
import { createHash, X509Certificate } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, join } from 'node:path';

export const APPLICATION_ID = 'app.tapforwords';
/** A new entry changes what the store page and the privacy policy have to say; add it here only on purpose. */
export const PERMISSIONS = [
  'android.permission.INTERNET',
  'android.permission.MODIFY_AUDIO_SETTINGS',
  'android.permission.RECORD_AUDIO',
  'android.permission.VIBRATE',
  `${APPLICATION_ID}.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`,
];
// From 15.02.2027 Google Play demands shrinking and obfuscation above this size.
const MAX_DEX = 10 * 1000 * 1000;

function fields(buffer) {
  const found = [];
  let at = 0;
  const varint = () => {
    let value = 0;
    for (let factor = 1; ; factor *= 128) {
      if (at >= buffer.length) throw new Error('The manifest of the bundle is unreadable.');
      const byte = buffer[at++];
      value += (byte & 127) * factor;
      if (byte < 128) return value;
    }
  };
  while (at < buffer.length) {
    const tag = varint();
    const type = tag & 7;
    if (type === 0) varint();
    else if (type === 1) at += 8;
    else if (type === 5) at += 4;
    else if (type === 2) {
      const length = varint();
      if (at + length > buffer.length) throw new Error('The manifest of the bundle is unreadable.');
      found.push({ nr: Math.floor(tag / 8), data: buffer.subarray(at, (at += length)) });
    } else throw new Error('The manifest of the bundle is unreadable.');
  }
  return found;
}

/** A bundle holds its manifest as protobuf (`XmlNode` in aapt2's Resources.proto), which no installed tool prints. */
function elements(node) {
  return fields(node).filter((f) => f.nr === 1).flatMap(({ data }) => {
    const parts = fields(data);
    const attributes = {};
    for (const { data: attribute } of parts.filter((f) => f.nr === 4)) {
      const text = (nr) => fields(attribute).find((f) => f.nr === nr)?.data.toString('utf8') ?? '';
      attributes[text(2)] = text(3);
    }
    return [{ name: parts.find((f) => f.nr === 3)?.data.toString('utf8'), attributes }, ...parts.filter((f) => f.nr === 5).flatMap((f) => elements(f.data))];
  });
}

export function readManifest(buffer) {
  const all = elements(buffer);
  const root = all.find((e) => e.name === 'manifest')?.attributes ?? {};
  return {
    applicationId: root.package,
    version: root.versionName,
    code: Number(root.versionCode),
    debuggable: all.find((e) => e.name === 'application')?.attributes.debuggable === 'true',
    permissions: all.filter((e) => e.name?.startsWith('uses-permission')).map((e) => e.attributes.name).sort(),
  };
}

/** `found` comes from the bundle, `expected` from the repository and the upload certificate. */
export function bundleProblems(found, expected) {
  const problems = [];
  const same = (what, is, should) => {
    if (is !== should) problems.push(`${what}: ${is}, expected ${should}`);
  };
  same('application ID', found.applicationId, APPLICATION_ID);
  same('version', found.version, expected.version);
  same('version code', found.code, expected.code);
  same('version of the web part', found.web.version, expected.version);
  same('commit of the web part', found.web.build, expected.commit);
  same('signing certificate', found.certificate, expected.certificate);
  same('permissions', found.permissions.join(', '), PERMISSIONS.join(', '));
  if (found.debuggable) problems.push('the bundle is debuggable');
  // Native libraries would need 16 KB page alignment, which nothing here checks.
  for (const { name } of found.files) if (name.endsWith('.so')) problems.push(`native library: ${name}`);
  const dex = found.files.filter((f) => f.name.endsWith('.dex')).reduce((sum, f) => sum + f.size, 0);
  if (dex === 0) problems.push('no program code in the bundle');
  if (dex > MAX_DEX) problems.push(`program code too large: ${(dex / 1e6).toFixed(1)} MB`);
  return problems;
}

/** `jdk` is the folder with keytool and jarsigner. */
export function readBundle(path, jdk) {
  const unzip = (...args) => execFileSync('unzip', args, { maxBuffer: 64 * 1024 * 1024 });
  const files = [...unzip('-l', path).toString().matchAll(/^\s*(\d+)\s+\S+\s+\d\d:\d\d\s+(.+)$/gm)].map(([, size, name]) => ({ name, size: Number(size) }));
  // Ends with an error if a file was changed after signing.
  execFileSync(join(jdk, 'jarsigner'), ['-verify', path], { stdio: ['ignore', 'ignore', 'inherit'], maxBuffer: 64 * 1024 * 1024 });
  const signer = execFileSync(join(jdk, 'keytool'), ['-printcert', '-jarfile', path]).toString();
  return {
    ...readManifest(unzip('-p', path, 'base/manifest/AndroidManifest.xml')),
    web: JSON.parse(unzip('-p', path, 'base/assets/public/build.json').toString()),
    certificate: signer.match(/SHA256: ([0-9A-F:]+)/)?.[1] ?? 'none',
    files,
  };
}

export const certificateFingerprint = (path) => new X509Certificate(readFileSync(path)).fingerprint256;

export const archiveFolder = (version, code, root = process.env.TFW_ARCHIVE ?? join(homedir(), '.tapforwords/releases')) => join(root, `android-${version}-${code}`);

/** Never overwrites: Google Play accepts a version code only once, so its bundle must stay the one that was built first. */
export function archiveBundle(path, folder, { version, code, commit, certificate }) {
  if (existsSync(folder)) throw new Error(`${folder} already exists.`);
  mkdirSync(folder, { recursive: true });
  const sha256 = createHash('sha256').update(readFileSync(path)).digest('hex');
  copyFileSync(path, join(folder, basename(path)));
  writeFileSync(join(folder, 'release.json'), `${JSON.stringify({ version, code, commit, built: new Date().toISOString(), sha256, certificate }, null, 2)}\n`);
  return sha256;
}
