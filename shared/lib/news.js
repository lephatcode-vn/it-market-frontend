import { normalizeVi } from './normalize-vi.js';

export const NEWS_TTL = 30 * 60 * 1000;
export const TOPICS = ['Tất cả', 'LLM', 'Việc làm', 'Chính sách', 'Công cụ'];

const RULES = [
  [
    'LLM',
    [
      'llm',
      'gpt',
      'gemini',
      'llama',
      'mistral',
      'language model',
      'chatbot',
      'mo hinh ngon ngu',
      'openai',
      'transformer',
      'rag',
    ],
  ],
  [
    'VIỆC LÀM',
    [
      'job',
      'jobs',
      'hiring',
      'layoff',
      'layoffs',
      'career',
      'workforce',
      'salary',
      'engineer',
      'tuyen dung',
      'viec lam',
      'nhan su',
      'ky su',
    ],
  ],
  [
    'CHÍNH SÁCH',
    [
      'policy',
      'regulation',
      'regulator',
      'law',
      'lawsuit',
      'act',
      'government',
      'senate',
      'court',
      'ban',
      'chinh sach',
      'luat',
      'quan ly',
      'copyright',
    ],
  ],
  [
    'CÔNG CỤ',
    [
      'tool',
      'tools',
      'app',
      'launch',
      'launches',
      'release',
      'released',
      'copilot',
      'open source',
      'open-source',
      'sdk',
      'api',
      'plugin',
      'cong cu',
      'tro ly',
      'extension',
    ],
  ],
  ['NGHIÊN CỨU', ['research', 'paper', 'study', 'benchmark', 'dataset', 'nghien cuu', 'arxiv']],
];

export function classifyTopic(text) {
  const n = ` ${normalizeVi(text)} `;
  for (const [topic, words] of RULES) {
    if (words.some((w) => n.includes(` ${w} `))) return topic;
  }
  return 'AI';
}

export function topicMatches(article, topic) {
  return topic === 'Tất cả' || article.topic === topic.toUpperCase();
}

export function readMinutes(text) {
  const words = String(text || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(2, Math.min(12, Math.round(words / 40) + 2));
}

export function fromFallback(data, now = Date.now()) {
  return data.articles.map((a) => ({
    id: a.id,
    topic: a.topic,
    source: a.source,
    publishedAt: new Date(now - a.ageHours * 3600000).toISOString(),
    readMinutes: a.readMinutes,
    title: a.title,
    description: a.description,
    content: a.content,
    url: a.url,
    image: a.image,
    gradient: a.gradient,
    sample: true,
  }));
}

const GRADIENTS = [
  ['#1F5FCC', '#5CE1E6'],
  ['#0B3A82', '#4C8DFF'],
  ['#123A6E', '#8DB8FF'],
  ['#0E4D6E', '#5CE1E6'],
  ['#1A3560', '#4C8DFF'],
  ['#2A4C8C', '#8DB8FF'],
  ['#0B3A82', '#5CE1E6'],
];

export function decorate(articles) {
  return articles.map((a, i) => ({
    ...a,
    topic: a.topic || classifyTopic(`${a.title} ${a.description || ''}`),
    readMinutes: a.readMinutes || readMinutes(`${a.description || ''} ${a.content || ''}`),
    gradient: a.gradient || GRADIENTS[i % GRADIENTS.length],
  }));
}

export function searchArticles(articles, q, topic = 'Tất cả') {
  const t = normalizeVi(q);
  return articles.filter(
    (a) =>
      topicMatches(a, topic) &&
      (!t || normalizeVi(`${a.title} ${a.description || ''} ${a.source || ''}`).includes(t)),
  );
}

export function safeUrl(url) {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : null;
  } catch {
    return null;
  }
}

export async function loadNews(fetchJSON, { now = Date.now(), signal } = {}) {
  const fallbackP = fetchJSON('/data/news-fallback.json', {
    cacheKey: 'news-fallback',
    ttl: 24 * 3600000,
    signal,
  });
  try {
    const live = await fetchJSON('/api/news', {
      cacheKey: 'news-v3',
      ttl: NEWS_TTL,
      retries: 1,
      timeout: 9000,
      signal,
    });
    if (live && Array.isArray(live.articles) && live.articles.length >= 3) {
      fallbackP.catch(() => null);
      return {
        source: live.source,
        label: live.label,
        articles: decorate(live.articles),
        sample: false,
      };
    }
  } catch (err) {
    if (err && err.code === 'ABORTED') throw err;
  }
  const fb = await fallbackP;
  return { source: 'fallback', label: fb.label, articles: fromFallback(fb, now), sample: true };
}
