/** Schreibt die Lizenzhinweise für die Bibliotheken in den Store-Apps nach src/data/nativ-lizenzen.json. */
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const PAKETE = {
  '@capacitor/core': 'Capacitor Core', '@capacitor/ios': 'Capacitor iOS', '@capacitor/android': 'Capacitor Android', '@capacitor/app': 'Capacitor App',
  '@capacitor/filesystem': 'Capacitor Filesystem', '@capacitor/share': 'Capacitor Share', '@fontsource/inter': 'Inter', qrcode: 'node-qrcode', tailwindcss: 'Tailwind CSS', astro: 'Astro',
};
/** Gradle-Gruppen im Release, je Eintrag unten. Eine neue Gruppe bricht ab, bis sie hier steht. */
const GRADLE = /^(androidx\.|org\.apache\.cordova$|org\.jetbrains|org\.jspecify$|com\.google\.guava$|io\.ionic\.libs$)/;

const env = { ...process.env, ANDROID_HOME: process.env.ANDROID_HOME ?? join(homedir(), 'Library/Android/sdk') };
env.JAVA_HOME ??= '/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home';
const baum = execFileSync('./gradlew', ['-q', 'app:dependencies', '--configuration', 'releaseRuntimeClasspath'], { cwd: 'android', env, encoding: 'utf8' });
const gruppen = new Set([...baum.matchAll(/--- ([\w.-]+):[\w.-]+:/g)].map((t) => t[1]));
const fremd = [...gruppen].filter((g) => !GRADLE.test(g));
if (fremd.length) throw new Error(`Ohne Lizenzhinweis: ${fremd.join(', ')}`);

const lizenz = (paket) => readFileSync(join('node_modules', paket, readdirSync(join('node_modules', paket)).find((n) => /^licen[cs]e/i.test(n))), 'utf8').trim();
const mit = lizenz('@capacitor/core').replace(/^[\s\S]*?(?=Permission is hereby granted)/, '');
const eintraege = Object.entries(PAKETE).map(([paket, name]) => ({ name, lizenz: JSON.parse(readFileSync(join('node_modules', paket, 'package.json'), 'utf8')).license, text: lizenz(paket) }));
eintraege.push(
  { name: 'Phosphor Icons', lizenz: 'MIT', text: `MIT License\n\nCopyright (c) 2020-present Phosphor Icons\n\n${mit}` },
  { name: 'Ionic Filesystem Libraries', lizenz: 'MIT', text: `MIT License\n\nCopyright (c) 2025 Ionic\n\n${mit}` },
  { name: 'Apache Cordova, AndroidX, Kotlin, kotlinx.coroutines, Guava, JSpecify', lizenz: 'Apache-2.0', text: lizenz('typescript') },
);
writeFileSync('src/data/nativ-lizenzen.json', `${JSON.stringify(eintraege.sort((a, b) => a.name.localeCompare(b.name)), null, 2)}\n`);
console.log(`${eintraege.length} Lizenzhinweise geschrieben (Gradle-Gruppen: ${gruppen.size}).`);
