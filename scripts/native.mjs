/** Native builds: `web` (web part), `sync` (take over into iOS and Android), `ios`, `android` (build locally). See docs/native-apps.md. */
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { build } from 'vite';
import { isWebsite } from '../native/web/pages.ts';
import { archiveBundle, archiveFolder, bundleProblems, certificateFingerprint, readBundle } from './lib/android-bundle.mjs';
import { asInstalled, forApp, versionsNumber } from './lib/native.mjs';
import { checkNative } from './lib/native-validation.mjs';

const TARGET = 'dist-native';
const run = (command, args, optionen = {}) => execFileSync(command, args, { stdio: 'inherit', ...optionen });
const files = (folder) => readdirSync(folder, { withFileTypes: true, recursive: true }).filter((e) => e.isFile()).map((e) => join(e.parentPath, e.name));

async function web() {
  rmSync(TARGET, { recursive: true, force: true });
  run('npx', ['astro', 'build', '--outDir', TARGET], { env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1', PUBLIC_TFW_NATIVE: '1', PUBLIC_TFW_READING_EXPERIMENT: '' } });

  for (const route of ['sprechhilfe-stimmen', 'og', 'forschung', 'pdf', '_headers', '_redirects', '_routes.json', 'robots.txt', 'sitemap-0.xml', 'sitemap-index.xml']) {
    rmSync(join(TARGET, route), { recursive: true, force: true });
  }
  for (const file of files(TARGET)) {
    const path = relative(TARGET, file);
    const page = `/${path.replace(/index\.html$/, '')}`;
    if (/(^|\/)(sw\.js|manifest\.webmanifest)$|\.wasm$|tts-worker/.test(path) || (path.endsWith('index.html') && isWebsite(page))) rmSync(file);
    else if (path.endsWith('.html')) writeFileSync(file, forApp(readFileSync(file, 'utf8')));
    else if (path.endsWith('.css')) writeFileSync(file, asInstalled(readFileSync(file, 'utf8')));
  }

  await build({
    configFile: false,
    logLevel: 'warn',
    publicDir: false,
    build: { outDir: TARGET, emptyOutDir: false, lib: { entry: 'native/web/bridge.ts', formats: ['iife'], name: 'bridge', fileName: () => 'bridge.js' } },
  });

  copyFileSync('native/web/webview-outdated.html', join(TARGET, 'webview-outdated.html'));

  const probleme = checkNative(TARGET);
  if (probleme.length) throw new Error(`${TARGET} is incomplete:\n${probleme.join('\n')}`);
}

/** The version comes from package.json (Android reads it itself); only Xcode needs it in the project. */
function iosVersion() {
  const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
  const project = 'ios/App/App.xcodeproj/project.pbxproj';
  const alt = readFileSync(project, 'utf8');
  const updated = alt
    .replace(/MARKETING_VERSION = [^;]+;/g, `MARKETING_VERSION = ${version.split('-')[0]};`)
    .replace(/CURRENT_PROJECT_VERSION = [^;]+;/g, `CURRENT_PROJECT_VERSION = ${versionsNumber(version, process.env.TFW_BUILD)};`);
  if (updated !== alt) writeFileSync(project, updated);
}

async function sync() {
  await web();
  iosVersion();
  run('npx', ['cap', 'sync']);
}

// Gradle runs with JDK 21; newer JDKs (including Android Studio's current one) make it abort.
const jdk21 = ['/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home', '/Library/Java/JavaVirtualMachines/openjdk-21.jdk/Contents/Home'].find((p) => existsSync(p));
function gradle(...tasks) {
  const env = { ...process.env };
  if (jdk21) env.JAVA_HOME = jdk21;
  env.ANDROID_HOME ??= join(homedir(), 'Library/Android/sdk');
  run('./gradlew', tasks, { cwd: 'android', env });
}

const PROJECT = ['-project', 'ios/App/App.xcodeproj', '-scheme', 'App'];

/** Before every release: only committed state, and the app's return links must not lead nowhere. */
async function releaseReady(needed, except = []) {
  const missing = needed.filter((name) => !process.env[name]);
  if (missing.length) throw new Error(`Missing: ${missing.join(', ')}`);
  const open = execFileSync('git', ['status', '--porcelain', '--', '.', ...except.map((path) => `:!${path}`)], { encoding: 'utf8' });
  if (open) throw new Error(`Uncommitted changes:\n${open}`);
  const response = await fetch('https://tapforwords.app/app/de/write/', { redirect: 'manual' });
  if (response.status !== 302) throw new Error(`https://tapforwords.app/app/de/write/ responds with ${response.status} instead of 302: deploy the website first.`);
}

const version = () => `${JSON.parse(readFileSync('package.json', 'utf8')).version} (${versionsNumber(JSON.parse(readFileSync('package.json', 'utf8')).version, process.env.TFW_BUILD)})`;

const steps = {
  web,
  sync,
  async ios() {
    await sync();
    run('xcodebuild', [...PROJECT, '-configuration', 'Debug', '-destination', 'generic/platform=iOS Simulator', '-derivedDataPath', '.tmp/ios', '-quiet', 'build']);
  },
  async android() {
    await sync();
    gradle('testDebugUnitTest', 'assembleDebug');
  },
  async 'release-android'() {
    await releaseReady(['TFW_KEYSTORE', 'TFW_KEYSTORE_PASSWORD', 'TFW_KEY_ALIAS', 'TFW_KEY_PASSWORD']);
    if (!existsSync(process.env.TFW_KEYSTORE)) throw new Error('The key file from TFW_KEYSTORE does not exist.');
    if (!jdk21) throw new Error('JDK 21 is missing: brew install openjdk@21');
    const certificate = certificateFingerprint(join(dirname(process.env.TFW_KEYSTORE), 'upload-certificate.pem'));
    const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
    const code = versionsNumber(version, process.env.TFW_BUILD);
    const archive = archiveFolder(version, code);
    if (existsSync(archive)) throw new Error(`${archive} already exists. For another upload of this version raise TFW_BUILD (docs/native-apps.md).`);
    const commit = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim();

    await web();
    // Android only: a full sync would also change the Xcode project.
    run('npx', ['cap', 'sync', 'android']);
    gradle('testReleaseUnitTest', 'bundleRelease');

    const bundle = 'android/app/build/outputs/bundle/release/app-release.aab';
    const problems = bundleProblems(readBundle(bundle, join(jdk21, 'bin')), { version, code, commit, certificate });
    if (problems.length) throw new Error(`The bundle must not be uploaded:\n${problems.join('\n')}`);
    const sha256 = archiveBundle(bundle, archive, { version, code, commit, certificate });
    console.log(`Version ${version} (${code}), commit ${commit}: checked and archived, not uploaded.\n${join(archive, 'app-release.aab')}\nSHA-256 ${sha256}`);
  },
  async 'release-ios'() {
    // `sync` writes the version numbers in the Xcode project itself.
    await releaseReady(['TFW_APPLE_TEAM'], ['ios/App/App.xcodeproj/project.pbxproj']);
    await sync();
    const archive = '.tmp/release/App.xcarchive';
    const optionen = '.tmp/release/ExportOptions.plist';
    rmSync('.tmp/release', { recursive: true, force: true });
    const team = `DEVELOPMENT_TEAM=${process.env.TFW_APPLE_TEAM}`;
    run('xcodebuild', [...PROJECT, '-configuration', 'Release', '-destination', 'generic/platform=iOS', '-archivePath', archive, team, '-allowProvisioningUpdates', '-quiet', 'archive']);
    writeFileSync(optionen, `<?xml version="1.0" encoding="UTF-8"?><plist version="1.0"><dict><key>method</key><string>app-store-connect</string><key>destination</key><string>export</string><key>teamID</key><string>${process.env.TFW_APPLE_TEAM}</string></dict></plist>`);
    run('xcodebuild', ['-exportArchive', '-archivePath', archive, '-exportOptionsPlist', optionen, '-exportPath', '.tmp/release/export', '-allowProvisioningUpdates']);
    console.log(`Version ${version()}: .tmp/release/export (not uploaded)`);
  },
};

const step = steps[process.argv[2]];
if (!step) {
  console.error(`Usage: node scripts/native.mjs ${Object.keys(steps).join('|')}`);
  process.exit(1);
}
await step();
