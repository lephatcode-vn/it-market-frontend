import { initShell } from '../core/shell.js';
import { esc, $, $all } from '../core/dom.js';
import { failState, bindRetry } from '../core/states.js';
import { newsCard } from '../core/news-view.js';
import { fetchJSON } from '/lib/fetcher.js';
import { formatNumber, formatDecimal, formatSalary, timeAgoLong } from '/lib/format.js';
import { linePoints, monthlyCompare } from '/lib/chart-math.js';
import { loadNews } from '/lib/news.js';
import { fieldIcon, fieldKey, fieldLabel, jobTags } from '/lib/job-badges.js';
import { skillClass, skillIcon } from '/lib/skill-icons.js';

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

function cloud(items) {
  const pad = (s) => (s >= 24 ? '8px 16px' : s >= 16 ? '8px 14px' : '8px 12px');
  return items
    .map(
      (c) =>
        `<span class="t-${esc(c.tone)}" style="font-size:${c.size}px;padding:${pad(c.size)}">${esc(c.name)}${c.rising ? ` ▲${c.trend}%` : c.falling ? ` ▼${Math.abs(c.trend)}%` : ''}</span>`,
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
      ) => `<a class="feat lift fc--${fieldKey(j.field)}" href="/viec-lam?job=${encodeURIComponent(j.slug)}"><span class="feat__mark" aria-hidden="true">${fieldIcon(j.field, 150)}</span><span class="feat__top"><span class="ftile ftile--lg" aria-hidden="true">${fieldIcon(j.field, 24)}</span><span class="feat__who"><span class="flabel">${esc(fieldLabel(j.field))}</span><span class="feat__co">${esc(j.company)}</span></span><span class="feat__ago"><span class="feat__live" aria-hidden="true"></span>${esc(timeAgoLong(j.postedAt, now))}</span></span>
<b class="feat__title">${esc(j.title)}</b><span class="tags">${jobTags(j, j.address)}</span>
<span class="feat__skills">${j.skills.map((s) => `<span class="${skillClass(s)}">${skillIcon(s)}${esc(s)}</span>`).join('')}</span>
<span class="feat__foot"><span class="feat__sal"><small>Mức lương</small><b>${formatSalary(j.salaryMin, j.salaryMax)} tr</b></span><span class="feat__go" aria-hidden="true">→</span></span></a>`,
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
    const home = await fetchJSON('/data/home.json', { cacheKey: 'home-v2', ttl: TTL });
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
    const year = d.getUTCFullYear();
    setAll('[data-year]', String(year));
    setAll('[data-prev-year]', String(year - 1));
    $('[data-range]').innerHTML =
      home.yoyPct == null
        ? ''
        : `${esc(home.monthly[home.monthly.length - 1].label)}: <b>+${formatDecimal(home.yoyPct)}%</b> so với cùng kỳ`;
    const svg = $('[data-monthly]');
    svg.innerHTML = monthlyCompare(home.monthly, home.monthlyPrev, {
      year: String(year),
      prevYear: String(year - 1),
    });
    svg.setAttribute(
      'aria-label',
      `Số tin tuyển dụng theo tháng năm ${year} so với ${year - 1}: ${home.monthly
        .map(
          (m, i) =>
            `${m.label} ${formatNumber(m.count)} (năm trước ${formatNumber(home.monthlyPrev[i].count)})`,
        )
        .join(', ')}.`,
    );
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
