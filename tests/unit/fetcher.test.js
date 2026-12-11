import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { fetchJSON, clearCache, isAbort } from '../../shared/lib/fetcher.js';

const ok = (data) => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(data) });
const status = (code) =>
  Promise.resolve({ ok: false, status: code, json: () => Promise.resolve({}) });

function hanging() {
  return vi.fn(
    (url, { signal }) =>
      new Promise((resolve, reject) => {
        signal.addEventListener('abort', () =>
          reject(Object.assign(new Error('aborted'), { name: 'AbortError' })),
        );
      }),
  );
}

beforeEach(() => {
  vi.useFakeTimers();
  clearCache();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('fetchJSON', () => {
  it('trả dữ liệu khi fetch thành công', async () => {
    const f = vi.fn(() => ok({ a: 1 }));
    await expect(fetchJSON('/x', { fetchImpl: f })).resolves.toEqual({ a: 1 });
    expect(f).toHaveBeenCalledTimes(1);
  });

  it('hết timeout thì hủy và báo lỗi', async () => {
    const f = hanging();
    const p = fetchJSON('/x', { fetchImpl: f, timeout: 1000, retries: 0 });
    const assertion = expect(p).rejects.toMatchObject({ code: 'TIMEOUT' });
    await vi.advanceTimersByTimeAsync(1000);
    await assertion;
  });

  it('lỗi 500 thử lại đúng 2 lần rồi báo lỗi', async () => {
    const f = vi.fn(() => status(500));
    const p = fetchJSON('/x', { fetchImpl: f });
    const assertion = expect(p).rejects.toMatchObject({ code: 'HTTP_500' });
    await vi.advanceTimersByTimeAsync(400);
    await vi.advanceTimersByTimeAsync(1200);
    await assertion;
    expect(f).toHaveBeenCalledTimes(3);
  });

  it('lỗi mạng thử lại với backoff 400 → 1200ms', async () => {
    const f = vi
      .fn()
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockImplementation(() => ok({ b: 2 }));
    const p = fetchJSON('/x', { fetchImpl: f });
    await vi.advanceTimersByTimeAsync(399);
    expect(f).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    await expect(p).resolves.toEqual({ b: 2 });
    expect(f).toHaveBeenCalledTimes(2);
  });

  it('lỗi 404 không thử lại', async () => {
    const f = vi.fn(() => status(404));
    await expect(fetchJSON('/x', { fetchImpl: f })).rejects.toMatchObject({ code: 'HTTP_404' });
    expect(f).toHaveBeenCalledTimes(1);
  });

  it('cache còn hạn thì không gọi mạng', async () => {
    const f = vi.fn(() => ok({ c: 3 }));
    await fetchJSON('/x', { fetchImpl: f, cacheKey: 'k', ttl: 60000 });
    await vi.advanceTimersByTimeAsync(30000);
    await expect(fetchJSON('/x', { fetchImpl: f, cacheKey: 'k', ttl: 60000 })).resolves.toEqual({
      c: 3,
    });
    expect(f).toHaveBeenCalledTimes(1);
  });

  it('hết ttl thì gọi lại', async () => {
    const f = vi.fn(() => ok({ d: 4 }));
    await fetchJSON('/x', { fetchImpl: f, cacheKey: 'k2', ttl: 1000 });
    await vi.advanceTimersByTimeAsync(1001);
    await fetchJSON('/x', { fetchImpl: f, cacheKey: 'k2', ttl: 1000 });
    expect(f).toHaveBeenCalledTimes(2);
  });

  it('abort từ ngoài thì dừng và trả lỗi hủy để giao diện bỏ qua', async () => {
    const f = hanging();
    const ctrl = new AbortController();
    const p = fetchJSON('/x', { fetchImpl: f, signal: ctrl.signal });
    ctrl.abort();
    const err = await p.catch((e) => e);
    expect(isAbort(err)).toBe(true);
    expect(f).toHaveBeenCalledTimes(1);
  });
});
