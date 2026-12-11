export function niceCeil(value, step = 10) {
  return Math.ceil(value / step) * step;
}

export function salaryScale(cells, minMax = 70) {
  const top = Math.max(0, ...cells.map((c) => c.p75));
  return Math.max(minMax, niceCeil(top));
}

export function salaryBars(cells, { height = 260, minMax = 70 } = {}) {
  const max = salaryScale(cells, minMax);
  const px = (v) => Math.round((v / max) * height);
  return {
    max,
    bars: cells.map((c) => ({
      bucket: c.bucket,
      median: c.p50,
      bandBottom: px(c.p25),
      bandHeight: px(c.p75) - px(c.p25),
      coreHeight: px(c.p50),
    })),
  };
}

export function formatRatio(r) {
  return r.toFixed(1).replace('.', ',');
}

export function formatVi(n) {
  return String(n).replace('.', ',');
}

export function salaryInsight(label, cells) {
  const start = cells.find((c) => c.bucket === '0').p50;
  const five = cells.find((c) => c.bucket === '5').p50;
  return {
    start,
    five,
    text: `${label}: lương trung vị tăng khoảng ${formatRatio(five / start)} lần sau 5 năm kinh nghiệm (từ ${formatVi(start)} lên ${formatVi(five)} triệu). Khoảng lương rộng dần theo thâm niên.`,
  };
}

export function trendLabel(t) {
  return t < 0 ? `−${Math.abs(t)}%` : `+${t}%`;
}

export function skillBars(top, { rising = 30 } = {}) {
  const max = Math.max(1, ...top.map((s) => s.n));
  return top.map((s) => ({
    ...s,
    width: Math.round((s.n / max) * 100),
    trendText: trendLabel(s.trend),
    tone: s.trend < 0 ? 'down' : s.trend >= rising ? 'rising' : 'up',
  }));
}

export function bubbleRadius(count, maxCount, maxRadius = 34, minRadius = 6) {
  if (count <= 0 || maxCount <= 0) return 0;
  return Math.max(minRadius, Math.round(Math.sqrt(count / maxCount) * maxRadius * 10) / 10);
}

export function linePoints(values, { width, height, min, max, padX = 0 }) {
  const n = values.length;
  const step = n > 1 ? (width - padX * 2) / (n - 1) : 0;
  return values.map((v, i) => ({
    x: Math.round((padX + i * step) * 10) / 10,
    y: Math.round((height - ((v - min) / (max - min)) * height) * 10) / 10,
  }));
}

export function pathFrom(points) {
  return points.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join(' ');
}

export function areaFrom(points, baseY) {
  if (!points.length) return '';
  const last = points[points.length - 1];
  return `${pathFrom(points)} L${last.x} ${baseY} L${points[0].x} ${baseY} Z`;
}
