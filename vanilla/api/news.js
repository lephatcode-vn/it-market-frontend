const HEADERS = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'public, s-maxage=1800, stale-while-revalidate=3600',
};

function strip(html) {
  return String(html || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

function host(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

async function getJSON(url, fetchImpl, timeout = 6000) {
  const res = await fetchImpl(url, {
    signal: AbortSignal.timeout(timeout),
    headers: { accept: 'application/json' },
  });
  if (!res.ok) throw new Error(`HTTP_${res.status}`);
  return res.json();
}

export async function fromGNews(key, fetchImpl = fetch) {
  const url = `https://gnews.io/api/v4/search?q=${encodeURIComponent('AI OR "trí tuệ nhân tạo"')}&lang=vi&max=10&sortby=publishedAt&apikey=${encodeURIComponent(key)}`;
  const data = await getJSON(url, fetchImpl);
  return (data.articles || [])
    .filter((a) => a.title && a.url)
    .map((a, i) => ({
      id: `gnews-${i}-${a.publishedAt}`,
      source: (a.source && a.source.name) || host(a.url),
      publishedAt: a.publishedAt,
      title: strip(a.title),
      description: strip(a.description),
      content: strip(a.content).replace(/\s*\[\d+ chars\]$/, ''),
      url: a.url,
      image: a.image || null,
    }));
}

export async function fromHackerNews(fetchImpl = fetch) {
  const url = 'https://hn.algolia.com/api/v1/search_by_date?query=AI&tags=story&hitsPerPage=30';
  const data = await getJSON(url, fetchImpl);
  return (data.hits || [])
    .filter((h) => h.title && h.url)
    .slice(0, 12)
    .map((h) => ({
      id: `hn-${h.objectID}`,
      source: host(h.url) || 'news.ycombinator.com',
      publishedAt: h.created_at,
      title: strip(h.title),
      description: `${h.points || 0} điểm · ${h.num_comments || 0} bình luận trên Hacker News.`,
      content: strip(h.story_text).slice(0, 600),
      url: h.url,
      image: null,
    }));
}

export async function getNews({ key, fetchImpl = fetch } = {}) {
  if (key) {
    try {
      const articles = await fromGNews(key, fetchImpl);
      if (articles.length >= 3) return { source: 'gnews', label: 'GNEWS', articles };
    } catch {
      key = '';
    }
  }
  try {
    const articles = await fromHackerNews(fetchImpl);
    if (articles.length >= 3) return { source: 'hn', label: 'HACKER NEWS', articles };
  } catch {
    return { source: 'none', label: '', articles: [] };
  }
  return { source: 'none', label: '', articles: [] };
}

export async function GET() {
  const key = typeof process !== 'undefined' && process.env ? process.env.GNEWS_API_KEY : '';
  const body = await getNews({ key });
  const headers = body.articles.length
    ? HEADERS
    : { ...HEADERS, 'cache-control': 'public, s-maxage=300' };
  return new Response(JSON.stringify(body), { status: 200, headers });
}
