import { normalizeVi, tokens } from './normalize-vi.js';

export const PAGE_SIZE = 8;
export const PAGE_SIZES = [12, 24, 48];

export function pageSizeFor(cols, want = 0) {
  const c = Math.max(1, Math.floor(Number(cols) || 1));
  if (want) return Math.ceil(want / c) * c;
  return c * Math.max(2, Math.ceil(PAGE_SIZE / c));
}

export const CHIPS = [
  { id: 'data', label: 'Data', group: 'field', test: (j) => j.field === 'Data' },
  { id: 'ai-ml', label: 'AI / ML', group: 'field', test: (j) => j.field === 'AI/ML' },
  { id: 'frontend', label: 'Frontend', group: 'field', test: (j) => j.field === 'Frontend' },
  { id: 'backend', label: 'Backend', group: 'field', test: (j) => j.field === 'Backend' },
  { id: 'junior', label: 'Junior', group: 'level', test: (j) => j.level === 'Junior' },
  { id: 'senior', label: 'Senior', group: 'level', test: (j) => j.level === 'Senior' },
  { id: 'remote', label: 'Remote', group: 'mode', test: (j) => j.workMode === 'Remote' },
  { id: 'luong-25', label: 'Lương ≥ 25tr', group: 'salary', test: (j) => j.salaryMin >= 25 },
];

export const SORTS = [
  { id: 'moi-nhat', label: 'Mới nhất' },
  { id: 'luong-cao', label: 'Lương cao nhất' },
  { id: 'phu-hop', label: 'Phù hợp nhất' },
];

const CITY_ALIASES = {
  'TP.HCM': 'tp hcm ho chi minh sai gon',
  'Hà Nội': 'ha noi hn',
  'Đà Nẵng': 'da nang dn',
};

export function buildIndex(jobs, companies = []) {
  const byId = new Map(companies.map((c) => [c.id, c]));
  return jobs.map((j) => {
    const c = byId.get(j.companyId);
    const company = c ? c.name : '';
    const hay = normalizeVi(
      [
        j.title,
        company,
        j.field,
        j.level,
        j.workMode,
        j.city,
        CITY_ALIASES[j.city] || '',
        ...(j.skills || []),
      ].join(' '),
    );
    return {
      ...j,
      company,
      _h: ` ${hay} `,
      _t: ` ${normalizeVi(j.title)} `,
      _time: new Date(j.postedAt).getTime(),
    };
  });
}

function chipGroups(chipIds) {
  const groups = new Map();
  for (const id of chipIds) {
    const chip = CHIPS.find((c) => c.id === id);
    if (!chip) continue;
    if (!groups.has(chip.group)) groups.set(chip.group, []);
    groups.get(chip.group).push(chip);
  }
  return [...groups.values()];
}

function relevance(job, qTokens) {
  let score = 0;
  for (const t of qTokens) {
    if (job._t.includes(` ${t}`)) score += 3;
    else if (job._t.includes(t)) score += 2;
    else score += 1;
  }
  return score;
}

export function filterJobs(index, { q = '', city = '', chips = [], sort = 'moi-nhat' } = {}) {
  const qTokens = tokens(q);
  const groups = chipGroups(chips);
  const out = index.filter(
    (j) =>
      (!city || j.city === city) &&
      groups.every((g) => g.some((c) => c.test(j))) &&
      qTokens.every((t) => j._h.includes(t)),
  );
  const newest = (a, b) => b._time - a._time || (a.slug < b.slug ? -1 : 1);
  if (sort === 'luong-cao') {
    out.sort((a, b) => b.salaryMax - a.salaryMax || b.salaryMin - a.salaryMin || newest(a, b));
  } else if (sort === 'phu-hop' && qTokens.length) {
    const s = new Map(out.map((j) => [j, relevance(j, qTokens)]));
    out.sort((a, b) => s.get(b) - s.get(a) || newest(a, b));
  } else {
    out.sort(newest);
  }
  return out;
}

export function paginate(total, page, size = PAGE_SIZE) {
  const pages = Math.max(1, Math.ceil(total / size));
  const p = Math.min(Math.max(1, Math.floor(Number(page) || 1)), pages);
  const from = total ? (p - 1) * size + 1 : 0;
  const to = Math.min(total, p * size);
  return { page: p, pages, from, to, start: from ? from - 1 : 0, end: to };
}

export function pageList(page, pages) {
  if (pages <= 5) return Array.from({ length: pages }, (_, i) => i + 1);
  const set = new Set([1, pages, page - 1, page, page + 1]);
  if (page <= 2) set.add(2).add(3);
  if (page >= pages - 1) set.add(pages - 1).add(pages - 2);
  const nums = [...set].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  const out = [];
  for (let i = 0; i < nums.length; i++) {
    if (i && nums[i] - nums[i - 1] > 1) out.push('…');
    out.push(nums[i]);
  }
  return out;
}

export function filterLabel({ q = '', city = '', chips = [] } = {}, cityLabel = (c) => c) {
  const parts = [];
  if (q.trim()) parts.push(q.trim());
  for (const id of chips) {
    const chip = CHIPS.find((c) => c.id === id);
    if (chip) parts.push(chip.label);
  }
  if (city) parts.push(cityLabel(city));
  return parts.map((p) => `“${p}”`).join(', ');
}
