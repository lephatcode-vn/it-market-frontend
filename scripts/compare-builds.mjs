import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
const OUT = 'test-results/compare/';
mkdirSync(OUT, { recursive: true });
const pages = process.argv.slice(2).length
  ? process.argv.slice(2)
  : [
      '',
      'viec-lam',
      'viec-lam?chip=data&job=senior-data-engineer-spark-airflow-mekong-data-lab',
      'phan-tich',
      'tin-ai',
      'trang-thai',
      'khong-co',
    ];
const b = await chromium.launch();
const shot = async (base, path, theme, w) => {
  const ctx = await b.newContext({ viewport: { width: w, height: w > 760 ? 1000 : 844 } });
  await ctx.addInitScript((t) => {
    localStorage.setItem('itm-theme', t);
  }, theme);
  const p = await ctx.newPage();
  await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  await p.route('**/api/news', (r) => r.abort());
  await p.goto(base + '/' + path, { waitUntil: 'networkidle' });
  await p.addStyleTag({
    content:
      '*{animation:none!important;transition:none!important;caret-color:transparent!important}',
  });
  await p.waitForTimeout(400);
  const buf = await p.screenshot({ fullPage: true });
  await ctx.close();
  return buf;
};
const cmpPage = await (await b.newContext()).newPage();
for (const path of pages)
  for (const theme of ['dark', 'light'])
    for (const w of [1440, 390]) {
      const a = await shot('http://localhost:4173', path, theme, w);
      const v = await shot('http://localhost:4174', path, theme, w);
      const res = await cmpPage.evaluate(
        async ([a, v]) => {
          const load = (s) =>
            new Promise((r) => {
              const i = new Image();
              i.onload = () => r(i);
              i.src = 'data:image/png;base64,' + s;
            });
          const [ia, iv] = await Promise.all([load(a), load(v)]);
          const W = Math.max(ia.width, iv.width),
            H = Math.max(ia.height, iv.height);
          const ca = document.createElement('canvas');
          ca.width = W;
          ca.height = H;
          const x = ca.getContext('2d');
          x.drawImage(ia, 0, 0);
          const da = x.getImageData(0, 0, W, H).data;
          x.clearRect(0, 0, W, H);
          x.drawImage(iv, 0, 0);
          const dv = x.getImageData(0, 0, W, H).data;
          let diff = 0;
          let firstY = -1;
          for (let i = 0; i < da.length; i += 4) {
            if (
              Math.abs(da[i] - dv[i]) +
                Math.abs(da[i + 1] - dv[i + 1]) +
                Math.abs(da[i + 2] - dv[i + 2]) >
              60
            ) {
              diff++;
              if (firstY < 0) firstY = Math.floor(i / 4 / W);
            }
          }
          return { ha: ia.height, hv: iv.height, pct: (diff / (W * H)) * 100, firstY };
        },
        [a.toString('base64'), v.toString('base64')],
      );
      const name = `${(path || 'home').replace(/[^a-z-]/g, '_').slice(0, 20)}-${theme}-${w}`;
      if (res.pct > 0.3 || res.ha !== res.hv) {
        writeFileSync(OUT + name + '-a.png', a);
        writeFileSync(OUT + name + '-v.png', v);
      }
      console.log(
        name.padEnd(36),
        `h ${res.ha}/${res.hv}`,
        `diff ${res.pct.toFixed(2)}%`,
        `firstY ${res.firstY}`,
      );
    }
await b.close();
