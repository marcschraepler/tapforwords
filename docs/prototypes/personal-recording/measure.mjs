// node docs/prototypes/personal-recording/measure.mjs: runs the prototype in Chromium with a synthetic microphone. No real voice, no real device.
import { chromium } from '@playwright/test';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
const html = readFileSync(new URL('./index.html', import.meta.url));
let policy = 'microphone=(self)';
const srv = createServer((_, r) => { r.setHeader('content-type', 'text/html'); r.setHeader('permissions-policy', policy); r.end(html); }).listen(4990);
const b = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
const c = await b.newContext({ permissions: ['microphone'] }); const p = await c.newPage(); const url = 'http://localhost:4990/';
await p.goto(url); await p.waitForFunction(() => window.p4);
console.log('recorder formats', await p.evaluate(() => ['audio/webm;codecs=opus', 'audio/mp4', 'audio/mp4;codecs=mp4a.40.2', 'audio/ogg;codecs=opus'].map((t) => [t, MediaRecorder.isTypeSupported(t)])));
await c.setOffline(true);
for (const ms of [2000, 5000]) console.log(ms, await p.evaluate(async (ms) => {
  const r = await p4.start(); await new Promise((k) => setTimeout(k, ms)); const raw = await r.stop();
  const t0 = performance.now(); const wav = await p4.toWav(raw); const conv = performance.now() - t0;
  await p4.save(wav); const back = await p4.toBackup(await p4.load()); const again = p4.fromBackup(back);
  const same = (await again.arrayBuffer()).byteLength === wav.size && btoa(String.fromCharCode(...new Uint8Array(await again.arrayBuffer()).slice(0, 5000))) === btoa(String.fromCharCode(...new Uint8Array(await wav.arrayBuffer()).slice(0, 5000)));
  return { type: raw.type, rawKB: +(raw.size / 1024).toFixed(1), wavKB: +(wav.size / 1024).toFixed(1), backupKB: +(back.length / 1024).toFixed(1), convertMs: +conv.toFixed(1), roundtrip: same, played: +(await p4.play(again)).toFixed(2) };
}, ms));
console.log('silence', await p.evaluate(async () => { const v = new Uint8Array(44 + 32000); const d = new DataView(v.buffer); [[0, 'RIFF'], [8, 'WAVEfmt '], [36, 'data']].forEach(([o, s]) => [...s].forEach((x, i) => v[o + i] = x.charCodeAt(0))); d.setUint32(4, 32036, true); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, 16000, true); d.setUint32(28, 32000, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); d.setUint32(40, 32000, true); return p4.toWav(new Blob([v])); }));
console.log('foreign backup rejected', await p.evaluate(() => p4.fromBackup('data:text/html;base64,PGI+') === null));
await c.setOffline(false); await p.reload(); await p.waitForFunction(() => window.p4);
console.log('after reload', await p.locator('#msg').textContent()); await p.click('#del'); await p.waitForTimeout(200); console.log('after delete', await p.locator('#msg').textContent(), await p.evaluate(() => p4.load() .then((x) => x === undefined)));
await p.click('#rec'); await p.waitForTimeout(1500); await p.click('#rec'); await p.waitForTimeout(700); console.log('button flow', await p.locator('#msg').textContent());
policy = 'microphone=()'; await p.reload(); await p.waitForFunction(() => window.p4); await p.click('#rec'); await p.waitForTimeout(300); console.log('current app header microphone=()', await p.locator('#msg').textContent());
await b.close(); srv.close();
