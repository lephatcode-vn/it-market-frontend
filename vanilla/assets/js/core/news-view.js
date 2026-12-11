import { esc } from './dom.js';
import { timeAgoLong } from '/lib/format.js';

const SPOTS = ['30% 30%', '70% 40%', '50% 80%'];
const TONES = ['--pr', '--ac', '--pr2'];

export function newsTime(a, now = Date.now()) {
  return timeAgoLong(a.publishedAt, now);
}

export function newsCard(a, i, now) {
  const bg = `radial-gradient(circle at ${SPOTS[i % 3]}, var(${TONES[i % 3]}), transparent 60%), var(--s3)`;
  const img = a.image
    ? `<img src="${esc(a.image)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">`
    : '';
  return `<a class="news-card lift" href="/tin-ai?bai=${encodeURIComponent(a.id)}">
<span class="news-card__img" style="background:${bg}">${img}</span>
<span class="news-card__body"><span class="news-card__meta">${esc(a.topic)} · ${esc(newsTime(a, now).toUpperCase())}</span><b class="news-card__title">${esc(a.title)}</b></span></a>`;
}
