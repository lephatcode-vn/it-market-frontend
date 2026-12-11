export function isOffline() {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

export function clock() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function failInfo(err, opts = {}) {
  return {
    offline: isOffline(),
    title: opts.title || 'Không tải được dữ liệu thị trường',
    file: opts.file || '',
    code: err?.code || 'FETCH_FAILED',
    time: clock(),
  };
}

export function debounce(fn, ms) {
  let id;
  return (...args) => {
    clearTimeout(id);
    id = setTimeout(() => fn(...args), ms);
  };
}
