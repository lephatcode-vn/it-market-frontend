export function rankIndex(n, q) {
  return Math.max(1, Math.ceil(q * n));
}

export function percentile(values, q) {
  if (!values.length) return null;
  const sorted = values.slice().sort((a, b) => a - b);
  return sorted[rankIndex(sorted.length, q) - 1];
}

export function snapHalf(x) {
  return Math.round(x * 2) / 2;
}

export function snapKeepRound(x) {
  const lo = Math.floor(x * 2) / 2;
  const hi = Math.ceil(x * 2) / 2;
  const target = Math.round(x);
  const candidates = [lo, hi].filter((c) => Math.round(c) === target);
  if (!candidates.length) return snapHalf(x);
  return candidates.sort((a, b) => Math.abs(a - x) - Math.abs(b - x))[0];
}

export function cellTargets(median) {
  return {
    p25: snapHalf(median * 0.75),
    p50: snapKeepRound(median),
    p75: snapHalf(median * 1.3),
  };
}

export function crosses(a, b, anchor) {
  if (a === anchor) return b !== anchor;
  return (a < anchor && b > anchor) || (a > anchor && b < anchor);
}

export function medianStatus(values, target) {
  const n = values.length;
  const r = rankIndex(n, 0.5);
  let below = 0;
  let equal = 0;
  for (const v of values) {
    if (v < target) below++;
    else if (v === target) equal++;
  }
  return { n, r, below, equal, ok: below <= r - 1 && below + equal >= r };
}

export function splitSalary(mid, rng, spread = [0.26, 0.4]) {
  const width = mid * rng.range(spread[0], spread[1]);
  let min = Math.round(mid - width / 2);
  if (min < 3) min = Math.max(1, Math.floor(mid) - 1);
  let max = Math.round(mid * 2) - min;
  if (max <= min) {
    min = Math.floor(mid) - 1;
    max = Math.round(mid * 2) - min;
  }
  return [min, max];
}
