import { initShell } from '../core/shell.js';
import { esc, $, $all } from '../core/dom.js';
import { failState, bindRetry } from '../core/states.js';
import { newsCard } from '../core/news-view.js';
import { fetchJSON } from '/lib/fetcher.js';
import { formatNumber, formatDecimal, formatSalary, timeAgoLong } from '/lib/format.js';
import { linePoints, pathFrom, areaFrom } from '/lib/chart-math.js';
import { loadNews } from '/lib/news.js';

initShell();

const TTL = 3600000;
const LEVEL_COLORS = ['--bar1', '--bar2', '--pr', '--pr2'];
const REGION_COLORS = ['--pr', '--bar2', '--ac', '--s3'];
const NS = 'http://www.w3.org/2000/svg';

$('[data-search]').addEventListener('submit', (e) => {
  e.preventDefault();
  const q = $('#hq').value.trim();
  location.href = q ? `/viec-lam?q=${encodeURIComponent(q)}` : '/viec-lam';
});

function setAll(sel, text) {
  $all(sel).forEach((n) => (n.textContent = text));
}

function spark(values) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const r = max - min || 1;
  const pts = linePoints(values, {
    width: 190,
    height: 70,
    min: min - (r * 12) / 48,
    max: max + (r * 10) / 48,
  });
  $('[data-spark] polyline').setAttribute('points', pts.map((p) => `${p.x},${p.y}`).join(' '));
}

function streak(months) {
  let n = 0;
  for (let i = months.length - 1; i > 0 && months[i].count > months[i - 1].count; i--) n++;
  return n;
}

function monthlyChart(svg, monthly) {
  const values = monthly.map((m) => m.count);
  const step = 300;
  const lo = Math.floor(Math.min(...values) / step) * step;
  const ticks = [lo + 2 * step, lo + step, lo];
  const pts = linePoints(values, { width: 760, height: 230, min: lo - 300, max: lo + 850 });
  const last = pts[pts.length - 1];
  const mid = Math.floor((monthly.length - 1) / 2);
  svg.innerHTML = `<defs><linearGradient id="home-fill" x1="0" y1="0" x2="0" y2="1"><stop class="stop" offset="0" stop-opacity=".35"/><stop class="stop" offset="1" stop-opacity="0"/></linearGradient></defs>
<g class="grid" stroke-width="1">${[50, 110, 170].map((y) => `<line x1="0" y1="${y}" x2="760" y2="${y}"/>`).join('')}</g>
<g class="axis">${ticks.map((t, i) => `<text x="0" y="${44 + i * 60}">${formatNumber(t)}</text>`).join('')}</g>
<path d="${areaFrom(pts, 230)}" fill="url(#home-fill)"/>
<path class="line" d="${pathFrom(pts)}" fill="none" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>
<circle class="last" cx="${last.x}" cy="${last.y}" r="7"/>
<text class="last-label" x="${last.x - 14}" y="${last.y - 16}" text-anchor="end">${formatNumber(values[values.length - 1])}</text>
<g class="axis axis--x"><text x="4" y="222">${esc(monthly[0].label)}</text><text x="${pts[mid].x - 10}" y="222">${esc(monthly[mid].label)}</text><text x="728" y="222">${esc(monthly[monthly.length - 1].label)}</text></g>`;
  svg.setAttribute(
    'aria-label',
    `Số tin tuyển dụng theo tháng năm 2026: ${monthly.map((m) => `${m.label} ${formatNumber(m.count)}`).join(', ')}.`,
  );
}

function cloud(items) {
  const pad = (s) => (s >= 24 ? '8px 16px' : s >= 16 ? '8px 14px' : '8px 12px');
  return items
    .map(
      (c) =>
        `<span class="t-${esc(c.tone)}" style="font-size:${c.size}px;padding:${pad(c.size)}">${esc(c.name)}${c.rising ? ' ▲' : ''}</span>`,
    )
    .join('');
}

function levels(list) {
  const max = Math.max(...list.map((l) => l.median));
  return list
    .map(
      (l, i) =>
        `<div class="level"><span>${esc(l.level)}</span><span class="level__bar" style="width:${Math.round((l.median / max) * 82)}%;background:var(${LEVEL_COLORS[i % 4]})"></span><b>${formatDecimal(l.median, l.median % 1 ? 1 : 0)}tr</b></div>`,
    )
    .join('');
}

function donut(regions) {
  let acc = 0;
  const stops = regions.map((r, i) => {
    acc += r.pct;
    return `var(${REGION_COLORS[i % 4]}) 0 ${acc}%`;
  });
  const el = $('[data-donut]');
  el.style.background = `conic-gradient(${stops.join(',')})`;
  el.setAttribute('aria-label', regions.map((r) => `${r.label} ${r.pct}%`).join(', '));
  $('[data-legend]').innerHTML = regions
    .map((r, i) =>
      i === regions.length - 1
        ? `<span class="muted">● ${esc(r.label)} ${r.pct}% · ${formatNumber(r.count)} tin</span>`
        : `<span><b style="color:var(${REGION_COLORS[i]})">●</b> ${esc(r.label)} <b>${r.pct}%</b> · ${formatNumber(r.count)} tin</span>`,
    )
    .join('');
}

function featured(list, now) {
  return list
    .map(
      (
        j,
      ) => `<a class="feat lift" href="/viec-lam?job=${encodeURIComponent(j.slug)}"><span class="feat__meta"><span>${esc(j.level)} · ${esc(j.workMode)}</span><span>${esc(timeAgoLong(j.postedAt, now))}</span></span>
<b class="feat__title">${esc(j.title)}</b><span class="feat__co">${esc(j.company)} · ${esc(j.address)}</span>
<span class="feat__foot"><span>${j.skills.map(esc).join(' · ')}</span><b>${formatSalary(j.salaryMin, j.salaryMax)}tr</b></span></a>`,
    )
    .join('');
}

function skeletons() {
  $('[data-featured]').innerHTML =
    '<div class="feat" aria-hidden="true"><span class="sk" style="height:14px;width:50%"></span><span class="sk" style="height:22px;width:85%"></span><span class="sk" style="height:14px;width:60%"></span></div>'.repeat(
      3,
    );
  $('[data-news]').innerHTML =
    '<div class="news-card" aria-hidden="true"><span class="news-card__img sk" style="border-radius:0"></span><span class="news-card__body"><span class="sk" style="height:12px;width:40%"></span><span class="sk" style="height:18px;width:90%"></span></span></div>'.repeat(
      3,
    );
}

async function loadHome() {
  try {
    const [home, monthly] = await Promise.all([
      fetchJSON('/data/home.json', { cacheKey: 'home', ttl: TTL }),
      fetchJSON('/data/monthly.json', { cacheKey: 'monthly', ttl: TTL }),
    ]);
    const now = new Date(home.updatedAt).getTime();
    const d = new Date(now + 7 * 3600000);
    const hh = String(d.getUTCHours()).padStart(2, '0');
    const mm = String(d.getUTCMinutes()).padStart(2, '0');
    setAll(
      '[data-updated]',
      `${hh}:${mm} · ${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${d.getUTCFullYear()}`,
    );
    setAll('[data-open]', formatNumber(home.openJobs));
    setAll('[data-month]', String(home.kpi.month));
    setAll('[data-kpi-month]', String(home.kpi.month));
    $('[data-kpi-count]').textContent = String(home.kpi.count);
    spark(home.kpi.spark);
    $('[data-kpi-growth]').textContent =
      `▲ ${formatDecimal(home.kpi.growthPct)}% so với tháng ${home.kpi.month - 1} (${formatNumber(home.kpi.prevCount)} tin)`;
    $('[data-median]').textContent = formatDecimal(
      home.salary.median,
      home.salary.median % 1 ? 1 : 0,
    );
    $('[data-median-note]').textContent =
      `${home.salary.delta >= 0 ? 'tăng' : 'giảm'} ${formatDecimal(Math.abs(home.salary.delta))} tr so với quý II`;
    $('[data-fast]').textContent = home.fastest.label;
    $('[data-fast-note]').textContent = `+${home.fastest.pct}% so với đầu năm`;
    $('[data-streak]').textContent = String(streak(monthly.months));
    $('[data-range]').textContent =
      `${home.monthly[0].label} → ${home.monthly[home.monthly.length - 1].label}/${d.getUTCFullYear()}`;
    monthlyChart($('[data-monthly]'), home.monthly);
    $('[data-cloud]').innerHTML = cloud(home.cloud);
    $('[data-levels]').innerHTML = levels(home.levels);
    $('[data-ratio]').textContent =
      `Senior nhận gấp ~${formatDecimal(home.seniorJuniorRatio)} lần Junior.`;
    donut(home.regions);
    $('[data-featured]').innerHTML = featured(home.featured, now);
  } catch (err) {
    const box = $('[data-summary]');
    box.innerHTML = failState(err, { file: 'data/home.json' });
    $('[data-featured]').innerHTML = '';
    bindRetry(box, () => location.reload());
  }
}

async function loadNewsBlock() {
  const box = $('[data-news]');
  try {
    const news = await loadNews(fetchJSON);
    box.innerHTML = news.articles
      .slice(0, 3)
      .map((a, i) => newsCard(a, i, Date.now()))
      .join('');
    $('[data-news-note]').textContent = news.sample
      ? 'Đang hiển thị bài mẫu vì chưa kết nối được API tin tức.'
      : `Nguồn: ${news.label === 'GNEWS' ? 'GNews' : 'Hacker News'} · làm mới mỗi 30 phút.`;
  } catch (err) {
    box.innerHTML = failState(err, { title: 'Không tải được tin AI', file: 'api/news' });
    bindRetry(box, loadNewsBlock);
  }
}

skeletons();
loadHome();
loadNewsBlock();
