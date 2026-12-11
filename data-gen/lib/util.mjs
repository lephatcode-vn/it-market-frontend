import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

export function readJSON(rel) {
  return JSON.parse(readFileSync(join(ROOT, rel), 'utf8'));
}

export function stripVi(s) {
  return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
}

export function slugify(s) {
  return stripVi(s)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const OFFSET = 7 * 3600 * 1000;

export function vnTime(y, m, d, h = 0, min = 0) {
  return Date.UTC(y, m - 1, d, h, min) - OFFSET;
}

export function parseVN(iso) {
  return new Date(iso).getTime();
}

export function toVNISO(ms) {
  const d = new Date(ms + OFFSET);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())}T${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:00+07:00`;
}

export function monthOf(ms) {
  const d = new Date(ms + OFFSET);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

export function monthWindow(key) {
  const [y, m] = key.split('-').map(Number);
  const start = vnTime(y, m, 1);
  const end = m === 12 ? vnTime(y + 1, 1, 1) : vnTime(y, m + 1, 1);
  return { start, end };
}

export function bucketOf(expMin) {
  if (expMin <= 0) return '0';
  if (expMin === 1) return '1';
  if (expMin === 2) return '2';
  if (expMin <= 4) return '3';
  if (expMin <= 6) return '5';
  if (expMin <= 9) return '7';
  return '10';
}

export function median(values) {
  if (!values.length) return null;
  const s = values.slice().sort((a, b) => a - b);
  return s[Math.max(1, Math.ceil(s.length / 2)) - 1];
}

export function mid(job) {
  return (job.salaryMin + job.salaryMax) / 2;
}

export function pct(part, total, digits = 0) {
  const f = 10 ** digits;
  return Math.round((part / total) * 100 * f) / f;
}
