/** Native Builds: `web` (Web-Teil), `sync` (in iOS und Android übernehmen), `ios`, `android` (lokal bauen). Siehe docs/native-apps.md. */
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, relative } from 'node:path';
import { build } from 'vite';
import { istWebseite } from '../native/web/seiten.ts';
import { alsInstalliert, fuerApp, versionsNummer } from './lib/nativ.mjs';
import { pruefeNativ } from './lib/nativ-pruefung.mjs';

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
    build: { outDir: ZIEL, emptyOutDir: false, lib: { entry: 'native/web/bruecke.ts', formats: ['iife'], name: 'bruecke', fileName: () => 'bruecke.js' } },
  });

  copyFileSync('native/web/webview-alt.html', join(ZIEL, 'webview-alt.html'));

  const probleme = pruefeNativ(ZIEL);
  if (probleme.length) throw new Error(`${ZIEL} ist unvollständig:\n${probleme.join('\n')}`);
}

/** Die Version kommt aus package.json (Android liest sie selbst); nur Xcode braucht sie im Projekt. */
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

// Gradle läuft mit JDK 21; neuere JDKs (auch das aktuelle von Android Studio) bricht es ab.
function gradle(...aufgaben) {
  const jdk21 = ['/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home', '/Library/Java/JavaVirtualMachines/openjdk-21.jdk/Contents/Home'].find((p) => existsSync(p));
  const env = { ...process.env };
  if (jdk21) env.JAVA_HOME = jdk21;
  env.ANDROID_HOME ??= join(homedir(), 'Library/Android/sdk');
  lauf('./gradlew', aufgaben, { cwd: 'android', env });
}

const PROJEKT = ['-project', 'ios/App/App.xcodeproj', '-scheme', 'App'];

/** Vor jedem Release: nur festgeschriebener Stand, und die Rücklinks der App dürfen nicht ins Leere führen. */
async function releaseBereit(...noetig) {
  const fehlt = noetig.filter((name) => !process.env[name]);
  if (fehlt.length) throw new Error(`Es fehlt: ${fehlt.join(', ')}`);
  // Die Versionsnummern im Xcode-Projekt schreibt `sync` selbst.
  const offen = execFileSync('git', ['status', '--porcelain', '--', '.', ':!ios/App/App.xcodeproj/project.pbxproj'], { encoding: 'utf8' });
  if (offen) throw new Error(`Nicht festgeschriebene Änderungen:\n${offen}`);
  const antwort = await fetch('https://tapforwords.app/app/de/write/', { redirect: 'manual' });
  if (antwort.status !== 302) throw new Error(`https://tapforwords.app/app/de/write/ antwortet mit ${antwort.status} statt 302: zuerst die Website deployen.`);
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
    if (!existsSync(process.env.TFW_KEYSTORE)) throw new Error('Die Schlüsseldatei aus TFW_KEYSTORE gibt es nicht.');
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
    console.log(`Version ${version()}: .tmp/release/export (nicht hochgeladen)`);
  },
};

const schritt = schritte[process.argv[2]];
if (!schritt) {
  console.error(`Aufruf: node scripts/native.mjs ${Object.keys(schritte).join('|')}`);
  process.exit(1);
}
await schritt();
