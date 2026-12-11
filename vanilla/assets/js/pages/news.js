import { initShell } from '../core/shell.js';
import { esc, $, debounce } from '../core/dom.js';
import { failState, bindRetry } from '../core/states.js';
import { newsTime } from '../core/news-view.js';
import { fetchJSON } from '/lib/fetcher.js';
import { loadNews, searchArticles, safeUrl, TOPICS } from '/lib/news.js';

initShell();

const el = {
  reader: $('[data-reader]'),
  hero: $('[data-hero]'),
  topic: $('[data-topic]'),
  label: $('[data-label]'),
  meta: $('[data-meta]'),
  title: $('[data-title]'),
  text: $('[data-text]'),
  link: $('[data-link]'),
  pos: $('[data-pos]'),
  prev: $('[data-prev]'),
  next: $('[data-next]'),
  q: $('#nq'),
  topics: $('[data-topics]'),
  list: $('[data-list]'),
  note: $('[data-source-note]'),
};

const readerHTML = el.reader.innerHTML;
let all = [];
let view = [];
let current = null;
let topic = 'Tất cả';
let label = '';
let sample = false;

function heroBg(g) {
  return `radial-gradient(circle at 75% 30%, ${g[1]}, transparent 55%), radial-gradient(circle, rgba(255,255,255,.18) 1.4px, transparent 1.8px) 0 0/9px 9px, linear-gradient(135deg, ${g[0]}, #061226)`;
}

function thumbBg(g) {
  return `radial-gradient(circle at 70% 30%, ${g[1]}, transparent 60%), linear-gradient(135deg, ${g[0]}, #061226)`;
}

function renderTopics() {
  el.topics.innerHTML = TOPICS.map(
    (t) =>
      `<button type="button" class="chip" data-topic-btn="${esc(t)}" aria-pressed="${t === topic}">${esc(t)}</button>`,
  ).join('');
}

function renderList() {
  if (!view.length) {
    el.list.innerHTML = `<div class="alist__empty"><p>Không có bài viết phù hợp.</p><button type="button" class="btn btn--outline" data-reset>Xóa tìm kiếm</button></div>`;
    return;
  }
  el.list.innerHTML = view
    .map(
      (
        a,
      ) => `<button type="button" class="it" data-id="${esc(a.id)}" aria-current="${current && a.id === current.id}">
<span class="it__thumb" style="background:${thumbBg(a.gradient)}" aria-hidden="true">${a.image ? `<img src="${esc(a.image)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}</span>
<span class="it__body"><span class="it__meta">${esc(a.topic)} · ${esc(newsTime(a))}</span><span class="it__title">${esc(a.title)}</span><span class="it__src">${esc(a.source)}</span></span></button>`,
    )
    .join('');
}

function renderReader() {
  if (!current) return;
  const a = current;
  el.reader.removeAttribute('aria-busy');
  el.hero.style.background = heroBg(a.gradient);
  el.hero.querySelector('img')?.remove();
  if (a.image) {
    const img = new Image();
    img.alt = '';
    img.decoding = 'async';
    img.referrerPolicy = 'no-referrer';
    img.onerror = () => img.remove();
    img.src = a.image;
    el.hero.prepend(img);
  }
  el.topic.textContent = a.topic;
  el.label.textContent = sample ? label : a.source.toUpperCase();
  el.label.hidden = !el.label.textContent;
  el.meta.innerHTML = `<b>${esc(a.source)}</b><span>·</span><span>${esc(newsTime(a))}</span><span>·</span><span>${a.readMinutes} phút đọc</span>`;
  el.title.textContent = a.title;
  const lead = a.description || a.content || '';
  const extra = a.description && a.content && !a.sample && a.content !== a.description ? a.content : '';
  const facts = [
    `<span class="rfact rfact--topic">${esc(a.topic)}</span>`,
    a.points != null ? `<span class="rfact">▲ ${Number(a.points).toLocaleString('vi-VN')} điểm</span>` : '',
    a.comments != null ? `<span class="rfact">${Number(a.comments).toLocaleString('vi-VN')} bình luận</span>` : '',
  ].join('');
  const at = view.indexOf(a);
  const more = [1, 2]
    .map((k) => view[(at + k + view.length) % view.length])
    .filter((x, idx, arr) => x && x !== a && arr.indexOf(x) === idx);
  el.text.innerHTML = `${lead ? `<p class="reader__lead">${esc(lead)}</p>` : ''}${extra ? `<p class="reader__extra">${esc(extra)}</p>` : ''}<div class="reader__facts">${facts}</div>${
    more.length
      ? `<div class="reader__more"><span class="reader__more-h">ĐỌC TIẾP</span><div class="reader__more-list">${more
          .map(
            (m) =>
              `<button type="button" class="rmore" data-more="${esc(m.id)}"><span class="rmore__thumb" style="background:${thumbBg(m.gradient)}" aria-hidden="true">${m.image ? `<img src="${esc(m.image)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}</span><span class="rmore__body"><span class="rmore__meta">${esc(m.topic)} · ${esc(m.source)}</span><span class="rmore__title">${esc(m.title)}</span></span></button>`,
          )
          .join('')}</div></div>`
      : ''
  }`;
  const url = safeUrl(a.url);
  if (url) {
    el.link.href = url;
    el.link.removeAttribute('data-demo');
    el.link.setAttribute('aria-label', `Đọc bài gốc: ${a.title} (mở thẻ mới)`);
  } else {
    el.link.href = '#';
    el.link.dataset.demo =
      'Đây là bài mẫu, chưa có trang gốc. Khi kết nối được API tin tức, nút này mở bài trên tòa soạn.';
    el.link.removeAttribute('aria-label');
  }
  const i = view.indexOf(a);
  el.pos.textContent = i >= 0 ? `${i + 1} / ${view.length}` : `– / ${view.length}`;
  el.prev.disabled = el.next.disabled = view.length < 2;
}

function select(a, { push = true } = {}) {
  current = a;
  renderReader();
  el.list
    .querySelectorAll('[data-id]')
    .forEach((b) => b.setAttribute('aria-current', String(b.dataset.id === a.id)));
  if (push) {
    const url = new URL(location.href);
    url.searchParams.set('bai', a.id);
    history.replaceState(null, '', url.pathname + url.search);
  }
}

function applyFilter() {
  view = searchArticles(all, el.q.value, topic);
  if (view.length && !view.includes(current)) select(view[0]);
  renderList();
  renderReader();
}

el.text.addEventListener('click', (e) => {
  const b = e.target.closest('[data-more]');
  if (!b) return;
  const m = view.find((x) => x.id === b.dataset.more);
  if (!m) return;
  select(m);
  el.list.querySelector(`[data-id="${CSS.escape(m.id)}"]`)?.scrollIntoView({ block: 'nearest' });
});

function step(d) {
  if (!view.length) return;
  const i = view.indexOf(current);
  const n = view[(i + d + view.length) % view.length];
  select(n);
  el.list.querySelector(`[data-id="${CSS.escape(n.id)}"]`)?.scrollIntoView({ block: 'nearest' });
}

el.prev.addEventListener('click', () => step(-1));
el.next.addEventListener('click', () => step(1));
el.list.addEventListener('click', (e) => {
  if (e.target.closest('[data-reset]')) {
    el.q.value = '';
    topic = 'Tất cả';
    renderTopics();
    applyFilter();
    return;
  }
  const b = e.target.closest('[data-id]');
  if (!b) return;
  select(all.find((a) => a.id === b.dataset.id));
  if (matchMedia('(max-width: 760px)').matches)
    el.reader.scrollIntoView({ behavior: 'smooth', block: 'start' });
});
el.topics.addEventListener('click', (e) => {
  const b = e.target.closest('[data-topic-btn]');
  if (!b) return;
  topic = b.dataset.topicBtn;
  renderTopics();
  applyFilter();
});
el.q.addEventListener('input', debounce(applyFilter, 250));

function skeletonList() {
  el.list.innerHTML =
    '<div class="it" aria-hidden="true"><span class="it__thumb sk"></span><span class="it__body"><span class="sk" style="height:11px;width:50%"></span><span class="sk" style="height:15px"></span><span class="sk" style="height:15px;width:70%"></span></span></div>'.repeat(
      5,
    );
}

async function load() {
  skeletonList();
  if (!el.reader.querySelector('[data-title]')) {
    el.reader.innerHTML = readerHTML;
    Object.assign(el, {
      hero: $('[data-hero]'),
      topic: $('[data-topic]'),
      label: $('[data-label]'),
      meta: $('[data-meta]'),
      title: $('[data-title]'),
      text: $('[data-text]'),
      link: $('[data-link]'),
      pos: $('[data-pos]'),
      prev: $('[data-prev]'),
      next: $('[data-next]'),
    });
    el.prev.addEventListener('click', () => step(-1));
    el.next.addEventListener('click', () => step(1));
  }
  try {
    const news = await loadNews(fetchJSON);
    all = news.articles;
    label = news.label;
    sample = news.sample;
    el.note.textContent = sample
      ? 'Đang hiển thị bài mẫu vì chưa kết nối được API tin tức · lưu tạm trên trình duyệt'
      : `Nguồn: ${news.label === 'GNEWS' ? 'GNews' : 'Hacker News'} · làm mới mỗi 30 phút · lưu tạm trên trình duyệt`;
    const want = new URLSearchParams(location.search).get('bai');
    view = searchArticles(all, el.q.value, topic);
    const first = all.find((a) => a.id === want) || view[0];
    renderList();
    if (first) select(first, { push: false });
  } catch (err) {
    el.reader.innerHTML = failState(err, { title: 'Không tải được tin AI', file: 'api/news' });
    el.list.innerHTML = '';
    bindRetry(el.reader, load);
  }
}

renderTopics();
load();
