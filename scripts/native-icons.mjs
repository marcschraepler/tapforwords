/** Symbole und Startbildschirme der nativen Apps aus assets/store (erzeugt von `npm run icons`). */
import { readdirSync } from 'node:fs';
import sharp from 'sharp';

const GRUND = '#F2F2F7';
const SYMBOL = 'assets/store/ios-app-icon-1024.png';
const RES = 'android/app/src/main/res';

const rund = async (groesse, radius) =>
  sharp(SYMBOL)
    .resize(groesse, groesse)
    .composite([{ input: Buffer.from(`<svg width="${groesse}" height="${groesse}"><rect width="${groesse}" height="${groesse}" rx="${radius}"/></svg>`), blend: 'dest-in' }])
    .png()
    .toBuffer();

async function startbild(datei) {
  const { width, height } = await sharp(datei).metadata();
  const kante = Math.round(Math.min(width, height) * 0.22);
  const bild = await sharp({ create: { width, height, channels: 3, background: GRUND } })
    .composite([{ input: await rund(kante, kante * 0.22), gravity: 'center' }])
    .png()
    .toBuffer();
  await sharp(bild).toFile(datei);
}

await sharp(SYMBOL).toFile('ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png');

for (const [dichte, faktor] of Object.entries({ mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 })) {
  const ordner = `${RES}/mipmap-${dichte}`;
  const klein = Math.round(48 * faktor);
  await sharp(await rund(klein, klein * 0.18)).toFile(`${ordner}/ic_launcher.png`);
  await sharp(await rund(klein, klein / 2)).toFile(`${ordner}/ic_launcher_round.png`);
  const gross = Math.round(108 * faktor);
  await sharp('assets/store/android-adaptive-foreground.png').resize(gross, gross).toFile(`${ordner}/ic_launcher_foreground.png`);
}

const splash = 'ios/App/App/Assets.xcassets/Splash.imageset';
for (const name of readdirSync(splash).filter((n) => n.endsWith('.png'))) await startbild(`${splash}/${name}`);
for (const ordner of readdirSync(RES).filter((n) => n.startsWith('drawable'))) {
  if (readdirSync(`${RES}/${ordner}`).includes('splash.png')) await startbild(`${RES}/${ordner}/splash.png`);
}
console.log('Native Symbole und Startbildschirme erzeugt.');
