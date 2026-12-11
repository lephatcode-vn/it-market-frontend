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

const META_LIMIT = 150000;

function publicUrl(url) {
  try {
    const u = new URL(url);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return false;
    const h = u.hostname;
    if (h === 'localhost' || h.endsWith('.local') || h.endsWith('.internal')) return false;
    if (/^(\d{1,3}\.){3}\d{1,3}$/.test(h) || h.includes(':')) return false;
    return true;
  } catch {
    return false;
  }
}

function metaContent(html, keys) {
  for (const key of keys) {
    const a = html.match(
      new RegExp(`<meta[^>]+(?:property|name)=["']${key}["'][^>]*content=["']([^"']+)["']`, 'i'),
    );
    const b = html.match(
      new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name)=["']${key}["']`, 'i'),
    );
    const m = a || b;
    if (m) return strip(m[1]);
  }
  return '';
}

async function fetchMeta(url, fetchImpl) {
  if (!publicUrl(url)) return {};
  try {
    const res = await fetchImpl(url, {
      signal: AbortSignal.timeout(3500),
      headers: {
        accept: 'text/html',
        'user-agent': 'Mozilla/5.0 (compatible; ITMarketBot/1.0)',
      },
    });
    if (!res.ok) return {};
    const type = res.headers && res.headers.get ? res.headers.get('content-type') || '' : '';
    if (type && !type.includes('html')) return {};
    const html = String(await res.text()).slice(0, META_LIMIT);
    let image = metaContent(html, ['og:image', 'og:image:url', 'twitter:image']);
    try {
      const u = new URL(image, url);
      image = u.protocol === 'https:' ? u.href : null;
    } catch {
      image = null;
    }
    let description = metaContent(html, ['og:description', 'twitter:description', 'description']);
    if (description.length < 40) {
      const body = html.replace(/<(script|style|noscript|svg|nav|header|footer)[\s\S]*?<\/\1>/gi, ' ');
      const p = [...body.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)]
        .map((m) => strip(m[1]))
        .find((t) => t.length >= 60);
      if (p) description = p;
    }
    return { image, description: description.slice(0, 500) };
  } catch {
    return {};
  }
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
  const items = (data.hits || [])
    .filter((h) => h.title && h.url)
    .slice(0, 12)
    .map((h) => ({
      id: `hn-${h.objectID}`,
      source: host(h.url) || 'news.ycombinator.com',
      publishedAt: h.created_at,
      title: strip(h.title),
      description: '',
      points: h.points || 0,
      comments: h.num_comments || 0,
      content: strip(h.story_text).slice(0, 600),
      url: h.url,
      image: null,
    }));
  await Promise.all(
    items.map(async (item) => {
      const meta = await fetchMeta(item.url, fetchImpl);
      if (meta.image) item.image = meta.image;
      if (meta.description && meta.description.length >= 20 && !item.content)
        item.content = meta.description;
    }),
  );
  return items;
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
