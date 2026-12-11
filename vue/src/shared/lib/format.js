const nf = new Intl.NumberFormat('vi-VN');

export function formatNumber(n) {
  return nf.format(n);
}

export function formatDecimal(n, digits = 1) {
  return new Intl.NumberFormat('vi-VN', { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n);
}

export function formatSalary(min, max) {
  return min === max ? `${min}` : `${min}–${max}`;
}

const HOUR = 3600000;
const DAY = 24 * HOUR;

export function timeAgo(iso, now) {
  const diff = Math.max(0, now - new Date(iso).getTime());
  if (diff < HOUR) return 'Vừa xong';
  if (diff < DAY) return `${Math.floor(diff / HOUR)} giờ`;
  const days = Math.floor(diff / DAY);
  if (days === 1) return 'Hôm qua';
  if (days < 30) return `${days} ngày`;
  return `${Math.floor(days / 30)} tháng`;
}

export function timeAgoLong(iso, now) {
  const s = timeAgo(iso, now);
  if (s === 'Hôm qua' || s === 'Vừa xong') return s;
  return `${s} trước`;
}

export function companyLogoText(name) {
  return String(name || '?').trim()[0].toUpperCase();
}
