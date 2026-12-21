/** Native builds: `web` (web part), `sync` (take over into iOS and Android), `ios`, `android` (build locally). See docs/native-apps.md. */
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, relative } from 'node:path';
import { build } from 'vite';
import { istWebseite } from '../native/web/pages.ts';
import { alsInstalliert, fuerApp, versionsNummer } from './lib/native.mjs';
import { pruefeNativ } from './lib/native-validation.mjs';

const ZIEL = 'dist-native';
const lauf = (befehl, args, optionen = {}) => execFileSync(befehl, args, { stdio: 'inherit', ...optionen });
const dateien = (ordner) => readdirSync(ordner, { withFileTypes: true, recursive: true }).filter((e) => e.isFile()).map((e) => join(e.parentPath, e.name));

async function web() {
  rmSync(ZIEL, { recursive: true, force: true });
  lauf('npx', ['astro', 'build', '--outDir', ZIEL], { env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1', PUBLIC_TFW_NATIV: '1' } });

  for (const weg of ['sprechhilfe-stimmen', 'og', 'forschung', '_headers', '_redirects', '_routes.json', 'robots.txt', 'sitemap-0.xml', 'sitemap-index.xml']) {
    rmSync(join(ZIEL, weg), { recursive: true, force: true });
  }
  for (const datei of dateien(ZIEL)) {
    const pfad = relative(ZIEL, datei);
    const seite = `/${pfad.replace(/index\.html$/, '')}`;
    if (/(^|\/)(sw\.js|manifest\.webmanifest)$|\.wasm$|tts-worker/.test(pfad) || (pfad.endsWith('index.html') && istWebseite(seite))) rmSync(datei);
    else if (pfad.endsWith('.html')) writeFileSync(datei, fuerApp(readFileSync(datei, 'utf8')));
    else if (pfad.endsWith('.css')) writeFileSync(datei, alsInstalliert(readFileSync(datei, 'utf8')));
  }

  await build({
    configFile: false,
    logLevel: 'warn',
    publicDir: false,
    build: { outDir: ZIEL, emptyOutDir: false, lib: { entry: 'native/web/bridge.ts', formats: ['iife'], name: 'bruecke', fileName: () => 'bridge.js' } },
  });

  copyFileSync('native/web/webview-outdated.html', join(ZIEL, 'webview-outdated.html'));

  const probleme = pruefeNativ(ZIEL);
  if (probleme.length) throw new Error(`${ZIEL} is incomplete:\n${probleme.join('\n')}`);
}

/** The version comes from package.json (Android reads it itself); only Xcode needs it in the project. */
function iosVersion() {
  const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
  const projekt = 'ios/App/App.xcodeproj/project.pbxproj';
  const alt = readFileSync(projekt, 'utf8');
  const neu = alt
    .replace(/MARKETING_VERSION = [^;]+;/g, `MARKETING_VERSION = ${version.split('-')[0]};`)
    .replace(/CURRENT_PROJECT_VERSION = [^;]+;/g, `CURRENT_PROJECT_VERSION = ${versionsNummer(version, process.env.TFW_BUILD)};`);
  if (neu !== alt) writeFileSync(projekt, neu);
}

async function sync() {
  await web();
  iosVersion();
  lauf('npx', ['cap', 'sync']);
}

// Gradle runs with JDK 21; newer JDKs (including Android Studio's current one) make it abort.
function gradle(...aufgaben) {
  const jdk21 = ['/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home', '/Library/Java/JavaVirtualMachines/openjdk-21.jdk/Contents/Home'].find((p) => existsSync(p));
  const env = { ...process.env };
  if (jdk21) env.JAVA_HOME = jdk21;
  env.ANDROID_HOME ??= join(homedir(), 'Library/Android/sdk');
  lauf('./gradlew', aufgaben, { cwd: 'android', env });
}

const PROJEKT = ['-project', 'ios/App/App.xcodeproj', '-scheme', 'App'];

/** Before every release: only committed state, and the app's return links must not lead nowhere. */
async function releaseBereit(...noetig) {
  const fehlt = noetig.filter((name) => !process.env[name]);
  if (fehlt.length) throw new Error(`Missing: ${fehlt.join(', ')}`);
  // `sync` writes the version numbers in the Xcode project itself.
  const offen = execFileSync('git', ['status', '--porcelain', '--', '.', ':!ios/App/App.xcodeproj/project.pbxproj'], { encoding: 'utf8' });
  if (offen) throw new Error(`Uncommitted changes:\n${offen}`);
  const antwort = await fetch('https://tapforwords.app/app/de/write/', { redirect: 'manual' });
  if (antwort.status !== 302) throw new Error(`https://tapforwords.app/app/de/write/ responds with ${antwort.status} instead of 302: deploy the website first.`);
}

const version = () => `${JSON.parse(readFileSync('package.json', 'utf8')).version} (${versionsNummer(JSON.parse(readFileSync('package.json', 'utf8')).version, process.env.TFW_BUILD)})`;

const schritte = {
  web,
  sync,
  async ios() {
    await sync();
    lauf('xcodebuild', [...PROJEKT, '-configuration', 'Debug', '-destination', 'generic/platform=iOS Simulator', '-derivedDataPath', '.tmp/ios', '-quiet', 'build']);
  },
  async android() {
    await sync();
    gradle('testDebugUnitTest', 'assembleDebug');
  },
  async 'release-android'() {
    await releaseBereit('TFW_KEYSTORE', 'TFW_KEYSTORE_PASSWORD', 'TFW_KEY_ALIAS', 'TFW_KEY_PASSWORD');
    if (!existsSync(process.env.TFW_KEYSTORE)) throw new Error('The key file from TFW_KEYSTORE does not exist.');
    await sync();
    gradle('testReleaseUnitTest', 'bundleRelease');
    console.log(`Version ${version()}: android/app/build/outputs/bundle/release/app-release.aab`);
  },
  async 'release-ios'() {
    await releaseBereit('TFW_APPLE_TEAM');
    await sync();
    const archiv = '.tmp/release/App.xcarchive';
    const optionen = '.tmp/release/ExportOptions.plist';
    rmSync('.tmp/release', { recursive: true, force: true });
    const team = `DEVELOPMENT_TEAM=${process.env.TFW_APPLE_TEAM}`;
    lauf('xcodebuild', [...PROJEKT, '-configuration', 'Release', '-destination', 'generic/platform=iOS', '-archivePath', archiv, team, '-allowProvisioningUpdates', '-quiet', 'archive']);
    writeFileSync(optionen, `<?xml version="1.0" encoding="UTF-8"?><plist version="1.0"><dict><key>method</key><string>app-store-connect</string><key>destination</key><string>export</string><key>teamID</key><string>${process.env.TFW_APPLE_TEAM}</string></dict></plist>`);
    lauf('xcodebuild', ['-exportArchive', '-archivePath', archiv, '-exportOptionsPlist', optionen, '-exportPath', '.tmp/release/export', '-allowProvisioningUpdates']);
    console.log(`Version ${version()}: .tmp/release/export (not uploaded)`);
  },
};

const schritt = schritte[process.argv[2]];
if (!schritt) {
  console.error(`Usage: node scripts/native.mjs ${Object.keys(schritte).join('|')}`);
  process.exit(1);
}
await schritt();
