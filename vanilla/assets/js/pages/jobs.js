import { initShell } from '../core/shell.js';
import { esc, $, debounce } from '../core/dom.js';
import { failState, bindRetry } from '../core/states.js';
import { toast } from '../core/toast.js';
import { fetchJSON, isAbort } from '/lib/fetcher.js';
import { formatNumber, formatSalary, timeAgo } from '/lib/format.js';
import {
  CHIPS,
  buildIndex,
  filterJobs,
  paginate,
  pageList,
  filterLabel,
  PAGE_SIZE,
  pageSizeFor,
} from '/lib/filter.js';
import { readState, writeState } from '/lib/url-state.js';
import { fieldIcon, fieldKey, fieldLabel, jobTags } from '/lib/job-badges.js';

initShell();

const TTL = 3600000;
const CITY_LABEL = { 'TP.HCM': 'TP.HCM', 'Hà Nội': 'Hà Nội', 'Đà Nẵng': 'Đà Nẵng' };
const TABS = [
  ['tong', 'Tổng quan'],
  ['kn', 'Yêu cầu'],
  ['luong', 'Lương & phúc lợi'],
  ['cty', 'Công ty'],
];
const SAVED_KEY = 'itm-saved';

const el = {
  open: $('[data-open-jobs]'),
  updated: $('[data-updated]'),
  form: $('[data-filter]'),
  q: $('#q'),
  city: $('#city'),
  sort: $('#sort'),
  per: $('#per'),
  chips: $('[data-chips]'),
  clear: $('[data-clear]'),
  count: $('[data-count]'),
  grid: $('[data-grid]'),
  pager: $('[data-pager]'),
  drawer: $('[data-drawer]'),
  scrim: $('[data-scrim]'),
};

let state = readState(location.search);
let index = [];
let companies = new Map();
let now = Date.now();
let results = [];
let tab = 'tong';
let lastFocus = null;
let detailCtrl = null;
const mq = window.matchMedia('(max-width: 760px)');
let cols = 0;

function gridCols() {
  const t = getComputedStyle(el.grid).gridTemplateColumns;
  return t && t !== 'none' ? t.trim().split(/\s+/).length : 1;
}

function pageSize() {
  if (!cols) cols = gridCols();
  return pageSizeFor(cols, state.n);
}

function skeletonCards() {
  const card = `<div class="jc jc--sk" aria-hidden="true"><span class="sk" style="width:60%"></span><span class="sk" style="width:85%;height:20px"></span><span class="sk" style="width:50%"></span><span class="sk" style="width:100%;margin-top:auto"></span></div>`;
  el.grid.innerHTML = card.repeat(PAGE_SIZE);
}

function renderChips() {
  el.chips.innerHTML = CHIPS.map((c) => {
    const on = state.chips.includes(c.id);
    return `<button type="button" class="chip" data-chip="${c.id}" aria-pressed="${on}">${on ? '<span aria-hidden="true">✓</span>' : ''}${esc(c.label)}</button>`;
  }).join('');
}

function syncControls() {
  el.q.value = state.q;
  el.city.value = state.city;
  el.sort.value = state.sort;
  el.per.value = String(state.n);
  renderChips();
}

function logo(company, big = false) {
  const c = company || { letter: '?', color: '#4C8DFF' };
  return `<span class="logo${big ? ' logo--big' : ''}" style="background:${esc(c.color)}" aria-hidden="true">${esc(c.letter)}</span>`;
}

function card(j) {
  const current = state.job === j.slug ? 'true' : 'false';
  return `<a class="jc fc--${fieldKey(j.field)}" href="/viec-lam${esc(writeState({ ...state, job: j.slug }))}" data-job="${esc(j.slug)}" aria-current="${current}">
<span class="jc__top"><span class="jc__co"><span class="ftile" aria-hidden="true">${fieldIcon(j.field)}</span><span class="jc__who"><span class="flabel">${esc(fieldLabel(j.field))}</span><span>${esc(j.company)}</span></span></span><span class="jc__ago">${timeAgo(j.postedAt, now)}</span></span>
<span class="jc__title">${esc(j.title)}</span>
<span class="tags">${jobTags(j)}</span>
<span class="jc__bottom"><span class="jc__skills">${j.skills.slice(0, 3).map(esc).join(' · ')}</span><b class="jc__salary">${formatSalary(j.salaryMin, j.salaryMax)} tr</b></span></a>`;
}

function pagerLink(p, label, cls = '', aria = '') {
  return `<a href="/viec-lam${esc(writeState({ ...state, page: p, job: '' }))}" data-page="${p}"${cls ? ` class="${cls}"` : ''}${aria}>${label}</a>`;
}

function renderPager(pg) {
  if (pg.pages <= 1) {
    el.pager.innerHTML = '';
    return;
  }
  const prev =
    pg.page > 1
      ? pagerLink(pg.page - 1, '‹', 'pager__arrow', ' aria-label="Trang trước"')
      : '<span aria-disabled="true" aria-label="Trang trước">‹</span>';
  const next =
    pg.page < pg.pages
      ? pagerLink(pg.page + 1, '›', 'pager__arrow', ' aria-label="Trang sau"')
      : '<span aria-disabled="true" aria-label="Trang sau">›</span>';
  const nums = pageList(pg.page, pg.pages)
    .map((n) =>
      n === '…'
        ? '<span class="pager__gap" aria-hidden="true">…</span>'
        : pagerLink(n, n, '', n === pg.page ? ' aria-current="page"' : ` aria-label="Trang ${n}"`),
    )
    .join('');
  el.pager.innerHTML = prev + nums + next;
}

function emptyState() {
  const active = state.chips.map((id) => CHIPS.find((c) => c.id === id).label);
  const hint = active.length
    ? `Thử bỏ bớt điều kiện ${active.map((a) => `<b>“${esc(a)}”</b>`).join(' và ')}, hoặc mở rộng sang thành phố khác.`
    : 'Thử từ khóa ngắn hơn, bỏ dấu, hoặc mở rộng sang thành phố khác.';
  return `<div class="empty"><span class="empty__icon" aria-hidden="true"><svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5M8.5 11h5"/></svg></span>
<div class="empty__body"><span class="eyebrow eyebrow--sm">TRẠNG THÁI RỖNG · KẾT QUẢ LỌC</span><h3>Không có việc làm khớp bộ lọc</h3><p>${hint}</p></div>
<button type="button" class="btn btn--primary" data-clear-empty>Xóa bộ lọc</button></div>`;
}

function render() {
  results = filterJobs(index, state);
  const pg = paginate(results.length, state.page, pageSize());
  state.page = pg.page;
  const label = filterLabel(state, (c) => CITY_LABEL[c] || c);
  el.count.innerHTML = results.length
    ? `Tìm thấy <b>${formatNumber(results.length)} việc làm</b>${label ? ` cho bộ lọc ${esc(label)}` : ''} · đang hiển thị ${pg.from}–${pg.to}`
    : `Tìm thấy <b>0 việc làm</b>${label ? ` cho bộ lọc ${esc(label)}` : ''}`;
  el.grid.removeAttribute('aria-busy');
  const focused = el.grid.contains(document.activeElement)
    ? document.activeElement.closest('[data-job]')?.dataset.job
    : '';
  const kept = lastFocus?.dataset?.job;
  el.grid.innerHTML = results.length
    ? results.slice(pg.start, pg.end).map(card).join('')
    : emptyState();
  const find = (slug) => el.grid.querySelector(`[data-job="${CSS.escape(slug)}"]`);
  if (kept) lastFocus = find(kept) || lastFocus;
  if (focused) find(focused)?.focus();
  renderPager(pg);
}

function pushUrl(replace) {
  const url = `/viec-lam${writeState(state)}`;
  if (url === location.pathname + location.search) return;
  history[replace ? 'replaceState' : 'pushState'](null, '', url);
}

function update(patch, { replace = true, scroll = false } = {}) {
  state = { ...state, ...patch };
  if (!('page' in patch)) state.page = 1;
  render();
  pushUrl(replace);
  if (scroll)
    el.count.scrollIntoView({
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      block: 'start',
    });
}

function savedSet() {
  try {
    return new Set(JSON.parse(localStorage.getItem(SAVED_KEY) || '[]'));
  } catch {
    return new Set();
  }
}

function storeSaved(set) {
  try {
    localStorage.setItem(SAVED_KEY, JSON.stringify([...set]));
  } catch {
    return;
  }
}

function salaryPanel(d) {
  const { s, m } = d.ref;
  const scale = Math.max(60, s, m);
  const w = (v) => Math.round((v / scale) * 220);
  const pct = Math.round((s / m - 1) * 100);
  const verdict =
    pct > 0
      ? `Cao hơn trung vị cùng vị trí khoảng ${pct}% (theo điểm giữa khoảng lương).`
      : pct < 0
        ? `Thấp hơn trung vị cùng vị trí khoảng ${-pct}% (theo điểm giữa khoảng lương).`
        : 'Ngang mức trung vị thị trường cho cùng vị trí.';
  return `<div class="cmp"><div class="cmp__row"><span>Tin này</span><span class="cmp__bar" style="width:${w(s)}px"></span><b>${formatSalary(d.salaryMin, d.salaryMax)}</b></div>
<div class="cmp__row cmp__row--m"><span>Thị trường</span><span class="cmp__bar cmp__bar--m" style="width:${w(m)}px"></span><b>TV ${formatNumber(m)} tr</b></div></div>
<p class="verdict">${verdict}</p>
<b class="drawer__h">Phúc lợi</b>
<div class="perks">${d.benefits.map((b) => `<span>${esc(b)}</span>`).join('')}</div>`;
}

function panel(d, c) {
  if (tab === 'kn') {
    return `${d.skillReqs
      .map(
        (r) =>
          `<div class="req"><span class="req__name">${esc(r.name)}</span><span class="req__track"><span class="req__bar${r.score >= 85 ? ' req__bar--must' : ''}" style="width:${r.score}%"></span></span><span class="req__lvl">${esc(r.level)}</span></div>`,
      )
      .join(
        '',
      )}<p class="muted" style="margin-top:4px;font-size:14px">Kinh nghiệm yêu cầu: <b>${esc(d.expText)}</b></p>`;
  }
  if (tab === 'luong') return salaryPanel(d);
  if (tab === 'cty') {
    return `<p class="muted"><b>${esc(c.name)}</b> · ${esc(c.industry)} · ${esc(c.size)} nhân sự.</p>
<p class="muted">${esc(c.about)}</p>
<p>Đang tuyển thêm <b>${formatNumber(d.companyOpenings)}</b> vị trí trên ITMarket.</p>`;
  }
  return `<p class="muted">${esc(d.summary)}</p><b class="drawer__h">Bạn sẽ làm</b>${d.responsibilities
    .map((t) => `<div class="task"><span>${esc(t)}</span></div>`)
    .join('')}`;
}

function drawerHead(j, c) {
  return `<div class="drawer__top"><span class="drawer__grab" aria-hidden="true"></span>
<div class="drawer__co"><span>${logo(c, true)}<span><b>${esc(c.name)}</b><span class="drawer__industry">${esc(c.industry)}</span></span></span>
<button type="button" class="drawer__close" data-close aria-label="Đóng ngăn chi tiết">✕</button></div>
<h2 id="drawer-title">${esc(j.title)}</h2>
<div class="tags">${jobTags(j)}</div>
<b class="drawer__salary">${formatSalary(j.salaryMin, j.salaryMax)}<span>triệu / tháng · gross</span></b></div>`;
}

function tabsHtml() {
  return `<div class="drawer__tabs" role="tablist" aria-label="Thông tin việc làm">${TABS.map(
    ([id, label]) =>
      `<button type="button" role="tab" id="tab-${id}" aria-controls="drawer-panel" aria-selected="${id === tab}" tabindex="${id === tab ? 0 : -1}" data-tab="${id}">${label}</button>`,
  ).join('')}</div>`;
}

function footHtml(slug) {
  const saved = savedSet().has(slug);
  return `<div class="drawer__foot"><button type="button" class="pbtn drawer__apply" data-demo="Tin tuyển dụng trong ITMarket là dữ liệu tạo sinh, không có trang gốc.">Ứng tuyển tại trang gốc ↗</button>
<button type="button" class="drawer__save" data-save aria-label="Lưu tin" aria-pressed="${saved}"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z"/></svg></button></div>`;
}

let current = null;

function paintDetail() {
  const { j, c, d } = current;
  const body = d
    ? `<div class="drawer__panel" role="tabpanel" id="drawer-panel" aria-labelledby="tab-${tab}" tabindex="0">${panel(d, c)}</div>`
    : current.error
      ? `<div class="drawer__panel" data-detail-error>${current.error}</div>`
      : `<div class="drawer__sk" aria-hidden="true"><span class="sk" style="width:95%"></span><span class="sk" style="width:80%"></span><span class="sk" style="width:40%;height:16px;margin-top:8px"></span><span class="sk" style="width:90%"></span><span class="sk" style="width:85%"></span><span class="sk" style="width:70%"></span></div><div class="drawer__panel" style="position:absolute;opacity:0" aria-busy="true"></div>`;
  el.drawer.innerHTML = drawerHead(j, c) + tabsHtml() + body + footHtml(j.slug);
  if (d) el.drawer.querySelector('.tg--city').lastChild.textContent = `${d.district}, ${d.city}`;
}

async function loadDetail() {
  const { j } = current;
  detailCtrl?.abort();
  detailCtrl = new AbortController();
  const file = `/data/jobs/detail-${String(j.file).padStart(2, '0')}.json`;
  try {
    const list = await fetchJSON(file, {
      signal: detailCtrl.signal,
      cacheKey: file,
      ttl: TTL,
      persist: false,
    });
    if (current?.j !== j) return;
    const d = list.find((x) => x.slug === j.slug);
    if (!d) throw Object.assign(new Error('missing'), { code: 'NOT_FOUND' });
    current.d = d;
  } catch (err) {
    if (isAbort(err) || current?.j !== j) return;
    current.error = failState(err, { title: 'Không tải được chi tiết tin', file });
  }
  const focusInside = el.drawer.contains(document.activeElement);
  paintDetail();
  if (focusInside) el.drawer.querySelector('[data-close]').focus();
  const errBox = el.drawer.querySelector('[data-detail-error]');
  if (errBox)
    bindRetry(errBox, () => {
      current.error = null;
      paintDetail();
      loadDetail();
    });
}

function markCards() {
  el.grid
    .querySelectorAll('[data-job]')
    .forEach((a) => a.setAttribute('aria-current', a.dataset.job === state.job ? 'true' : 'false'));
}

function openDrawer(slug, { focus = true } = {}) {
  const j = index.find((x) => x.slug === slug);
  if (!j) {
    closeDrawer({ push: false });
    state.job = '';
    pushUrl(true);
    return;
  }
  const c = companies.get(j.companyId);
  tab = 'tong';
  current = { j, c, d: null, error: null };
  el.drawer.hidden = false;
  el.scrim.hidden = false;
  document.body.classList.toggle('sheet-open', mq.matches);
  paintDetail();
  markCards();
  if (focus) el.drawer.querySelector('[data-close]').focus();
  loadDetail();
}

function closeDrawer({ push = true } = {}) {
  if (el.drawer.hidden) return;
  detailCtrl?.abort();
  current = null;
  el.drawer.hidden = true;
  el.scrim.hidden = true;
  el.drawer.innerHTML = '';
  document.body.classList.remove('sheet-open');
  if (push) {
    state.job = '';
    pushUrl(false);
  }
  markCards();
  const target =
    lastFocus && document.contains(lastFocus) ? lastFocus : el.grid.querySelector('.jc');
  target?.focus();
}

function selectTab(id, focus) {
  tab = id;
  paintDetail();
  if (focus) el.drawer.querySelector(`[data-tab="${id}"]`).focus();
}

function focusables() {
  return [...el.drawer.querySelectorAll('a[href], button:not([disabled]), [tabindex="0"]')].filter(
    (n) => n.offsetParent !== null,
  );
}

el.drawer.addEventListener('click', (e) => {
  if (e.target.closest('[data-close]')) {
    closeDrawer();
    return;
  }
  const t = e.target.closest('[data-tab]');
  if (t) {
    selectTab(t.dataset.tab, false);
    return;
  }
  const save = e.target.closest('[data-save]');
  if (save && current) {
    const set = savedSet();
    const on = !set.has(current.j.slug);
    if (on) set.add(current.j.slug);
    else set.delete(current.j.slug);
    storeSaved(set);
    save.setAttribute('aria-pressed', String(on));
    toast(
      on
        ? { kind: 'ok', title: 'Đã lưu tin', text: `${current.j.title} · ${current.c.name}` }
        : { kind: 'info', title: 'Đã bỏ lưu tin', text: current.j.title },
    );
  }
});

el.drawer.addEventListener('keydown', (e) => {
  const t = e.target.closest('[role="tab"]');
  if (t && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) {
    e.preventDefault();
    const ids = TABS.map((x) => x[0]);
    let i = ids.indexOf(t.dataset.tab);
    if (e.key === 'ArrowRight') i = (i + 1) % ids.length;
    if (e.key === 'ArrowLeft') i = (i - 1 + ids.length) % ids.length;
    if (e.key === 'Home') i = 0;
    if (e.key === 'End') i = ids.length - 1;
    selectTab(ids[i], true);
    return;
  }
  if (e.key === 'Tab') {
    const f = focusables();
    if (!f.length) return;
    const first = f[0];
    const last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !el.drawer.hidden) {
    e.preventDefault();
    closeDrawer();
  }
});

el.scrim.addEventListener('click', () => closeDrawer());

el.grid.addEventListener('click', (e) => {
  if (e.target.closest('[data-clear-empty]')) {
    clearAll();
    return;
  }
  const a = e.target.closest('[data-job]');
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
  e.preventDefault();
  if (state.job === a.dataset.job) return;
  lastFocus = a;
  const wasOpen = !el.drawer.hidden;
  state.job = a.dataset.job;
  pushUrl(wasOpen);
  openDrawer(state.job);
});

el.pager.addEventListener('click', (e) => {
  const a = e.target.closest('[data-page]');
  if (!a) return;
  e.preventDefault();
  closeDrawer({ push: false });
  update({ page: Number(a.dataset.page), job: '' }, { replace: false, scroll: true });
});

el.chips.addEventListener('click', (e) => {
  const b = e.target.closest('[data-chip]');
  if (!b) return;
  const id = b.dataset.chip;
  const chips = state.chips.includes(id)
    ? state.chips.filter((x) => x !== id)
    : [...state.chips, id];
  update({ chips });
  renderChips();
  el.chips.querySelector(`[data-chip="${id}"]`).focus();
});

function clearAll() {
  update({ q: '', city: '', chips: [] });
  syncControls();
}

el.clear.addEventListener('click', clearAll);

const onType = debounce(() => update({ q: el.q.value }), 250);
el.q.addEventListener('input', onType);
el.city.addEventListener('change', () => update({ city: el.city.value }));
el.sort.addEventListener('change', () => update({ sort: el.sort.value }));
el.per.addEventListener('change', () => update({ n: Number(el.per.value) || 0 }));

if ('ResizeObserver' in window) {
  new ResizeObserver(() => {
    const next = gridCols();
    if (next === cols) return;
    const first = (state.page - 1) * pageSize();
    cols = next;
    if (!index.length) return;
    state.page = Math.floor(first / pageSize()) + 1;
    render();
    pushUrl(true);
  }).observe(el.grid);
}
el.form.addEventListener('submit', (e) => {
  e.preventDefault();
  update({ q: el.q.value, city: el.city.value }, { scroll: mq.matches });
});

mq.addEventListener('change', () =>
  document.body.classList.toggle('sheet-open', mq.matches && !el.drawer.hidden),
);

window.addEventListener('popstate', () => {
  const prevJob = state.job;
  state = readState(location.search);
  syncControls();
  render();
  if (state.job && state.job !== prevJob) openDrawer(state.job, { focus: false });
  else if (!state.job) closeDrawer({ push: false });
});

async function load() {
  skeletonCards();
  try {
    const [meta, comps, jobs] = await Promise.all([
      fetchJSON('/data/meta.json', { cacheKey: 'meta', ttl: TTL }),
      fetchJSON('/data/companies.json', { cacheKey: 'companies', ttl: TTL }),
      fetchJSON('/data/jobs-index.json', { cacheKey: 'jobs-index', ttl: TTL }),
    ]);
    now = new Date(meta.updatedAt).getTime();
    el.open.textContent = formatNumber(meta.openJobs);
    el.updated.textContent = meta.updatedLabel.split(' · ')[0];
    companies = new Map(comps.map((c) => [c.id, c]));
    index = buildIndex(jobs, comps);
    render();
    if (state.job) openDrawer(state.job, { focus: false });
  } catch (err) {
    el.grid.removeAttribute('aria-busy');
    el.count.textContent = '';
    el.grid.innerHTML = failState(err, { file: 'data/jobs-index.json' });
    bindRetry(el.grid, load);
  }
}

syncControls();
load();
