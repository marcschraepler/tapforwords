import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import sharp from 'sharp';

const root = process.cwd();
const masterSvg = readFileSync(resolve(root, 'src/assets/brand/tapforwords-icon-master.svg'));
const master = masterSvg.toString();

// Einzige gepflegte Quelle ist der Master; Vordergrund und Web-Bildmarke werden daraus abgeleitet.
const fgSvg = Buffer.from(master.replace(/\s*<rect [^>]*\/>/, ''));
// Im Web rundet kein Betriebssystem die Ecken.
const markSvg = Buffer.from(master.replace('<rect ', '<rect rx="224" '));

function createIco(pngBuffers) {
  const count = pngBuffers.length;
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(count, 4);

  let offset = 6 + count * 16;
  const entries = [];
  for (const { size, data } of pngBuffers) {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size >= 256 ? 0 : size, 0);
    entry.writeUInt8(size >= 256 ? 0 : size, 1);
    entry.writeUInt8(0, 2);
    entry.writeUInt8(0, 3);
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(data.length, 8);
    entry.writeUInt32LE(offset, 12);
    entries.push(entry);
    offset += data.length;
  }
  return Buffer.concat([header, ...entries, ...pngBuffers.map((p) => p.data)]);
}

async function run() {
  mkdirSync(resolve(root, 'public/sprechhilfe-bilder'), { recursive: true });
  mkdirSync(resolve(root, 'assets/store'), { recursive: true });

  writeFileSync(resolve(root, 'src/assets/brand/tapforwords-icon-foreground.svg'), fgSvg);

  // Browser favicons
  writeFileSync(resolve(root, 'public/favicon.svg'), markSvg);
  writeFileSync(resolve(root, 'public/sprechhilfe-bilder/brand-mark.svg'), markSvg);
  const icoSizes = [16, 32, 48];
  const icoPngs = await Promise.all(
    icoSizes.map(async (size) => ({
      size,
      data: await sharp(markSvg).resize(size, size).png().toBuffer(),
    })),
  );
  writeFileSync(resolve(root, 'public/favicon.ico'), createIco(icoPngs));

  // Opaque PWA & Apple Touch icons
  for (const size of [180, 192, 512]) {
    const buf = await sharp(masterSvg).resize(size, size).flatten({ background: '#07549A' }).png().toBuffer();
    writeFileSync(resolve(root, `public/sprechhilfe-bilder/app-icon-${size}.png`), buf);
    if (size === 180) writeFileSync(resolve(root, 'public/apple-touch-icon.png'), buf);
  }

  // Maskable: das Motiv liegt schon innerhalb der Safe Zone (Radius 40 %), deshalb ungeschrumpft.
  for (const size of [192, 512]) {
    await sharp(masterSvg)
      .resize(size, size)
      .removeAlpha()
      .png()
      .toFile(resolve(root, `public/sprechhilfe-bilder/app-icon-maskable-${size}.png`));
  }

  // App Store (1024x1024 opaque, no alpha) & Google Play (512x512 opaque)
  await sharp(masterSvg)
    .resize(1024, 1024)
    .removeAlpha()
    .png()
    .toFile(resolve(root, 'assets/store/ios-app-icon-1024.png'));

  await sharp(masterSvg)
    .resize(512, 512)
    .removeAlpha()
    .png()
    .toFile(resolve(root, 'assets/store/android-play-icon-512.png'));

  // Android Adaptive Icon layers (1080x1080, 66% safe zone)
  await sharp({
    create: { width: 1080, height: 1080, channels: 3, background: '#07549A' },
  })
    .png()
    .toFile(resolve(root, 'assets/store/android-adaptive-background.png'));

  const adaptiveInner = await sharp(fgSvg).resize(712, 712).png().toBuffer();
  await sharp({
    create: { width: 1080, height: 1080, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  })
    .composite([{ input: adaptiveInner, gravity: 'center' }])
    .png()
    .toFile(resolve(root, 'assets/store/android-adaptive-foreground.png'));

  // Social preview / Open Graph (1200x630)
  mkdirSync(resolve(root, 'public/og'), { recursive: true });
  const ogSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630">
    <rect width="1200" height="630" fill="#F4F5F7" />
    <rect x="0" y="0" width="1200" height="16" fill="#07549A" />
    <image x="96" y="192" width="246" height="246" href="data:image/svg+xml;base64,${markSvg.toString('base64')}" />
    <text x="392" y="290" font-family="Inter, system-ui, -apple-system, sans-serif" font-size="76" font-weight="700" fill="#14283D">Tap for Words</text>
    <text x="392" y="365" font-family="Inter, system-ui, -apple-system, sans-serif" font-size="38" font-weight="500" fill="#07549A">Your words. One tap. · Worte per Fingertipp.</text>
    <text x="392" y="435" font-family="Inter, system-ui, -apple-system, sans-serif" font-size="28" font-weight="400" fill="#626F7D">Free communication aid for aphasia · tapforwords.app</text>
  </svg>`;
  await sharp(Buffer.from(ogSvg)).png().toFile(resolve(root, 'public/og/tapforwords-og.png'));

  console.log('Generated favicons, PWA icons, store assets, and OG image.');
}

run();
