import { esc, icons } from './dom.js';

function clock() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function isOffline() {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

export function errorState({
  title = 'Không tải được dữ liệu thị trường',
  file,
  code = 'FETCH_FAILED',
} = {}) {
  return `<div class="state state--block" role="alert">
<span class="state__icon state__icon--err">${icons.warn}</span>
<h3>${esc(title)}</h3>
<p>${file ? `Tệp <code>${esc(file)}</code> không phản hồi. ` : ''}Hãy thử lại sau ít phút.</p>
<div class="state__actions"><button type="button" class="btn btn--primary" data-retry>Thử lại</button><button type="button" class="btn btn--outline" data-demo="Cảm ơn bạn, lỗi đã được ghi nhận.">Báo lỗi</button></div>
<span class="state__code">Mã lỗi: ${esc(code)} · ${clock()}</span></div>`;
}

export function offlineState() {
  return `<div class="state state--block" role="alert">
<span class="state__icon">${icons.offline}</span>
<h3>Bạn đang ngoại tuyến</h3>
<p>Dữ liệu đang hiển thị được lưu từ lần truy cập trước (06:00). Tin AI cần kết nối mạng để cập nhật.</p>
<button type="button" class="btn btn--primary" data-retry>Kết nối lại</button></div>`;
}

export function failState(err, opts) {
  return isOffline() ? offlineState() : errorState({ ...opts, code: err?.code || 'FETCH_FAILED' });
}

export function bindRetry(container, fn) {
  container
    .querySelectorAll('[data-retry]')
    .forEach((b) => b.addEventListener('click', fn, { once: true }));
}
