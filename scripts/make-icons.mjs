import { chromium } from 'playwright';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'shared', 'static');
const font = (pkg, file) =>
  `url(data:font/woff2;base64,${readFileSync(join(ROOT, 'node_modules', pkg, 'files', file)).toString('base64')})`;
const css = `
@font-face{font-family:Lexend;font-weight:100 900;src:${font('@fontsource-variable/lexend', 'lexend-latin-wght-normal.woff2')}}
@font-face{font-family:BVP;font-weight:900;src:${font('@fontsource/be-vietnam-pro', 'be-vietnam-pro-latin-900-normal.woff2')};unicode-range:U+0000-00FF}
@font-face{font-family:BVP;font-weight:900;src:${font('@fontsource/be-vietnam-pro', 'be-vietnam-pro-vietnamese-900-normal.woff2')};unicode-range:U+0102-0103,U+0110-0111,U+01AF-01B0,U+0300-0323,U+1EA0-1EF9}
@font-face{font-family:BVP;font-weight:500;src:${font('@fontsource/be-vietnam-pro', 'be-vietnam-pro-latin-500-normal.woff2')}}
*{margin:0;box-sizing:border-box}body{background:transparent}`;

function logo(size, { radius = 0.31, pad = 0 } = {}) {
  const inner = size - pad * 2;
  return `<div style="width:${size}px;height:${size}px;display:grid;place-items:center;background:${pad ? '#061226' : 'transparent'}">
<div style="width:${inner}px;height:${inner}px;border-radius:${Math.round(inner * radius)}px;background:#4C8DFF;display:grid;place-items:center;font:800 ${Math.round(inner * 0.42)}px Lexend;color:#04101F;letter-spacing:-0.02em">IT</div></div>`;
}

const og = `<div style="width:1200px;height:630px;position:relative;overflow:hidden;background:#061226;font-family:BVP;color:#E6EEFB">
<div style="position:absolute;inset:0;background:radial-gradient(circle at 78% 46%,rgba(76,141,255,.3),transparent 42%),repeating-radial-gradient(circle at 78% 46%,rgba(141,184,255,.14) 0 1px,transparent 1px 64px)"></div>
<div style="position:absolute;left:72px;top:64px;display:flex;align-items:center;gap:16px"><div style="width:64px;height:64px;border-radius:20px;background:#4C8DFF;display:grid;place-items:center;font:800 28px Lexend;color:#04101F;box-shadow:0 0 30px rgba(76,141,255,.5)">IT</div><div style="font:700 36px Lexend">ITMarket</div></div>
<div style="position:absolute;left:72px;top:178px;padding-top:14px;font:900 124px/1.02 BVP;letter-spacing:-4px;background-image:radial-gradient(circle,#EAF2FF 44%,transparent 48%);background-size:8px 8px;-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 0 14px rgba(76,141,255,.55))">LẶN SÂU<br>THỊ TRƯỜNG IT</div>
<div style="position:absolute;left:72px;bottom:60px;font:500 28px BVP;color:#A9BCDB">Xu hướng tuyển dụng · mức lương · kỹ năng IT tại Việt Nam</div></div>`;

function ico(png) {
  const header = Buffer.alloc(22);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(1, 4);
  header.writeUInt8(32, 6);
  header.writeUInt8(32, 7);
  header.writeUInt8(0, 8);
  header.writeUInt8(0, 9);
  header.writeUInt16LE(1, 10);
  header.writeUInt16LE(32, 12);
  header.writeUInt32LE(png.length, 14);
  header.writeUInt32LE(22, 18);
  return Buffer.concat([header, png]);
}

const browser = await chromium.launch();
const page = await browser.newPage();
async function shot(html, w, h, file, transparent = true) {
  await page.setViewportSize({ width: w, height: h });
  await page.setContent(`<style>${css}</style>${html}`);
  await page.evaluate(() => document.fonts.ready);
  const buf = await page.screenshot({
    omitBackground: transparent,
    clip: { x: 0, y: 0, width: w, height: h },
  });
  if (file) writeFileSync(join(OUT, file), buf);
  return buf;
}
const p32 = await shot(logo(32), 32, 32, null);
writeFileSync(join(OUT, 'favicon.ico'), ico(p32));
await shot(
  logo(180).replace('background:transparent', 'background:#061226'),
  180,
  180,
  'apple-touch-icon.png',
  false,
);
await shot(logo(192), 192, 192, 'icons/192.png');
await shot(logo(512), 512, 512, 'icons/512.png');
await shot(logo(512, { pad: 72, radius: 0.3 }), 512, 512, 'icons/512-maskable.png', false);
await shot(og, 1200, 630, 'og.png', false);
await browser.close();
console.log('make-icons: xong');
