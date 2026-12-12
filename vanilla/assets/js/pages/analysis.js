import { initShell } from '../core/shell.js';
import { esc, $ } from '../core/dom.js';
import { failState, bindRetry } from '../core/states.js';
import { currentTheme } from '../core/theme.js';
import { fetchJSON } from '/lib/fetcher.js';
import { formatNumber } from '/lib/format.js';
import { salaryChart, salaryInsight, skillBars, formatVi } from '/lib/chart-math.js';
import { skillClass, skillIcon } from '/lib/skill-icons.js';
import { salaryTableHTML, nextSort } from '/lib/salary-table.js';
import { fieldIcon, fieldKey } from '/lib/job-badges.js';

initShell();

const TTL = 3600000;
const el = {
  total: $('[data-total]'),
  period: $('[data-period]'),
  updated: $('[data-updated]'),
  role: $('[data-role]'),
  roles: $('[data-roles]'),
  salary: $('[data-salary]'),
  plot: $('[data-plot]'),
  xlabels: $('[data-xlabels]'),
  start: $('[data-start]'),
  five: $('[data-five]'),
  insight: $('[data-insight]'),
  skills: $('[data-skills]'),
  top: $('[data-top]'),
  pairs: $('[data-pairs]'),
  pairNote: $('[data-pair-note]'),
  map: $('[data-map]'),
  regions: $('[data-regions]'),
  table: $('[data-table]'),
};

let salary = null;
let role = 'Data';
let tableSort = { sort: null, dir: 'desc' };

const tableIcon = (key) => `<span class="ftile fc--${fieldKey(key)}">${fieldIcon(key, 16)}</span>`;

function renderTable(focusKey) {
  if (!salary) return;
  if (!salary.fields.length) {
    el.table.innerHTML = '<p class="an-tbl__empty">Chưa có dữ liệu lương để lập bảng.</p>';
    return;
  }
  el.table.innerHTML = salaryTableHTML(salary, { ...tableSort, current: role }, tableIcon);
  if (focusKey) el.table.querySelector(`[data-sort="${focusKey}"]`)?.focus();
}

el.table.addEventListener('click', (e) => {
  const b = e.target.closest('[data-sort]');
  if (!b) return;
  tableSort = nextSort(tableSort, b.dataset.sort);
  renderTable(b.dataset.sort);
});
const salaryHTML = el.salary.innerHTML;

function renderRoles() {
  el.roles.innerHTML = salary.fields
    .map(
      (f) =>
        `<button type="button" data-field="${esc(f.key)}" aria-pressed="${f.key === role}">${esc(f.label)}</button>`,
    )
    .join('');
}

let plotW = 0;
const plotObserver =
  'ResizeObserver' in window
    ? new ResizeObserver(() => {
        const w = el.plot.clientWidth;
        if (w && Math.abs(w - plotW) > 4) drawPlot();
      })
    : null;

function drawPlot() {
  if (!salary) return;
  plotW = el.plot.clientWidth || 760;
  el.plot.innerHTML = salaryChart(salary, role, { width: plotW });
}

function renderSalary() {
  const field = salary.fields.find((f) => f.key === role);
  const cells = salary.cells[role];
  el.role.textContent = field.label;
  drawPlot();
  el.plot.setAttribute(
    'aria-label',
    `Lương trung vị ${field.label} theo năm kinh nghiệm: ${salary.buckets
      .map(
        (b, i) =>
          `${b.label} ${formatVi(cells[i].p50)} triệu (25–75%: ${formatVi(cells[i].p25)}–${formatVi(cells[i].p75)})`,
      )
      .join('; ')}.`,
  );
  const ins = salaryInsight(field.label, cells);
  el.start.textContent = formatVi(ins.start);
  el.five.textContent = formatVi(ins.five);
  el.insight.textContent = ins.text;
  renderTable();
}

el.roles.addEventListener('click', (e) => {
  const b = e.target.closest('[data-field]');
  if (!b || b.dataset.field === role) return;
  role = b.dataset.field;
  el.roles
    .querySelectorAll('[data-field]')
    .forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.field === role)));
  renderSalary();
});

function renderSkills(skills) {
  el.top.innerHTML = skillBars(skills.top8)
    .map(
      (s) =>
        `<div class="an-row ${skillClass(s.name)}"><span class="an-row__name">${skillIcon(s.name)}${esc(s.name)}</span><span class="an-row__track"><span class="an-row__bar" style="width:${s.width}%"></span></span><span class="an-row__n">${formatNumber(s.n)}</span><span class="an-row__t${
          s.tone === 'down' ? ' an-row__t--down' : ''
        }">${s.trendText}</span></div>`,
    )
    .join('');
  el.pairs.innerHTML = skills.pairs
    .map(
      (p) =>
        `<div class="an-pair"><span class="an-pair__base ${skillClass(p.base)}">${skillIcon(p.base)}${esc(p.label)}</span><span class="an-pair__arrow" aria-hidden="true">→</span>${p.items
          .map(
            (i) =>
              `<span class="${skillClass(i.name)}">${skillIcon(i.name)}${esc(i.name)} ${i.pct}%</span>`,
          )
          .join('')}</div>`,
    )
    .join('');
  const first = skills.pairs[0];
  el.pairNote.textContent = `Đọc: trong các tin yêu cầu ${first.label}, ${first.items[0].pct}% cũng yêu cầu ${first.items[0].name}.`;
}

function renderRegions(geo) {
  el.regions.innerHTML = geo.regions
    .map(
      (r) =>
        `<div class="an-region"><span><b>${esc(r.label)}</b>${
          r.leading.length ? `<br><small>${r.leading.map(esc).join(', ')}</small>` : ''
        }</span><b>${r.pct}%</b></div>`,
    )
    .join('');
}

function skeletonRows() {
  el.top.innerHTML = '<span class="sk" style="height:12px"></span>'.repeat(8);
  el.regions.innerHTML =
    '<div class="an-region"><span class="sk" style="width:60%;height:16px"></span></div>'.repeat(4);
}

function fail(container, err, file, retry) {
  container.innerHTML = failState(err, { file });
  bindRetry(container, retry);
}

async function loadMeta() {
  try {
    const meta = await fetchJSON('/data/meta.json', { cacheKey: 'meta', ttl: TTL });
    el.total.textContent = formatNumber(meta.openJobs);
    el.updated.textContent = meta.updatedLabel.split(' · ')[0];
  } catch {
    el.total.textContent = '';
  }
}

async function loadSalary() {
  try {
    salary = await fetchJSON('/data/salary.json', { cacheKey: 'salary', ttl: TTL });
    if (!el.plot.isConnected) {
      el.salary.innerHTML = salaryHTML;
      Object.assign(el, {
        plot: $('[data-plot]'),
        xlabels: $('[data-xlabels]'),
        start: $('[data-start]'),
        five: $('[data-five]'),
        insight: $('[data-insight]'),
      });
    }
    el.period.textContent = salary.period.toLowerCase();
    renderRoles();
    renderSalary();
    if (plotObserver) {
      plotObserver.disconnect();
      plotObserver.observe(el.plot);
    }
  } catch (err) {
    fail(el.salary, err, 'data/salary.json', loadSalary);
    fail(el.table, err, 'data/salary.json', loadSalary);
  }
}

const skillsHTML = el.skills.innerHTML;
async function loadSkills() {
  try {
    const skills = await fetchJSON('/data/skills.json', { cacheKey: 'skills', ttl: TTL });
    if (!el.top.isConnected) {
      el.skills.innerHTML = skillsHTML;
      Object.assign(el, {
        top: $('[data-top]'),
        pairs: $('[data-pairs]'),
        pairNote: $('[data-pair-note]'),
      });
    }
    renderSkills(skills);
  } catch (err) {
    fail(el.skills, err, 'data/skills.json', loadSkills);
  }
}

async function loadGeo() {
  try {
    const geo = await fetchJSON('/data/geo.json', { cacheKey: 'geo', ttl: TTL });
    renderRegions(geo);
  } catch (err) {
    fail(el.regions, err, 'data/geo.json', loadGeo);
  }
}

function initMap() {
  el.map.src = `/map/?theme=${currentTheme()}`;
}

function initNav() {
  const links = [...document.querySelectorAll('.an-nav a')];
  const set = (id) =>
    links.forEach((a) =>
      a.setAttribute('aria-current', String(a.getAttribute('href') === `#${id}`)),
    );
  if (!('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver(
    (entries) => {
      const vis = entries
        .filter((e) => e.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (vis[0]) set(vis[0].target.id);
    },
    { rootMargin: '-30% 0px -60% 0px' },
  );
  document.querySelectorAll('.an-sec').forEach((s) => io.observe(s));
}

skeletonRows();
initMap();
initNav();
loadMeta();
loadSalary();
loadSkills();
loadGeo();
