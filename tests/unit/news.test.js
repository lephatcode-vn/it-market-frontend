import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  classifyTopic,
  fromFallback,
  searchArticles,
  loadNews,
  safeUrl,
  decorate,
} from '../../shared/lib/news.js';
import { getNews } from '../../shared/api/news.js';

const fallback = JSON.parse(
  readFileSync(new URL('../../data/news-fallback.json', import.meta.url)),
);

function res(body, status = 200) {
  return { ok: status < 400, status, json: async () => body };
}

describe('phân loại và lọc tin', () => {
  it('chip chủ đề theo từ khóa', () => {
    expect(classifyTopic('New open-source LLM beats GPT on benchmarks')).toBe('LLM');
    expect(classifyTopic('Tech layoffs hit AI teams')).toBe('VIỆC LÀM');
    expect(classifyTopic('EU regulation on AI enters into force')).toBe('CHÍNH SÁCH');
    expect(classifyTopic('Ra mắt công cụ hỗ trợ lập trình mới')).toBe('CÔNG CỤ');
    expect(classifyTopic('Something about robots')).toBe('AI');
  });

  it('bài mẫu có thời gian tương đối và lọc được', () => {
    const now = Date.parse('2026-11-26T06:00:00+07:00');
    const list = fromFallback(fallback, now);
    expect(list).toHaveLength(7);
    expect(list[0].publishedAt).toBe(new Date(now - 2 * 3600000).toISOString());
    expect(list.every((a) => a.sample)).toBe(true);
    expect(searchArticles(list, '', 'LLM').map((a) => a.id)).toEqual(['mau-1', 'mau-6']);
    expect(searchArticles(list, 'sinh vien')).toHaveLength(1);
  });

  it('chỉ nhận link http(s)', () => {
    expect(safeUrl('javascript:alert(1)')).toBe(null);
    expect(safeUrl('https://example.com/a')).toBe('https://example.com/a');
    expect(decorate([{ title: 'x', description: '' }])[0].gradient).toHaveLength(2);
  });
});

describe('nguồn tin', () => {
  const hn = {
    hits: [1, 2, 3, 4].map((i) => ({
      objectID: String(i),
      title: `AI story ${i}`,
      url: `https://example.com/${i}`,
      created_at: '2026-11-25T00:00:00Z',
      points: i,
      num_comments: 0,
    })),
  };

  it('không có key thì dùng Hacker News', async () => {
    const f = vi.fn(async () => res(hn));
    const r = await getNews({ key: '', fetchImpl: f });
    expect(r.source).toBe('hn');
    expect(r.articles).toHaveLength(4);
    expect(f.mock.calls[0][0]).toContain('hn.algolia.com');
  });

  it('GNews lỗi thì chuyển sang Hacker News', async () => {
    const f = vi.fn(async (url) => (url.includes('gnews') ? res({}, 403) : res(hn)));
    const r = await getNews({ key: 'k', fetchImpl: f });
    expect(r.source).toBe('hn');
  });

  it('cả hai nguồn lỗi thì trả rỗng', async () => {
    const r = await getNews({ key: '', fetchImpl: async () => res({}, 500) });
    expect(r).toEqual({ source: 'none', label: '', articles: [] });
  });

  it('trình duyệt rơi về bài mẫu khi API lỗi', async () => {
    const fetchJSON = vi.fn(async (url) => {
      if (url === '/api/news') throw Object.assign(new Error('x'), { code: 'FETCH_FAILED' });
      return fallback;
    });
    const r = await loadNews(fetchJSON);
    expect(r.sample).toBe(true);
    expect(r.articles).toHaveLength(7);
  });

  it('trình duyệt dùng tin thật khi API có bài', async () => {
    const live = {
      source: 'hn',
      label: 'HACKER NEWS',
      articles: [1, 2, 3].map((i) => ({ id: i, title: `LLM ${i}`, url: 'https://e.com' })),
    };
    const r = await loadNews(async (url) => (url === '/api/news' ? live : fallback));
    expect(r.sample).toBe(false);
    expect(r.articles[0].topic).toBe('LLM');
  });
});
