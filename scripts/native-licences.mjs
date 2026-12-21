/** Writes the licence notices for the libraries in the store apps to src/data/native-licences.json. */
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const PACKAGES = {
  '@capacitor/core': 'Capacitor Core', '@capacitor/ios': 'Capacitor iOS', '@capacitor/android': 'Capacitor Android', '@capacitor/app': 'Capacitor App',
  '@capacitor/filesystem': 'Capacitor Filesystem', '@capacitor/share': 'Capacitor Share', '@fontsource/inter': 'Inter', qrcode: 'node-qrcode', tailwindcss: 'Tailwind CSS', astro: 'Astro',
};
/** Gradle groups in the release, one entry each below. A new group aborts until it is listed here. */
const GRADLE = /^(androidx\.|org\.apache\.cordova$|org\.jetbrains|org\.jspecify$|com\.google\.guava$|io\.ionic\.libs$)/;

const env = { ...process.env, ANDROID_HOME: process.env.ANDROID_HOME ?? join(homedir(), 'Library/Android/sdk') };
env.JAVA_HOME ??= '/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home';
const tree = execFileSync('./gradlew', ['-q', 'app:dependencies', '--configuration', 'releaseRuntimeClasspath'], { cwd: 'android', env, encoding: 'utf8' });
const groups = new Set([...tree.matchAll(/--- ([\w.-]+):[\w.-]+:/g)].map((t) => t[1]));
const foreign = [...groups].filter((g) => !GRADLE.test(g));
if (foreign.length) throw new Error(`Missing licence notice: ${foreign.join(', ')}`);

const licence = (package) => readFileSync(join('node_modules', package, readdirSync(join('node_modules', package)).find((n) => /^licen[cs]e/i.test(n))), 'utf8').trim();
const withValue = licence('@capacitor/core').replace(/^[\s\S]*?(?=Permission is hereby granted)/, '');
const entries = Object.entries(PACKAGES).map(([package, name]) => ({ name, lizenz: JSON.parse(readFileSync(join('node_modules', package, 'package.json'), 'utf8')).license, text: licence(package) }));
entries.push(
  { name: 'Phosphor Icons', lizenz: 'MIT', text: `MIT License\n\nCopyright (c) 2020-present Phosphor Icons\n\n${withValue}` },
  { name: 'Ionic Filesystem Libraries', lizenz: 'MIT', text: `MIT License\n\nCopyright (c) 2025 Ionic\n\n${withValue}` },
  { name: 'Apache Cordova, AndroidX, Kotlin, kotlinx.coroutines, Guava, JSpecify', lizenz: 'Apache-2.0', text: licence('typescript') },
);
writeFileSync('src/data/native-licences.json', `${JSON.stringify(entries.sort((a, b) => a.name.localeCompare(b.name)), null, 2)}\n`);
console.log(`${entries.length} licence notices written (Gradle groups: ${groups.size}).`);
