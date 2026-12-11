import { CHIPS, SORTS } from './filter.js';

export const DEFAULT_STATE = { q: '', city: '', chips: [], sort: 'moi-nhat', page: 1, job: '' };
const CITIES = ['TP.HCM', 'Hà Nội', 'Đà Nẵng'];

export function readState(search) {
  const p = new URLSearchParams(search);
  const chipIds = (p.get('chip') || '')
    .split(',')
    .map((s) => s.trim())
    .filter((id, i, a) => id && a.indexOf(id) === i && CHIPS.some((c) => c.id === id));
  const sort = p.get('sort');
  const city = p.get('city') || '';
  const page = parseInt(p.get('page') || '1', 10);
  return {
    q: (p.get('q') || '').slice(0, 120),
    city: CITIES.includes(city) ? city : '',
    chips: CHIPS.map((c) => c.id).filter((id) => chipIds.includes(id)),
    sort: SORTS.some((s) => s.id === sort) ? sort : DEFAULT_STATE.sort,
    page: Number.isFinite(page) && page > 0 ? page : 1,
    job: p.get('job') || '',
  };
}

export function writeState(state) {
  const p = new URLSearchParams();
  const s = { ...DEFAULT_STATE, ...state };
  if (s.q.trim()) p.set('q', s.q.trim());
  if (s.city) p.set('city', s.city);
  if (s.chips.length)
    p.set(
      'chip',
      CHIPS.map((c) => c.id)
        .filter((id) => s.chips.includes(id))
        .join(','),
    );
  if (s.sort !== DEFAULT_STATE.sort) p.set('sort', s.sort);
  if (s.page > 1) p.set('page', String(s.page));
  if (s.job) p.set('job', s.job);
  const str = p.toString();
  return str ? `?${str}` : '';
}
