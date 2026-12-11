export const MIN_SKILLS = 3;
export const MAX_SKILLS = 7;

export function pickSkills(rng, pool) {
  const names = Object.keys(pool);
  let chosen = names.filter((n) => rng.chance(pool[n]));
  while (chosen.length < MIN_SKILLS) {
    const rest = names.filter((n) => !chosen.includes(n));
    chosen.push(
      rng.weighted(
        rest,
        rest.map((n) => pool[n]),
      ),
    );
  }
  if (chosen.length > MAX_SKILLS) {
    chosen.sort((a, b) => pool[b] - pool[a] + (rng.next() - 0.5) * 0.3);
    chosen = chosen.slice(0, MAX_SKILLS);
  }
  return chosen.sort(
    (a, b) => pool[b] * (0.75 + rng.next() * 0.5) - pool[a] * (0.75 + rng.next() * 0.5),
  );
}

export function countSkill(jobs, skill) {
  let n = 0;
  for (const j of jobs) if (j.skills.includes(skill)) n++;
  return n;
}

export function setSkillCount(rng, jobs, skill, target, weightOf, opts = {}) {
  const allowAny = opts.allowAny ?? false;
  let current = countSkill(jobs, skill);
  if (current > target) {
    const cands = jobs
      .filter((j) => !j.fixed && j.skills.includes(skill) && j.skills.length > MIN_SKILLS)
      .map((j) => ({ j, k: weightOf(j.field, skill) + rng.next() * 0.2 }))
      .sort((a, b) => a.k - b.k);
    for (const { j } of cands) {
      if (current <= target) break;
      j.skills = j.skills.filter((s) => s !== skill);
      current--;
    }
  } else if (current < target) {
    const cands = jobs
      .filter(
        (j) =>
          !j.fixed &&
          !j.skills.includes(skill) &&
          j.skills.length < MAX_SKILLS &&
          (allowAny || weightOf(j.field, skill) > 0),
      )
      .map((j) => ({ j, k: weightOf(j.field, skill) + rng.next() * 0.2 }))
      .sort((a, b) => b.k - a.k);
    for (const { j } of cands) {
      if (current >= target) break;
      j.skills.push(skill);
      current++;
    }
  }
  if (current !== target) throw new Error(`Không đạt số tin cho ${skill}: ${current} / ${target}`);
}

export function trendPct(c26, n26, c25, n25) {
  return Math.round((c26 / n26 / (c25 / n25) - 1) * 100);
}

export function trendRatio(c26, n26, c25, n25) {
  return c26 / n26 / (c25 / n25);
}

export function solvePastCount(c26, n26, n25, growth) {
  const ideal = ((c26 / n26) * n25) / (1 + growth / 100);
  const cands = [];
  for (let c = Math.max(1, Math.floor(ideal) - 6); c <= Math.ceil(ideal) + 6; c++) {
    if (trendPct(c26, n26, c, n25) === growth) cands.push(c);
  }
  if (!cands.length) throw new Error(`Không tìm được số tin cùng kỳ cho mức ${growth}%`);
  return cands.sort((a, b) => Math.abs(a - ideal) - Math.abs(b - ideal))[0];
}

export function cooccurrence(jobs, a, b) {
  let na = 0;
  let nab = 0;
  for (const j of jobs) {
    if (j.skills.includes(a)) {
      na++;
      if (j.skills.includes(b)) nab++;
    }
  }
  return { na, nab, pct: na ? Math.round((nab / na) * 100) : 0 };
}

export function setCooccurrence(rng, allJobs, editable, a, b, target, weightOf) {
  const { na, nab } = cooccurrence(allJobs, a, b);
  const valid = [];
  for (let t = 0; t <= na; t++) if (Math.round((t / na) * 100) === target) valid.push(t);
  if (!valid.length) throw new Error(`Không thể đạt ${a}→${b} ${target}%`);
  const goal = valid.sort((x, y) => Math.abs(x - nab) - Math.abs(y - nab))[0];
  let cur = nab;
  if (cur < goal) {
    const cands = editable
      .filter(
        (j) =>
          !j.fixed && j.skills.includes(a) && !j.skills.includes(b) && j.skills.length < MAX_SKILLS,
      )
      .map((j) => ({ j, k: weightOf(j.field, b) + rng.next() * 0.3 }))
      .sort((x, y) => y.k - x.k);
    for (const { j } of cands) {
      if (cur >= goal) break;
      j.skills.push(b);
      cur++;
    }
  } else if (cur > goal) {
    const cands = editable
      .filter(
        (j) =>
          !j.fixed && j.skills.includes(a) && j.skills.includes(b) && j.skills.length > MIN_SKILLS,
      )
      .map((j) => ({ j, k: weightOf(j.field, b) + rng.next() * 0.3 }))
      .sort((x, y) => x.k - y.k);
    for (const { j } of cands) {
      if (cur <= goal) break;
      j.skills = j.skills.filter((s) => s !== b);
      cur--;
    }
  }
  if (cur !== goal) throw new Error(`Không đạt đồng xuất hiện ${a}→${b}: ${cur}/${goal}`);
}
