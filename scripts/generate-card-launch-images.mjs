/**
 * Images for announcing the aphasia card, from real screenshots of the finished build, never drawn by hand.
 * Run after `npm run build`: node --experimental-strip-types scripts/generate-card-launch-images.mjs
 */
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

const PORT = 4629;
const TARGET = 'docs/launch/aphasia-card';
const LINES = {
  en: ['Your free digital aphasia card', 'Show others what helps you communicate.', 'tapforwords.app/my-card', 'Free. No ads. No sign-up.'],
  de: ['Ihr kostenloser digitaler Aphasie-Ausweis', 'Zeigen Sie anderen, was Ihnen beim Kommunizieren hilft.', 'tapforwords.app/de/my-card', 'Kostenlos. Werbefrei. Ohne Anmeldung.'],
  fr: ['Votre carte d’aphasie numérique gratuite', 'Montrez aux autres ce qui vous aide à communiquer.', 'tapforwords.app/fr/my-card', 'Gratuite. Sans publicité. Sans inscription.'],
};
const SIZES = [['portrait', 1080, 1350], ['story', 1080, 1920], ['wide', 1200, 630]];

mkdirSync(TARGET, { recursive: true });
const server = spawn(process.execPath, ['e2e/server.mjs'], { env: { ...process.env, E2E_DIST: 'dist', E2E_PORT: String(PORT) } });
const browser = await chromium.launch();
try {
  for (let i = 0; i < 50 && !(await fetch(`http://localhost:${PORT}/`).then((r) => r.ok, () => false)); i++) await new Promise((r) => setTimeout(r, 100));
  for (const [language, [title, text, address, free]] of Object.entries(LINES)) {
    // The conversation view with its buttons, not the bare card: it could be paper otherwise.
    const phone = await browser.newPage({ viewport: { width: 375, height: 720 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
    // The short explanation of the app itself: the long one is unreadable at the size of a post.
    await phone.addInitScript(() => localStorage.setItem('navigator-sprechhilfe-karte', JSON.stringify({ kopf: 'schwerfallen', eigen: '', schwer: [], bitten: ['zeit', 'langsam', 'jaNein'], eigeneBitte: '', dank: false, name: '', kontaktName: '', kontaktTelefon: '', aufSperrbild: false })));
    await phone.goto(`http://localhost:${PORT}/${language === 'en' ? '' : `${language}/`}my-card/`);
    await phone.waitForTimeout(600);
    const card = (await phone.screenshot()).toString('base64');
    await phone.close();
    for (const [name, width, height] of SIZES) {
      const wide = width > height;
      const page = await browser.newPage({ viewport: { width, height } });
      await page.setContent(`<!doctype html><html lang="${language}"><style>
        body { margin: 0; width: ${width}px; height: ${height}px; box-sizing: border-box; padding: ${wide ? '48px 64px' : name === 'story' ? '220px 80px' : '56px 64px'}; display: flex; flex-direction: ${wide ? 'row' : 'column'}; align-items: center; justify-content: space-between; gap: 32px; background: #f2f4f8; color: #14283d; font-family: -apple-system, Inter, sans-serif; border-top: 14px solid #07549a; }
        div { ${wide ? 'flex: 1' : 'text-align: center'}; } h1 { text-wrap: balance; margin: 0 0 20px; font-size: ${wide ? 52 : 72}px; line-height: 1.12; } p { text-wrap: balance; margin: 0; font-size: ${wide ? 27 : 38}px; line-height: 1.35; }
        .free { text-wrap: balance; margin-top: 20px; color: #07549a; font-weight: 700; } .address { margin-top: 12px; font-weight: 700; }
        img { ${wide ? 'height: 540px' : `height: ${name === 'story' ? 960 : 760}px`}; border: 10px solid #14283d; border-radius: 44px; box-shadow: 0 10px 40px #14283d33; }
      </style><div><h1>${title}</h1><p>${text}</p>${wide ? `<p class="free">${free}</p><p class="address">${address}</p>` : ''}</div><img alt="" src="data:image/png;base64,${card}">${wide ? '' : `<div><p class="free" style="margin:0">${free}</p><p class="address">${address}</p></div>`}</html>`);
      await page.waitForTimeout(100);
      await page.screenshot({ path: join(TARGET, `${language}-${name}-${width}x${height}.png`) });
      await page.close();
    }
  }
} finally {
  await browser.close();
  server.kill();
}
