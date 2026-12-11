export class FetchError extends Error {
  constructor(code, message, status) {
    super(message || code);
    this.name = 'FetchError';
    this.code = code;
    this.status = status ?? null;
  }
}

const memory = new Map();
const BACKOFF = [400, 1200];
const PREFIX = 'itm-cache:';

function storage() {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

export function readCache(key, ttl) {
  if (!key || !ttl) return undefined;
  const now = Date.now();
  const hit = memory.get(key);
  if (hit && now - hit.t < ttl) return hit.data;
  const ls = storage();
  if (!ls) return undefined;
  try {
    const raw = ls.getItem(PREFIX + key);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw);
    if (now - parsed.t < ttl) {
      memory.set(key, parsed);
      return parsed.data;
    }
  } catch {
    return undefined;
  }
  return undefined;
}

export function readStale(key) {
  const hit = memory.get(key);
  if (hit) return hit.data;
  const ls = storage();
  if (!ls) return undefined;
  try {
    const raw = ls.getItem(PREFIX + key);
    return raw ? JSON.parse(raw).data : undefined;
  } catch {
    return undefined;
  }
}

export function writeCache(key, data, persist = true) {
  const entry = { t: Date.now(), data };
  memory.set(key, entry);
  if (!persist) return;
  const ls = storage();
  if (!ls) return;
  try {
    ls.setItem(PREFIX + key, JSON.stringify(entry));
  } catch {
    return;
  }
}

export function clearCache() {
  memory.clear();
  const ls = storage();
  if (!ls) return;
  try {
    for (let i = ls.length - 1; i >= 0; i--) {
      const k = ls.key(i);
      if (k && k.startsWith(PREFIX)) ls.removeItem(k);
    }
  } catch {
    return;
  }
}

function sleep(ms, signal) {
  return new Promise((resolve, reject) => {
    const id = setTimeout(resolve, ms);
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(id);
        reject(new FetchError('ABORTED', 'Đã hủy'));
      },
      { once: true },
    );
  });
}

export function isAbort(err) {
  return err && (err.code === 'ABORTED' || err.name === 'AbortError');
}

export async function fetchJSON(url, options = {}) {
  const {
    timeout = 8000,
    retries = 2,
    signal,
    cacheKey,
    ttl = 0,
    persist = true,
    fetchImpl = globalThis.fetch,
  } = options;
  const cached = readCache(cacheKey, ttl);
  if (cached !== undefined) return cached;
  if (signal?.aborted) throw new FetchError('ABORTED', 'Đã hủy');

  let attempt = 0;
  for (;;) {
    const ctrl = new AbortController();
    let timedOut = false;
    const onAbort = () => ctrl.abort();
    signal?.addEventListener('abort', onAbort, { once: true });
    const timer = setTimeout(() => {
      timedOut = true;
      ctrl.abort();
    }, timeout);
    let retryable = false;
    let error;
    try {
      const res = await fetchImpl(url, {
        signal: ctrl.signal,
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) {
        retryable = res.status >= 500;
        throw new FetchError(`HTTP_${res.status}`, `Máy chủ trả về ${res.status}`, res.status);
      }
      const data = await res.json();
      if (cacheKey) writeCache(cacheKey, data, persist);
      return data;
    } catch (err) {
      if (signal?.aborted) error = new FetchError('ABORTED', 'Đã hủy');
      else if (timedOut) error = new FetchError('TIMEOUT', `Quá ${timeout}ms không phản hồi`);
      else if (err instanceof FetchError) error = err;
      else {
        error = new FetchError('FETCH_FAILED', 'Không kết nối được');
        retryable = true;
      }
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
    }
    if (error.code === 'ABORTED' || !retryable || attempt >= retries) throw error;
    await sleep(BACKOFF[Math.min(attempt, BACKOFF.length - 1)], signal);
    attempt++;
  }
}

export async function fetchAll(entries) {
  const keys = Object.keys(entries);
  const settled = await Promise.allSettled(keys.map((k) => entries[k]()));
  return Object.fromEntries(keys.map((k, i) => [k, settled[i]]));
}
