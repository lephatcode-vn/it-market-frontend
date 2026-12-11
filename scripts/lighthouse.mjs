import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import lighthouse from 'lighthouse';

const base = process.argv[2] || 'http://localhost:4173';
const outDir = process.argv[3] || 'lighthouse';
const pages = (process.argv[5] || '/,/viec-lam,/phan-tich,/tin-ai').split(',');
const port = 9333;
const runs = Number(process.argv[4] || 3);
mkdirSync(outDir, { recursive: true });

const rows = [];
async function audit(url) {
  const browser = await chromium.launch({ args: [`--remote-debugging-port=${port}`] });
  const result = await lighthouse(url, {
    port,
    output: 'html',
    logLevel: 'error',
    onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'],
  });
  await browser.close();
  return result;
}

for (const p of pages) {
  const all = [];
  for (let i = 0; i < runs; i++) all.push(await audit(base + p));
  all.sort((a, b) => a.lhr.categories.performance.score - b.lhr.categories.performance.score);
  const result = all[Math.floor(all.length / 2)];
  const name = p === '/' ? 'trang-chu' : p.slice(1);
  writeFileSync(join(outDir, `${name}.html`), result.report);
  const c = result.lhr.categories;
  const s = (k) => Math.round(c[k].score * 100);
  const failed = Object.values(result.lhr.audits)
    .filter(
      (a) =>
        a.score !== null &&
        a.score < 0.9 &&
        a.scoreDisplayMode !== 'informative' &&
        a.scoreDisplayMode !== 'manual',
    )
    .map((a) => `${a.id}:${a.displayValue || a.score}`);
  rows.push({
    page: p,
    perf: s('performance'),
    a11y: s('accessibility'),
    bp: s('best-practices'),
    seo: s('seo'),
    failed: failed.join(', '),
  });
}
console.table(rows.map(({ failed, ...r }) => r));
for (const r of rows) console.log(r.page, '→', r.failed);
writeFileSync(join(outDir, 'summary.json'), JSON.stringify(rows, null, 2));
