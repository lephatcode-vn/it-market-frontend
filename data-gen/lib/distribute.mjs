export function distribute(total, weights) {
  const sum = weights.reduce((a, b) => a + b, 0);
  const raw = weights.map((w) => (sum > 0 ? (w / sum) * total : 0));
  const base = raw.map((x) => Math.floor(x));
  let rest = total - base.reduce((a, b) => a + b, 0);
  const order = raw
    .map((x, i) => ({ i, frac: x - Math.floor(x) }))
    .sort((a, b) => b.frac - a.frac || a.i - b.i);
  for (let k = 0; k < order.length && rest > 0; k++, rest--) base[order[k].i]++;
  return base;
}

export function distributeMap(total, shareMap) {
  const keys = Object.keys(shareMap);
  const counts = distribute(
    total,
    keys.map((k) => shareMap[k]),
  );
  return Object.fromEntries(keys.map((k, i) => [k, counts[i]]));
}

export function expandCounts(countMap) {
  const out = [];
  for (const [key, n] of Object.entries(countMap)) for (let i = 0; i < n; i++) out.push(key);
  return out;
}

export function sampleWithoutReplacement(rng, items, remaining, affinity) {
  const keys = Object.keys(remaining);
  return items.map((item) => {
    const weights = keys.map((k) => remaining[k] * (affinity ? affinity(item, k) : 1));
    let key = rng.weighted(keys, weights);
    if (remaining[key] <= 0) key = keys.find((k) => remaining[k] > 0);
    remaining[key]--;
    return key;
  });
}
