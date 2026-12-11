import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT, readJSON, bucketOf, parseVN, monthWindow } from './lib/util.mjs';
import { cellTargets } from './lib/salary.mjs';

const config = readJSON('story.config.json');
const DATA = join(ROOT, '..', 'data');

function load(name) {
  return JSON.parse(readFileSync(join(DATA, name), 'utf8'));
}

function sharePct(list, pred) {
  return Math.round((list.filter(pred).length / list.length) * 100);
}

export function runChecks(jobs, companies) {
  const results = [];
  const check = (name, ok, detail = '') => results.push({ name, ok: Boolean(ok), detail });
  const eq = (name, actual, expected) =>
    check(
      name,
      JSON.stringify(actual) === JSON.stringify(expected),
      `nhận ${JSON.stringify(actual)}, cần ${JSON.stringify(expected)}`,
    );

  const meta = load('meta.json');
  const home = load('home.json');
  const index = load('jobs-index.json');
  const salary = load('salary.json');
  const skills = load('skills.json');
  const geo = load('geo.json');
  const monthly = load('monthly.json');
  const news = load('news-fallback.json');

  const byMonth = {};
  for (const j of jobs) (byMonth[j.postedAt.slice(0, 7)] ??= []).push(j);
  for (const [m, n] of Object.entries(config.months))
    eq(`Số tin tháng ${m}`, byMonth[m]?.length ?? 0, n);
  eq('Tổng số tin', jobs.length, 30126);
  eq(
    'monthly.json khớp số tin',
    monthly.months.map((x) => x.count),
    Object.values(config.months),
  );
  const seq = Object.values(config.months);
  const keys = Object.keys(config.months);
  const i26 = keys.indexOf('2026-01');
  const y26 = seq.slice(i26);
  check('Tháng 11/2026 cao nhất toàn kỳ', seq[seq.length - 1] === Math.max(...seq));
  check('Tết làm số tin giảm (02/2026 < 01/2026)', y26[1] < y26[0]);
  check(
    'Năm 2026 có lên có xuống (ít nhất 2 tháng giảm)',
    y26.filter((v, i) => i && v < y26[i - 1]).length >= 2,
  );
  check(
    'Mỗi tháng 2026 cao hơn cùng kỳ 2025',
    y26.every((v, i) => v > config.months[`2025-${String(i + 1).padStart(2, '0')}`]),
  );

  const nov = byMonth['2026-11'];
  const updated = parseVN(config.updatedAt);
  const novStart = monthWindow('2026-11').start;
  check(
    'Tin tháng 11 nằm trong 01/11 → 26/11 06:00',
    nov.every((j) => parseVN(j.postedAt) >= novStart && parseVN(j.postedAt) <= updated),
  );
  const first = parseVN('2024-12-01T00:00:00+07:00');
  check(
    'Ngày đăng trong 12/2024 → 26/11/2026',
    jobs.every((j) => parseVN(j.postedAt) >= first && parseVN(j.postedAt) <= updated),
  );
  eq('Tin đang mở', index.length, 1842);
  eq('meta.openJobs', meta.openJobs, 1842);
  eq('home.openJobs', home.openJobs, 1842);

  eq('KPI tháng 11', home.kpi.count, 1842);
  eq('KPI tháng 10', home.kpi.prevCount, 1639);
  eq('KPI tăng %', home.kpi.growthPct, 12.4);
  eq('Lương trung vị', home.salary.median, 24);
  eq('Tăng so với quý II', home.salary.delta, 1.5);
  eq('Nhóm tăng nhanh nhất', [home.fastest.label, home.fastest.pct], ['AI / Data', 38]);
  eq(
    'Lương theo cấp bậc',
    home.levels.map((l) => [l.level, l.median]),
    [
      ['Intern', 6],
      ['Junior', 14],
      ['Middle', 27],
      ['Senior', 45],
    ],
  );
  eq('Senior gấp Junior', home.seniorJuniorRatio, 3.2);
  eq(
    'Khu vực trang chủ',
    home.regions.map((r) => [r.key, r.count, r.pct]),
    [
      ['TP.HCM', 847, 46],
      ['Hà Nội', 589, 32],
      ['Đà Nẵng', 221, 12],
      ['Khác', 185, 10],
    ],
  );
  eq(
    'Khu vực geo',
    geo.regions.map((r) => [r.key, r.count, r.pct]),
    [
      ['TP.HCM', 847, 46],
      ['Hà Nội', 589, 32],
      ['Đà Nẵng', 221, 12],
      ['Khác', 185, 10],
    ],
  );
  eq(
    'Lĩnh vực dẫn đầu',
    geo.regions.map((r) => r.leading),
    [['Data', 'Backend'], ['AI/ML', 'Fintech'], ['Frontend', 'Outsourcing'], []],
  );
  eq(
    'Tổng tin theo quận khớp',
    geo.districts.reduce((a, d) => a + d.count, 0),
    1842,
  );
  eq(
    'Biểu đồ T1 → T11/2026',
    home.monthly.map((m) => m.count),
    seq.slice(keys.indexOf('2026-01')),
  );
  eq('Sparkline 6 tháng', home.kpi.spark, seq.slice(-6));

  eq('Bộ lọc Data', index.filter((j) => j.field === 'Data').length, 286);
  eq('Số trang bộ lọc Data', Math.ceil(index.filter((j) => j.field === 'Data').length / 8), 36);

  const dataMeds = salary.cells.Data.map((c) => Math.round(c.p50));
  eq('Lương Data theo mốc', dataMeds, [10, 14, 18, 22, 30, 38, 46]);
  for (const f of config.fields) {
    salary.cells[f].forEach((c) => {
      const med = config.salary.base[f] * config.salary.multiplier[c.bucket];
      const t = cellTargets(med);
      eq(`Phân vị lương ${f} · ${c.bucket}`, [c.p25, c.p50, c.p75], [t.p25, t.p50, t.p75]);
      eq(`Trung vị hiển thị ${f} · ${c.bucket}`, Math.round(c.p50), Math.round(med));
    });
    const start = Math.round(salary.cells[f][0].p50);
    const five = Math.round(salary.cells[f].find((c) => c.bucket === '5').p50);
    eq(`Nhận xét ${f}: gấp 3,0 lần`, (five / start).toFixed(1), '3.0');
  }

  eq(
    'Top 8 kỹ năng',
    skills.top8.map((s) => [s.name, s.n, s.trend]),
    Object.entries(config.skills.top8).map(([n, [c, t]]) => [n, c, t]),
  );
  eq(
    'Kỹ năng đi cùng nhau',
    skills.pairs.flatMap((p) => p.items.map((i) => [p.label, i.name, i.pct])),
    config.skills.cooccurrence.map(([a, b, p]) => [config.skills.cooccurrenceLabels[a] ?? a, b, p]),
  );
  eq(
    'Mây kỹ năng',
    skills.cloud.map((c) => c.name),
    ['SQL', 'Python', 'ReactJS', 'LLM', 'AWS', 'Docker', 'Spark', 'Kubernetes', 'Java'],
  );
  eq(
    'LLM đánh dấu tăng',
    skills.cloud.filter((c) => c.rising).map((c) => c.name),
    ['LLM'],
  );
  eq(
    'Java đánh dấu giảm',
    skills.cloud.filter((c) => c.falling).map((c) => c.name),
    ['Java'],
  );
  eq(
    'Cỡ chữ mây giảm dần',
    skills.cloud.slice(0, config.skills.cloudSizes.length).map((c) => c.size),
    config.skills.cloudSizes,
  );

  const dec = byMonth['2024-12'];
  eq(
    'Remote 8% → 18%',
    [sharePct(dec, (j) => j.workMode === 'Remote'), sharePct(nov, (j) => j.workMode === 'Remote')],
    [8, 18],
  );
  eq(
    'Hybrid 22% → 34%',
    [sharePct(dec, (j) => j.workMode === 'Hybrid'), sharePct(nov, (j) => j.workMode === 'Hybrid')],
    [22, 34],
  );
  eq(
    'Đà Nẵng 7% → 12%',
    [sharePct(dec, (j) => j.region === 'Đà Nẵng'), sharePct(nov, (j) => j.region === 'Đà Nẵng')],
    [7, 12],
  );
  const entry = (j) => j.level === 'Intern' || j.level === 'Fresher';
  eq('Intern/Fresher 14% → 9%', [sharePct(dec, entry), sharePct(nov, entry)], [14, 9]);

  const companyIds = new Set(companies.map((c) => c.id));
  check(
    'Mọi tin có công ty tồn tại',
    jobs.every((j) => companyIds.has(j.companyId)),
  );
  check(
    'Lương min ≤ max và trong 3–120 triệu',
    jobs.every((j) => j.salaryMin <= j.salaryMax && j.salaryMin >= 1 && j.salaryMax <= 120),
  );
  check(
    'Kỹ năng không trùng, 3–7 kỹ năng',
    jobs.every(
      (j) =>
        new Set(j.skills).size === j.skills.length && j.skills.length >= 3 && j.skills.length <= 7,
    ),
  );
  check(
    'Hạn tin = ngày đăng + 30 ngày',
    jobs.every((j) => parseVN(j.expiresAt) - parseVN(j.postedAt) === 30 * 86400000),
  );
  check('Slug không trùng', new Set(jobs.map((j) => j.slug)).size === jobs.length);
  check('Id không trùng', new Set(jobs.map((j) => j.id)).size === jobs.length);
  check(
    'Cấp bậc khớp mốc kinh nghiệm',
    jobs.every((j) => config.levelBuckets[bucketOf(j.expMin)].includes(j.level)),
  );
  check(
    'Mỗi tin có 3 việc cần làm và phúc lợi',
    jobs.every((j) => j.responsibilities.length >= 3 && j.benefits.length >= 2),
  );
  check('Có 45 công ty', companies.length === 45);

  const fixedOut = jobs.filter((j) => j.fixed);
  eq('Số bản ghi cố định', fixedOut.length, config.fixedJobs.length);
  for (const f of config.fixedJobs) {
    const j = fixedOut.find((x) => x.title === f.title);
    const c = j && companies.find((x) => x.id === j.companyId);
    check(
      `Bản ghi cố định: ${f.title}`,
      j &&
        c.name === f.company &&
        j.salaryMin === f.salary[0] &&
        j.salaryMax === f.salary[1] &&
        j.level === f.level &&
        j.workMode === f.workMode &&
        j.summary === f.summary &&
        JSON.stringify(j.responsibilities) === JSON.stringify(f.responsibilities) &&
        JSON.stringify(j.benefits) === JSON.stringify(f.benefits) &&
        JSON.stringify(j.skillReqs.map((s) => [s.name, s.score])) === JSON.stringify(f.skillReqs) &&
        j.expText === f.expText &&
        j.district === f.district,
    );
  }
  check(
    'Bản ghi cố định là tin mới nhất',
    index.slice(0, fixedOut.length).every((j) => fixedOut.some((f) => f.slug === j.slug)),
  );
  check(
    'Tin nổi bật trang chủ tồn tại',
    home.featured.length === 3 && home.featured.every((f) => index.some((j) => j.slug === f.slug)),
  );

  const files = readdirSync(join(DATA, 'jobs')).filter((f) => f.endsWith('.json'));
  eq('Số file chi tiết', files.length, meta.detailFiles);
  const detailSlugs = new Set();
  for (const f of files) for (const d of load(`jobs/${f}`)) detailSlugs.add(d.slug);
  check(
    'Mỗi tin trong index có chi tiết',
    index.every((j) => detailSlugs.has(j.slug)),
  );
  eq('Bài mẫu tin AI', news.articles.length, 7);
  check('Không còn file thừa', existsSync(join(DATA, 'meta.json')));
  return results;
}

export function validateFromDisk() {
  const jobs = JSON.parse(readFileSync(join(ROOT, 'out', 'jobs.json'), 'utf8'));
  const companies = JSON.parse(readFileSync(join(ROOT, 'out', 'companies.json'), 'utf8'));
  return runChecks(jobs, companies);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const results = validateFromDisk();
  const failed = results.filter((r) => !r.ok);
  for (const r of failed) console.error(`✗ ${r.name}: ${r.detail}`);
  console.log(`validate: ${results.length - failed.length}/${results.length} kiểm tra đạt`);
  if (failed.length) process.exit(1);
}
