import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT, readJSON, median, mid, bucketOf, parseVN } from './lib/util.mjs';
import { percentile } from './lib/salary.mjs';
import { countSkill, cooccurrence, trendRatio } from './lib/skills.mjs';

const config = readJSON('story.config.json');
const DATA = join(ROOT, '..', 'data');
const NOV = '2026-11';
const NOV25 = '2025-11';
const CHUNK = 100;

function monthKey(job) {
  return job.postedAt.slice(0, 7);
}

function round1(x) {
  return Math.round(x * 10) / 10;
}

export function aggregate(jobs, companies) {
  const companyById = new Map(companies.map((c) => [c.id, c]));
  const open = jobs
    .filter((j) => monthKey(j) === NOV)
    .sort((a, b) => parseVN(b.postedAt) - parseVN(a.postedAt) || a.id.localeCompare(b.id));
  const total = open.length;
  const byMonth = {};
  for (const j of jobs) {
    const k = monthKey(j);
    (byMonth[k] ??= []).push(j);
  }
  const months = Object.keys(config.months);
  const monthly = months.map((m) => ({ month: m, count: byMonth[m].length }));

  const fieldMarket = {};
  for (const j of open) {
    const key = `${j.field}|${j.level}`;
    (fieldMarket[key] ??= []).push(mid(j));
  }
  const marketOf = (j) => Math.round(median(fieldMarket[`${j.field}|${j.level}`]));
  const openingsBy = {};
  for (const j of open) openingsBy[j.companyId] = (openingsBy[j.companyId] ?? 0) + 1;

  const index = open.map((j, i) => ({
    slug: j.slug,
    title: j.title,
    companyId: j.companyId,
    field: j.field,
    level: j.level,
    workMode: j.workMode,
    city: j.city,
    salaryMin: j.salaryMin,
    salaryMax: j.salaryMax,
    skills: j.skills,
    postedAt: j.postedAt,
    file: Math.floor(i / CHUNK) + 1,
  }));

  const details = open.map((j) => ({
    id: j.id,
    slug: j.slug,
    title: j.title,
    companyId: j.companyId,
    field: j.field,
    level: j.level,
    expMin: j.expMin,
    expMax: j.expMax,
    expText: j.expText,
    salaryMin: j.salaryMin,
    salaryMax: j.salaryMax,
    workMode: j.workMode,
    region: j.region,
    city: j.city,
    district: j.district,
    lat: j.lat,
    lng: j.lng,
    skills: j.skills,
    skillReqs: j.skillReqs,
    summary: j.summary,
    responsibilities: j.responsibilities,
    benefits: j.benefits,
    postedAt: j.postedAt,
    expiresAt: j.expiresAt,
    ref: j.ref ?? { s: Math.round(mid(j)), m: marketOf(j) },
    companyOpenings: openingsBy[j.companyId] - 1,
  }));

  const salaryCells = {};
  for (const f of config.fields) {
    salaryCells[f] = config.buckets.map((b) => {
      const vals = open.filter((j) => j.field === f && bucketOf(j.expMin) === b).map(mid);
      return {
        bucket: b,
        p25: percentile(vals, 0.25),
        p50: percentile(vals, 0.5),
        p75: percentile(vals, 0.75),
        n: vals.length,
      };
    });
  }
  const salary = {
    period: 'Tháng 11/2026',
    unit: 'triệu đồng / tháng',
    method: 'Điểm giữa khoảng lương của từng tin; phân vị theo hạng gần nhất',
    fields: config.fields.map((f) => ({ key: f, label: config.fieldLabels[f] })),
    buckets: config.buckets.map((b) => ({
      key: b,
      label: config.bucketLabels[b][0],
      short: config.bucketLabels[b][1],
    })),
    cells: salaryCells,
  };

  const n25 = byMonth[NOV25];
  const allSkills = [...new Set(open.flatMap((j) => j.skills))];
  const stats = allSkills.map((name) => {
    const n = countSkill(open, name);
    const past = countSkill(n25, name);
    const ratio = past ? trendRatio(n, total, past, n25.length) : null;
    return {
      name,
      n,
      past,
      ratio,
      trend: ratio === null ? null : Math.round((ratio - 1) * 100),
      weight: ratio === null ? 0 : n * ratio,
    };
  });
  const top8 = stats
    .slice()
    .sort((a, b) => b.n - a.n)
    .slice(0, 8)
    .map(({ name, n, trend }) => ({ name, n, trend }));
  const cloudRaw = stats
    .slice()
    .sort((a, b) => b.weight - a.weight)
    .slice(0, config.skills.cloudSize);
  const maxTrend = Math.max(...cloudRaw.map((s) => s.trend));
  const cloud = cloudRaw.map((s, i) => ({
    name: s.name,
    n: s.n,
    trend: s.trend,
    size: config.skills.cloudSizes[i],
    tone:
      i === 0
        ? 'primary'
        : s.trend === maxTrend
          ? 'accent'
          : s.trend < 0
            ? 'down'
            : i < 3
              ? 'strong'
              : 'soft',
    rising: s.trend === maxTrend,
    falling: s.trend < 0,
  }));
  const minSize = config.skills.cloudSizes[config.skills.cloudSizes.length - 1];
  for (const s of top8) {
    if (s.trend < 0 && !cloud.some((c) => c.name === s.name))
      cloud.push({
        name: s.name,
        n: s.n,
        trend: s.trend,
        size: minSize,
        tone: 'down',
        rising: false,
        falling: true,
      });
  }
  const ytd = jobs.filter((j) => monthKey(j) >= '2026-01');
  const pairsMap = new Map();
  for (const [a, b] of config.skills.cooccurrence) {
    if (!pairsMap.has(a))
      pairsMap.set(a, { base: a, label: config.skills.cooccurrenceLabels[a] ?? a, items: [] });
    pairsMap.get(a).items.push({ name: b, pct: cooccurrence(ytd, a, b).pct });
  }
  const skills = {
    period: 'Tháng 11/2026',
    trendBasis: 'Thay đổi tỉ lệ tin yêu cầu kỹ năng so với tháng 11/2025',
    pairBasis: 'Tính trên các tin đăng từ 01/2026 đến 26/11/2026',
    top8,
    pairs: [...pairsMap.values()],
    cloud,
  };

  const regionCount = {};
  for (const r of config.regions) regionCount[r] = open.filter((j) => j.region === r).length;
  const tagsOf = (j) => {
    const tags = [j.field];
    const tag = config.regionTags[companyById.get(j.companyId).industry];
    if (tag) tags.push(tag);
    return tags;
  };
  const tagTotal = {};
  for (const j of open) for (const t of tagsOf(j)) tagTotal[t] = (tagTotal[t] ?? 0) + 1;
  const leadingFor = (region) => {
    const inR = open.filter((j) => j.region === region);
    const counts = {};
    for (const j of inR) for (const t of tagsOf(j)) counts[t] = (counts[t] ?? 0) + 1;
    return Object.entries(counts)
      .map(([t, c]) => ({ t, lq: c / inR.length / (tagTotal[t] / total) }))
      .sort((a, b) => b.lq - a.lq)
      .slice(0, 2)
      .map((x) => x.t);
  };
  const regionLabels = {
    'TP.HCM': 'TP.HCM',
    'Hà Nội': 'Hà Nội',
    'Đà Nẵng': 'Đà Nẵng',
    Khác: 'Khác / Remote',
  };
  const regions = config.regions.map((r) => ({
    key: r,
    label: regionLabels[r],
    count: regionCount[r],
    pct: Math.round((regionCount[r] / total) * 100),
    leading:
      r === 'Khác' ? [] : leadingFor(r).map((t) => config.fieldLabels[t]?.replace(' / ', '/') ?? t),
  }));
  const districtMap = new Map();
  for (const j of open) {
    const key = `${j.city}|${j.district ?? ''}`;
    if (!districtMap.has(key))
      districtMap.set(key, {
        region: j.region,
        city: j.city,
        district: j.district,
        lat: 0,
        lng: 0,
        count: 0,
        fields: {},
      });
    const d = districtMap.get(key);
    d.count++;
    d.lat += j.lat;
    d.lng += j.lng;
    d.fields[j.field] = (d.fields[j.field] ?? 0) + 1;
  }
  const districts = [...districtMap.values()]
    .map((d) => ({
      region: d.region,
      city: d.city,
      district: d.district,
      lat: Math.round((d.lat / d.count) * 10000) / 10000,
      lng: Math.round((d.lng / d.count) * 10000) / 10000,
      count: d.count,
      topField: config.fieldLabels[Object.entries(d.fields).sort((a, b) => b[1] - a[1])[0][0]],
    }))
    .sort((a, b) => b.count - a.count);
  const cityCenters = {
    'TP.HCM': [10.7769, 106.7009],
    'Hà Nội': [21.0285, 105.8342],
    'Đà Nẵng': [16.0544, 108.2022],
  };
  const geo = {
    period: 'Tháng 11/2026',
    total,
    regions,
    labels: Object.entries(cityCenters).map(([name, [lat, lng]]) => ({
      name,
      lat,
      lng,
      count: regionCount[name],
    })),
    districts,
  };

  const shareOf = (list, fieldsSet) =>
    list.filter((j) => fieldsSet.includes(j.field)).length / list.length;
  const groups = {
    'AI / Data': ['AI/ML', 'Data'],
    Frontend: ['Frontend'],
    Backend: ['Backend'],
    DevOps: ['DevOps'],
    Mobile: ['Mobile'],
  };
  const growth = Object.entries(groups)
    .map(([label, fs]) => ({
      label,
      fields: fs,
      pct: Math.round((shareOf(open, fs) / shareOf(byMonth['2026-01'], fs) - 1) * 100),
    }))
    .sort((a, b) => b.pct - a.pct);
  const q2 = [...byMonth['2026-04'], ...byMonth['2026-05'], ...byMonth['2026-06']];
  const salaryMedian = median(open.map(mid));
  const q2Median = median(q2.map(mid));
  const levelMedians = ['Intern', 'Junior', 'Middle', 'Senior'].map((level) => ({
    level,
    median: median(open.filter((j) => j.level === level).map(mid)),
  }));
  const senior = levelMedians.find((l) => l.level === 'Senior').median;
  const junior = levelMedians.find((l) => l.level === 'Junior').median;
  const oct = byMonth['2026-10'].length;
  const companyName = (id) => companyById.get(id).name;
  const featured = config.featured.map((slug) => {
    const j = open.find((x) => x.slug === slug);
    return {
      slug: j.slug,
      title: j.title,
      field: j.field,
      level: j.level,
      workMode: j.workMode,
      city: j.city,
      company: companyName(j.companyId),
      address: j.district ? `${j.district}, ${j.city}` : j.city,
      skills: j.skills.slice(0, 3),
      salaryMin: j.salaryMin,
      salaryMax: j.salaryMax,
      postedAt: j.postedAt,
    };
  });
  const y26 = monthly.filter((m) => m.month.startsWith('2026'));
  const home = {
    updatedAt: config.updatedAt,
    openJobs: total,
    kpi: {
      month: 11,
      count: total,
      prevCount: oct,
      growthPct: round1((total / oct - 1) * 100),
      spark: monthly.slice(-6).map((m) => m.count),
    },
    salary: { median: salaryMedian, q2Median, delta: round1(salaryMedian - q2Median) },
    fastest: growth[0],
    levels: levelMedians,
    seniorJuniorRatio: round1(senior / junior),
    regions: regions.map(({ key, label, count, pct }) => ({
      key,
      label: key === 'Khác' ? 'Khác' : label,
      count,
      pct,
    })),
    monthly: y26.map((m) => ({ label: `T${Number(m.month.slice(5))}`, count: m.count })),
    monthlyPrev: y26.map((m) => {
      const prev = monthly.find((x) => x.month === `2025-${m.month.slice(5)}`);
      return { label: `T${Number(m.month.slice(5))}`, count: prev ? prev.count : null };
    }),
    yoyPct: (() => {
      const last = y26[y26.length - 1];
      const prev = monthly.find((x) => x.month === `2025-${last.month.slice(5)}`);
      return prev ? round1((last.count / prev.count - 1) * 100) : null;
    })(),
    cloud,
    featured,
  };

  const meta = {
    updatedAt: config.updatedAt,
    updatedLabel: '06:00 · 26/11/2026',
    period: { from: '2024-12-01', to: config.updatedAt },
    totalJobs: jobs.length,
    openJobs: total,
    detailChunk: CHUNK,
    detailFiles: Math.ceil(total / CHUNK),
    fields: config.fields.map((f) => ({ key: f, label: config.fieldLabels[f] })),
    levels: config.levels,
    regions: config.regions,
    cityOptions: [
      { value: '', label: 'Tất cả thành phố' },
      { value: 'TP.HCM', label: 'TP. Hồ Chí Minh' },
      { value: 'Hà Nội', label: 'Hà Nội' },
      { value: 'Đà Nẵng', label: 'Đà Nẵng' },
    ],
    workModes: config.workModes,
    note: 'Số liệu thị trường là dữ liệu tạo sinh phục vụ học tập; tên công ty là hư cấu.',
  };

  return {
    meta,
    home,
    index,
    details,
    companies,
    salary,
    skills,
    geo,
    monthly: { months: monthly, year2026: home.monthly },
  };
}

export function writeData(result) {
  rmSync(join(DATA, 'jobs'), { recursive: true, force: true });
  mkdirSync(join(DATA, 'jobs'), { recursive: true });
  const w = (name, obj) => writeFileSync(join(DATA, name), JSON.stringify(obj));
  w('meta.json', result.meta);
  w('home.json', result.home);
  w('jobs-index.json', result.index);
  w('companies.json', result.companies);
  w('salary.json', result.salary);
  w('skills.json', result.skills);
  w('geo.json', result.geo);
  w('monthly.json', result.monthly);
  for (let i = 0; i < result.details.length; i += CHUNK) {
    const n = String(i / CHUNK + 1).padStart(2, '0');
    w(`jobs/detail-${n}.json`, result.details.slice(i, i + CHUNK));
  }
  w('news-fallback.json', readJSON('news-fallback.json'));
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const jobs = JSON.parse(readFileSync(join(ROOT, 'out', 'jobs.json'), 'utf8'));
  const companies = JSON.parse(readFileSync(join(ROOT, 'out', 'companies.json'), 'utf8'));
  writeData(aggregate(jobs, companies));
  console.log('aggregate: đã ghi /data');
}
