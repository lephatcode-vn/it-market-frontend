import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRng } from './lib/rng.mjs';
import {
  distribute,
  distributeMap,
  expandCounts,
  sampleWithoutReplacement,
} from './lib/distribute.mjs';
import {
  cellTargets,
  crosses,
  medianStatus,
  rankIndex,
  snapHalf,
  splitSalary,
} from './lib/salary.mjs';
import {
  pickSkills,
  setSkillCount,
  countSkill,
  solvePastCount,
  setCooccurrence,
  trendRatio,
} from './lib/skills.mjs';
import { ROOT, readJSON, slugify, vnTime, parseVN, toVNISO, monthWindow } from './lib/util.mjs';

export const config = readJSON('story.config.json');
const vocab = {
  companies: readJSON('vocab/companies.json'),
  districts: readJSON('vocab/districts.json'),
  skills: readJSON('vocab/skills.json'),
  jobs: readJSON('vocab/jobs.json'),
};

const NOV = '2026-11';
const NOV25 = '2025-11';

function weightOf(field, skill) {
  return vocab.skills[field]?.[skill] ?? 0;
}

function keyframeShares(frames, key, total) {
  const v = frames[key];
  const sum = Object.values(v).reduce((a, b) => a + b, 0);
  return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, x / sum]));
}

function interpolate(rng, frames, monthKeys, key, total, noise) {
  if (frames[key]) {
    const v = frames[key];
    const sum = Object.values(v).reduce((a, b) => a + b, 0);
    if (Math.abs(sum - total) < 1e-9 && Number.isInteger(sum)) return { ...v };
    return distributeMap(total, v);
  }
  const keys = Object.keys(frames).sort();
  const idx = monthKeys.indexOf(key);
  let a = keys[0];
  let b = keys[keys.length - 1];
  for (let i = 0; i < keys.length - 1; i++) {
    if (monthKeys.indexOf(keys[i]) <= idx && idx <= monthKeys.indexOf(keys[i + 1])) {
      a = keys[i];
      b = keys[i + 1];
    }
  }
  const ia = monthKeys.indexOf(a);
  const ib = monthKeys.indexOf(b);
  const t = ib === ia ? 0 : (idx - ia) / (ib - ia);
  const sa = keyframeShares(frames, a);
  const sb = keyframeShares(frames, b);
  const shares = {};
  for (const k of Object.keys(sa)) {
    shares[k] = (sa[k] * (1 - t) + sb[k] * t) * (1 + rng.range(-noise, noise));
  }
  return distributeMap(total, shares);
}

function buildCompanies() {
  return vocab.companies.map((c, i) => {
    const list = vocab.districts[c.city];
    const d = list.find((x) => x[0] === c.district) ?? list[0];
    const rng = createRng(config.seed + 101 + i);
    const benefits = rng.sample(vocab.jobs.benefits, 4);
    return {
      id: `c-${String(i + 1).padStart(2, '0')}`,
      name: c.name,
      industry: c.industry,
      size: c.size,
      city: c.city === 'Khác' ? c.district : c.city,
      region: c.city,
      district: c.city === 'Khác' ? null : c.district,
      lat: d[1],
      lng: d[2],
      letter: c.name[0],
      color: c.color,
      about: c.about,
      benefits,
    };
  });
}

function placeIn(rng, region, company) {
  const list = vocab.districts[region];
  let d;
  if (company.region === region && rng.chance(0.75)) {
    d = list.find((x) => x[0] === (company.district ?? company.city)) ?? rng.pick(list);
  } else {
    d = rng.pick(list);
  }
  const jitter = () => (rng.next() - 0.5) * 0.004;
  if (region === 'Khác')
    return { city: d[0], district: null, lat: d[1] + jitter(), lng: d[2] + jitter() };
  return { city: region, district: d[0], lat: d[1] + jitter(), lng: d[2] + jitter() };
}

function chooseCompany(rng, companies, region, field) {
  const ind = config.affinity.industry;
  const weights = companies.map((c) => {
    const match = c.region === region ? 1 : region === 'Khác' ? 0.25 : 0.035;
    const aff = (ind[c.industry] ?? ind.default)[field];
    return match * aff;
  });
  return rng.weighted(companies, weights);
}

function expFor(rng, bucket, level) {
  switch (bucket) {
    case '0':
      return level === 'Intern' ? [0, 0, 'Không yêu cầu'] : [0, 1, 'Dưới 1 năm'];
    case '1':
      return [1, 2, '1–2 năm'];
    case '2':
      return rng.chance(0.5) ? [2, 3, '2–3 năm'] : [2, 4, '2–4 năm'];
    case '3': {
      const lo = rng.chance(0.7) ? 3 : 4;
      return rng.chance(0.5) ? [lo, null, `${lo}+ năm`] : [lo, lo + 2, `${lo}–${lo + 2} năm`];
    }
    case '5': {
      const lo = rng.chance(0.7) ? 5 : 6;
      return rng.chance(0.6) ? [lo, null, `${lo}+ năm`] : [lo, lo + 3, `${lo}–${lo + 3} năm`];
    }
    case '7': {
      const lo = rng.pick([7, 7, 8]);
      return [lo, null, `${lo}+ năm`];
    }
    default:
      return [10, null, '10+ năm'];
  }
}

function makeTitle(rng, field, level, skills) {
  const base = rng.pick(vocab.jobs.titles[field]);
  let title = base;
  if (level === 'Intern') title = `${base} Intern`;
  else if (level === 'Fresher') title = `Fresher ${base}`;
  else if (level === 'Junior') title = rng.chance(0.6) ? `Junior ${base}` : base;
  else if (level === 'Senior') title = `Senior ${base}`;
  else if (level === 'Lead') title = rng.chance(0.5) ? `Lead ${base}` : `${base} Lead`;
  const top = skills[0];
  if (top && !title.includes(top) && rng.chance(0.4) && level !== 'Intern') title += ` (${top})`;
  return title;
}

function skillReqsFor(rng, skills) {
  return skills.map((name, i) => {
    let score;
    if (i < 2) score = rng.int(85, 96);
    else if (i < 4) score = rng.int(65, 84);
    else score = rng.int(45, 64);
    return { name, score, level: levelLabel(score) };
  });
}

export function levelLabel(score) {
  return score >= 85 ? 'Bắt buộc' : score >= 65 ? 'Quan trọng' : 'Nên có';
}

function cellMedian(field, bucket) {
  return config.salary.base[field] * config.salary.multiplier[bucket];
}

function buildCell(rng, n, med, fixedVals) {
  if (n < 4) throw new Error(`Ô lương quá nhỏ (${n})`);
  const { p25, p50, p75 } = cellTargets(med);
  const i25 = rankIndex(n, 0.25);
  const i50 = rankIndex(n, 0.5);
  const i75 = rankIndex(n, 0.75);
  const bounds = [
    [med * 0.5, p25],
    [p25, p50],
    [p50, p75],
    [p75, med * 1.6],
  ];
  const sizes = [i25 - 1, i50 - i25 - 1, i75 - i50 - 1, n - i75];
  const entries = [];
  sizes.forEach((size, s) => {
    const [lo, hi] = bounds[s];
    for (let k = 0; k < size; k++) {
      let v = snapHalf(lo + rng.next() * (hi - lo));
      v = Math.min(Math.max(v, Math.ceil(lo * 2) / 2), hi);
      entries.push({ v, kind: 'free', seg: s });
    }
  });
  entries.push({ v: p25, kind: 'anchor' }, { v: p50, kind: 'anchor' }, { v: p75, kind: 'anchor' });
  for (const f of fixedVals) {
    const seg = f < p25 ? 0 : f < p50 ? 1 : f < p75 ? 2 : 3;
    const pool = entries.filter((e) => e.kind === 'free' && e.seg === seg);
    if (!pool.length) throw new Error('Không chèn được bản ghi cố định vào ô lương');
    pool.sort((a, b) => Math.abs(a.v - f) - Math.abs(b.v - f));
    pool[0].v = f;
    pool[0].kind = 'fixed';
  }
  return { entries, anchors: [p25, p50, p75] };
}

function canMove(job, to, cells, levelTargets) {
  if (job.locked) return false;
  const cell = cells.get(job.cell);
  for (const a of cell.anchors) if (crosses(job.v, to, a)) return false;
  const t = levelTargets[job.level];
  if (t !== undefined && crosses(job.v, to, t)) return false;
  return true;
}

function fixMedianByMoves(pool, target, mover) {
  for (let guard = 0; guard < 100000; guard++) {
    const st = medianStatus(
      pool.map((j) => j.v),
      target,
    );
    if (st.ok) return;
    if (st.below > st.r - 1) {
      const cand = pool
        .filter((j) => j.v < target && mover(j, target))
        .sort((a, b) => b.v - a.v)[0];
      if (!cand) throw new Error(`Không chỉnh được trung vị ${target}`);
      cand.v = target;
    } else {
      const cand = pool
        .filter((j) => j.v > target && mover(j, target))
        .sort((a, b) => a.v - b.v)[0];
      if (!cand) throw new Error(`Không chỉnh được trung vị ${target}`);
      cand.v = target;
    }
  }
  throw new Error('Vòng lặp trung vị không hội tụ');
}

function fixLevelMedian(rng, nov, cells, L, N, T, buckets, fixedTargets) {
  const lb = config.levelBuckets;
  const inL = () => nov.filter((j) => j.level === L);
  if (!inL().some((j) => j.v === T)) {
    const pinCands = inL()
      .filter((j) => !j.locked && canMove(j, T, cells, fixedTargets))
      .sort((a, b) => Math.abs(a.v - T) - Math.abs(b.v - T));
    if (!pinCands.length) throw new Error(`Không ghim được trung vị ${L}`);
    pinCands[0].v = T;
    pinCands[0].locked = true;
    pinCands[0].pinned = true;
  } else {
    const eq = inL().find((j) => j.v === T);
    eq.pinned = true;
  }
  const original = inL().length;
  const toggleable = (j) =>
    !j.fixed &&
    !j.pinned &&
    buckets.includes(j.bucket) &&
    lb[j.bucket].includes(L) &&
    lb[j.bucket].includes(N);
  for (let guard = 0; guard < 20000; guard++) {
    const S = inL();
    const st = medianStatus(
      S.map((j) => j.v),
      T,
    );
    if (st.ok) return;
    const tooLow = st.below > st.r - 1;
    const out = S.filter((j) => toggleable(j) && (tooLow ? j.v < T : j.v > T)).sort(
      (a, b) => b.z - a.z,
    );
    const inn = nov
      .filter((j) => j.level === N && toggleable(j) && (tooLow ? j.v > T : j.v < T))
      .sort((a, b) => a.z - b.z);
    const preferOut = S.length > original;
    let moved = false;
    for (const choice of preferOut ? ['out', 'in'] : ['in', 'out']) {
      if (choice === 'out' && out.length) {
        out[0].level = N;
        moved = true;
        break;
      }
      if (choice === 'in' && inn.length) {
        inn[0].level = L;
        moved = true;
        break;
      }
    }
    if (!moved) throw new Error(`Không cân được trung vị cấp ${L}`);
  }
  throw new Error(`Không hội tụ trung vị cấp ${L}`);
}

export function generate() {
  const rng = createRng(config.seed);
  const companies = buildCompanies();
  const byName = new Map(companies.map((c) => [c.name, c]));
  const monthKeys = Object.keys(config.months);
  const fields = config.fields;
  const jobs = [];

  monthKeys.forEach((key, idx) => {
    const total = config.months[key];
    const fieldCounts = interpolate(
      rng,
      config.fieldKeyframes,
      monthKeys,
      key,
      total,
      config.noise,
    );
    const regionCounts = interpolate(
      rng,
      config.regionKeyframes,
      monthKeys,
      key,
      total,
      config.noise,
    );
    const modeCounts = interpolate(rng, config.modeKeyframes, monthKeys, key, total, config.noise);
    const entryFrames = Object.fromEntries(
      Object.entries(config.entryKeyframes).map(([k, v]) => [k, { e: v, r: config.months[k] - v }]),
    );
    const entry = interpolate(rng, entryFrames, monthKeys, key, total, config.noise).e;
    const rest = distributeMap(total - entry, config.bucketShares);
    const bucketCounts = { 0: entry, ...rest };

    const fixed = key === NOV ? config.fixedJobs : [];
    for (const f of fixed) {
      fieldCounts[f.field]--;
      regionCounts[f.city]--;
      modeCounts[f.workMode]--;
      bucketCounts[f.bucket]--;
    }
    const n = total - fixed.length;
    const fieldList = rng.shuffle(expandCounts(fieldCounts));
    const regionList = sampleWithoutReplacement(
      rng,
      fieldList,
      { ...regionCounts },
      (f, r) => config.affinity.region[r][f],
    );
    const modeList = sampleWithoutReplacement(rng, fieldList, { ...modeCounts }, (f, m) =>
      m === 'Remote' ? config.affinity.remote[f] : 1,
    );
    const bucketList = sampleWithoutReplacement(rng, fieldList, { ...bucketCounts }, (f, b) =>
      b === '0' && (f === 'DevOps' || f === 'AI/ML') ? 0.55 : 1,
    );
    const { start, end: monthEnd } = monthWindow(key);
    const end = key === NOV ? parseVN(config.openCutoff) : monthEnd;
    const tf =
      config.salary.timeFactor[0] +
      ((config.salary.timeFactor[1] - config.salary.timeFactor[0]) *
        Math.min(idx, monthKeys.length - 2)) /
        (monthKeys.length - 2);

    for (let i = 0; i < n; i++) {
      const field = fieldList[i];
      const region = regionList[i];
      const company = chooseCompany(rng, companies, region, field);
      const place = placeIn(rng, region, company);
      const day = Math.floor(rng.next() * ((end - start) / 86400000));
      const postedAt = start + day * 86400000 + rng.int(7 * 60, 21 * 60) * 60000;
      jobs.push({
        month: key,
        field,
        region,
        workMode: modeList[i],
        bucket: bucketList[i],
        companyId: company.id,
        ...place,
        postedAt: Math.min(postedAt, end - 3600000),
        skills: pickSkills(rng, vocab.skills[field]),
        tf,
        fixed: false,
      });
    }
    for (const f of fixed) {
      const company = byName.get(f.company);
      const list = vocab.districts[f.city];
      const d = list.find((x) => x[0] === f.district);
      jobs.push({
        month: key,
        field: f.field,
        region: f.city,
        city: f.city,
        district: f.district,
        lat: d[1],
        lng: d[2],
        workMode: f.workMode,
        bucket: f.bucket,
        companyId: company.id,
        postedAt: parseVN(f.postedAt),
        skills: f.skillReqs.map((s) => s[0]),
        level: f.level,
        salaryMin: f.salary[0],
        salaryMax: f.salary[1],
        v: (f.salary[0] + f.salary[1]) / 2,
        tf: 1,
        fixed: true,
        spec: f,
      });
    }
  });

  const nov = jobs.filter((j) => j.month === NOV);
  const others = jobs.filter((j) => j.month !== NOV);
  const lb = config.levelBuckets;
  const thr = config.levelThresholds;

  for (const j of others) {
    const med = cellMedian(j.field, j.bucket) * j.tf;
    j.v = Math.max(3, snapHalf(med * Math.exp(0.16 * rng.normal())));
    j.z = j.v / med;
    const opts = lb[j.bucket];
    j.level = opts.length === 1 ? opts[0] : j.z < thr[j.bucket] ? opts[0] : opts[1];
  }

  const cells = new Map();
  for (const f of fields) {
    for (const b of config.buckets) {
      const members = nov.filter((j) => j.field === f && j.bucket === b);
      const med = cellMedian(f, b);
      const fixedJobs = members.filter((j) => j.fixed);
      const cell = buildCell(
        rng,
        members.length,
        med,
        fixedJobs.map((j) => j.v),
      );
      const key = `${f}|${b}`;
      cells.set(key, cell);
      const fixedEntries = cell.entries.filter((e) => e.kind === 'fixed');
      for (const j of fixedJobs) {
        const e = fixedEntries.find((x) => x.v === j.v && !x.used);
        e.used = true;
        j.locked = true;
      }
      const free = rng.shuffle(cell.entries.filter((e) => e.kind !== 'fixed'));
      members
        .filter((j) => !j.fixed)
        .forEach((j, i) => {
          j.v = free[i].v;
          j.locked = free[i].kind === 'anchor';
        });
      for (const j of members) {
        j.cell = key;
        j.z = j.v / med;
      }
    }
  }

  for (const j of nov) {
    if (j.fixed) continue;
    const opts = lb[j.bucket];
    j.level = opts.length === 1 ? opts[0] : j.z < thr[j.bucket] ? opts[0] : opts[1];
  }

  const lm = config.salary.levelMedians;
  const fixedTargets = {};
  const steps = [
    ['Intern', 'Fresher', ['0']],
    ['Junior', 'Middle', ['2', '3']],
    ['Middle', 'Senior', ['5']],
    ['Senior', 'Lead', ['7', '10']],
  ];
  for (const [L, N, buckets] of steps) {
    fixLevelMedian(rng, nov, cells, L, N, lm[L], buckets, fixedTargets);
    fixedTargets[L] = lm[L];
  }

  fixMedianByMoves(nov, config.salary.overallMedian, (j, t) => canMove(j, t, cells, fixedTargets));

  const q2 = others.filter((j) => ['2026-04', '2026-05', '2026-06'].includes(j.month));
  fixMedianByMoves(q2, config.salary.q2Median, (j) => !j.fixed);

  for (const j of jobs) {
    if (j.fixed) {
      const f = j.spec;
      Object.assign(j, {
        title: f.title,
        expMin: f.expMin,
        expMax: f.expMax,
        expText: f.expText,
        skillReqs: f.skillReqs.map(([name, score]) => ({ name, score, level: levelLabel(score) })),
        summary: f.summary,
        responsibilities: f.responsibilities,
        benefits: f.benefits,
        ref: { s: f.ref[0], m: f.ref[1] },
      });
      continue;
    }
    const [smin, smax] = splitSalary(j.v, rng);
    j.salaryMin = smin;
    j.salaryMax = smax;
    const [emin, emax, etext] = expFor(rng, j.bucket, j.level);
    j.expMin = emin;
    j.expMax = emax;
    j.expText = etext;
  }

  const novN = nov.length;
  const n25jobs = jobs.filter((j) => j.month === NOV25);
  const sk = config.skills;
  for (const [name, [target]] of Object.entries({ ...sk.top8, ...sk.extra })) {
    setSkillCount(rng, nov, name, target, weightOf);
  }
  const protectedSkills = new Set([...Object.keys(sk.top8), ...Object.keys(sk.extra)]);
  const allSkills = new Set(jobs.flatMap((j) => j.skills));
  for (const name of allSkills) {
    if (protectedSkills.has(name)) continue;
    const c = countSkill(nov, name);
    if (c > sk.cap) setSkillCount(rng, nov, name, sk.cap, weightOf);
  }

  for (const [name, [target, growth]] of Object.entries({ ...sk.top8, ...sk.extra })) {
    const c25 = solvePastCount(target, novN, n25jobs.length, growth);
    setSkillCount(rng, n25jobs, name, c25, weightOf);
  }
  const k8 = sk.top8.Kubernetes[0];
  const k8w = k8 * trendRatio(k8, novN, countSkill(n25jobs, 'Kubernetes'), n25jobs.length);
  for (const name of allSkills) {
    if (protectedSkills.has(name)) continue;
    const c26 = countSkill(nov, name);
    if (!c26) continue;
    const need = Math.max(1, Math.ceil((c26 * c26 * n25jobs.length) / (novN * (k8w * 0.85))));
    const c25 = countSkill(n25jobs, name);
    if (c25 < need) setSkillCount(rng, n25jobs, name, need, weightOf, { allowAny: true });
  }

  const ytd = jobs.filter((j) => j.month >= '2026-01');
  const editable = ytd.filter((j) => j.month !== NOV);
  for (const [a, b, p] of sk.cooccurrence) setCooccurrence(rng, ytd, editable, a, b, p, weightOf);

  for (const j of jobs) {
    if (j.fixed) continue;
    const company = companies.find((c) => c.id === j.companyId);
    j.title = makeTitle(rng, j.field, j.level, j.skills);
    j.skillReqs = skillReqsFor(rng, j.skills);
    j.summary = rng.pick(vocab.jobs.summaries[j.field]).replace('{company}', company.name);
    j.responsibilities = rng.sample(vocab.jobs.tasks[j.field], 3);
    j.benefits = rng.sample(vocab.jobs.benefits, rng.int(3, 4));
  }

  jobs.sort((a, b) => a.postedAt - b.postedAt || (a.fixed === b.fixed ? 0 : a.fixed ? 1 : -1));
  const perMonth = {};
  const slugs = new Set();
  const ordered = [
    ...jobs.filter((j) => j.fixed),
    ...jobs.filter((j) => !j.fixed && j.month === NOV).reverse(),
    ...jobs.filter((j) => j.month !== NOV).reverse(),
  ];
  for (const j of ordered) {
    let base = slugify(`${j.title} ${companies.find((c) => c.id === j.companyId).name}`);
    let slug = base;
    let k = 2;
    while (slugs.has(slug)) slug = `${base}-${k++}`;
    slugs.add(slug);
    j.slug = slug;
  }
  const out = jobs.map((j) => {
    perMonth[j.month] = (perMonth[j.month] ?? 0) + 1;
    const id = `j-${j.month}-${String(perMonth[j.month]).padStart(4, '0')}`;
    const expires = j.postedAt + 30 * 86400000;
    return {
      id,
      slug: j.slug,
      title: j.title,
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
      lat: Math.round(j.lat * 10000) / 10000,
      lng: Math.round(j.lng * 10000) / 10000,
      skills: j.skills,
      skillReqs: j.skillReqs,
      summary: j.summary,
      responsibilities: j.responsibilities,
      benefits: j.benefits,
      postedAt: toVNISO(j.postedAt),
      expiresAt: toVNISO(expires),
      companyId: j.companyId,
      fixed: j.fixed || undefined,
      ref: j.ref,
    };
  });
  return { companies, jobs: out };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const t0 = Date.now();
  const { companies, jobs } = generate();
  const dir = join(ROOT, 'out');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'jobs.json'), JSON.stringify(jobs));
  writeFileSync(join(dir, 'companies.json'), JSON.stringify(companies));
  console.log(`generate: ${jobs.length} tin, ${companies.length} công ty, ${Date.now() - t0}ms`);
}
