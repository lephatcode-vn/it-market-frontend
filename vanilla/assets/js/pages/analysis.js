import { initShell } from '../core/shell.js';
import { esc, $ } from '../core/dom.js';
import { failState, bindRetry } from '../core/states.js';
import { currentTheme } from '../core/theme.js';
import { fetchJSON } from '/lib/fetcher.js';
import { formatNumber } from '/lib/format.js';
import { salaryBars, salaryInsight, skillBars, formatVi } from '/lib/chart-math.js';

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
};

let salary = null;
let role = 'Data';
const salaryHTML = el.salary.innerHTML;

function renderRoles() {
  el.roles.innerHTML = salary.fields
    .map(
      (f) =>
        `<button type="button" data-field="${esc(f.key)}" aria-pressed="${f.key === role}">${esc(f.label)}</button>`,
    )
    .join('');
}

function renderSalary() {
  const field = salary.fields.find((f) => f.key === role);
  const cells = salary.cells[role];
  const { bars } = salaryBars(cells);
  el.role.textContent = field.label;
  if (!el.plot.children.length) {
    el.plot.innerHTML = salary.buckets
      .map(
        () =>
          '<div class="an-col"><b></b><div class="an-col__area"><span class="an-band"></span><span class="an-core"></span></div></div>',
      )
      .join('');
    el.xlabels.innerHTML = salary.buckets
      .map(
        (b) =>
          `<span><span class="lg">${esc(b.label)}</span><span class="sm">${esc(b.short)}</span></span>`,
      )
      .join('');
  }
  [...el.plot.children].forEach((col, i) => {
    const b = bars[i];
    col.querySelector('b').textContent = formatVi(b.median);
    const band = col.querySelector('.an-band');
    band.style.bottom = `${b.bandBottom}px`;
    band.style.height = `${b.bandHeight}px`;
    col.querySelector('.an-core').style.height = `${b.coreHeight}px`;
  });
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
        `<div class="an-row"><span class="an-row__name">${esc(s.name)}</span><span class="an-row__track"><span class="an-row__bar${
          s.tone === 'rising' ? ' an-row__bar--rising' : ''
        }" style="width:${s.width}%"></span></span><span class="an-row__n">${formatNumber(s.n)}</span><span class="an-row__t${
          s.tone === 'down' ? ' an-row__t--down' : ''
        }">${s.trendText}</span></div>`,
    )
    .join('');
  el.pairs.innerHTML = skills.pairs
    .map(
      (p) =>
        `<div class="an-pair"><span class="an-pair__base">${esc(p.label)}</span><span class="an-pair__arrow" aria-hidden="true">→</span>${p.items
          .map((i) => `<span>${esc(i.name)} ${i.pct}%</span>`)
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
  } catch (err) {
    fail(el.salary, err, 'data/salary.json', loadSalary);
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
