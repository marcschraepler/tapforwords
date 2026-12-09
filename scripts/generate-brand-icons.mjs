import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import sharp from 'sharp';

const root = process.cwd();
const masterSvg = readFileSync(resolve(root, 'src/assets/brand/tapforwords-icon-master.svg'));
const fgSvg = readFileSync(resolve(root, 'src/assets/brand/tapforwords-icon-foreground.svg'));

/** Build a rounded-square browser favicon SVG from the master design. */
const faviconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="64" height="64">
  <rect width="1024" height="1024" rx="224" fill="#07549A" />
  <path d="M492 162c-196 0-352 128-352 288 0 70 30 135 80 185l-24 152c-3 18 15 31 31 23l138-69c40 13 83 20 127 20 196 0 352-128 352-288S688 162 492 162Z" fill="#FFFFFF" />
  <rect x="278" y="286" width="448" height="58" rx="29" fill="#07549A" />
  <rect x="256" y="394" width="402" height="58" rx="29" fill="#07549A" />
  <rect x="256" y="502" width="258" height="58" rx="29" fill="#07549A" />
  <circle cx="628" cy="602" r="82" fill="none" stroke="#8EC5F0" stroke-width="28" />
  <path d="M598 594c0-22 18-40 40-40s40 18 40 40v84c14-9 32-8 44 2 10 8 15 20 15 32 14-5 31-2 42 9 10 10 14 23 13 37 15-3 31 3 41 16 10 13 13 30 10 47l-12 62c-15 74-80 128-156 128h-34c-64 0-121-38-145-97l-38-92c-8-20 1-43 21-51 20-8 43 1 51 21l20 46V594Z" fill="#FFFFFF" stroke="#07549A" stroke-width="26" stroke-linejoin="round" />
</svg>\n`;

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

  // Browser favicons
  writeFileSync(resolve(root, 'public/favicon.svg'), faviconSvg);
  const icoSizes = [16, 32, 48];
  const icoPngs = await Promise.all(
    icoSizes.map(async (size) => ({
      size,
      data: await sharp(Buffer.from(faviconSvg)).resize(size, size).png().toBuffer(),
    })),
  );
  writeFileSync(resolve(root, 'public/favicon.ico'), createIco(icoPngs));

  // Opaque PWA & Apple Touch icons
  for (const size of [180, 192, 512]) {
    const buf = await sharp(masterSvg).resize(size, size).flatten({ background: '#07549A' }).png().toBuffer();
    writeFileSync(resolve(root, `public/sprechhilfe-bilder/app-icon-${size}.png`), buf);
    if (size === 180) writeFileSync(resolve(root, 'public/apple-touch-icon.png'), buf);
  }

  // Maskable 512x512 (72% safe zone)
  const maskableInner = await sharp(fgSvg).resize(368, 368).png().toBuffer();
  await sharp({
    create: { width: 512, height: 512, channels: 3, background: '#07549A' },
  })
    .composite([{ input: maskableInner, gravity: 'center' }])
    .png()
    .toFile(resolve(root, 'public/sprechhilfe-bilder/app-icon-maskable-512.png'));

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
    <g transform="translate(96, 175) scale(0.24)">
      <rect width="1024" height="1024" rx="224" fill="#07549A" />
      <path d="M492 162c-196 0-352 128-352 288 0 70 30 135 80 185l-24 152c-3 18 15 31 31 23l138-69c40 13 83 20 127 20 196 0 352-128 352-288S688 162 492 162Z" fill="#FFFFFF" />
      <rect x="278" y="286" width="448" height="58" rx="29" fill="#07549A" />
      <rect x="256" y="394" width="402" height="58" rx="29" fill="#07549A" />
      <rect x="256" y="502" width="258" height="58" rx="29" fill="#07549A" />
      <circle cx="628" cy="602" r="82" fill="none" stroke="#8EC5F0" stroke-width="28" />
      <path d="M598 594c0-22 18-40 40-40s40 18 40 40v84c14-9 32-8 44 2 10 8 15 20 15 32 14-5 31-2 42 9 10 10 14 23 13 37 15-3 31 3 41 16 10 13 13 30 10 47l-12 62c-15 74-80 128-156 128h-34c-64 0-121-38-145-97l-38-92c-8-20 1-43 21-51 20-8 43 1 51 21l20 46V594Z" fill="#FFFFFF" stroke="#07549A" stroke-width="26" stroke-linejoin="round" />
    </g>
    <text x="392" y="290" font-family="Inter, system-ui, -apple-system, sans-serif" font-size="76" font-weight="700" fill="#14283D">Tap for Words</text>
    <text x="392" y="365" font-family="Inter, system-ui, -apple-system, sans-serif" font-size="38" font-weight="500" fill="#07549A">Your words. One tap. · Worte per Fingertipp.</text>
    <text x="392" y="435" font-family="Inter, system-ui, -apple-system, sans-serif" font-size="28" font-weight="400" fill="#626F7D">Free communication aid for aphasia · tapforwords.app</text>
  </svg>`;
  await sharp(Buffer.from(ogSvg)).png().toFile(resolve(root, 'public/og/tapforwords-og.png'));

  console.log('Generated favicons, PWA icons, store assets, and OG image.');
}

run();
