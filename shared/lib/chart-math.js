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

function escXml(s) {
  return String(s).replace(
    /[&<>"]/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c],
  );
}

export function salaryChart(data, fieldKey, { width = 760 } = {}) {
  const W = Math.max(300, Math.round(width));
  const small = W < 560;
  const H = small ? 280 : 340;
  const m = { l: small ? 30 : 42, r: small ? 14 : 28, t: 30, b: small ? 34 : 52 };
  const all = Object.values(data.cells).flat();
  const top = Math.max(...all.map((c) => c.p75));
  const step = top > 80 ? 20 : 10;
  const max = Math.ceil(top / step) * step;
  const span = Math.max(...data.buckets.map((b) => Number(b.key))) || 1;
  const pw = W - m.l - m.r;
  const ph = H - m.t - m.b;
  const x = (k) => +(m.l + (Number(k) / span) * pw).toFixed(1);
  const y = (v) => +(m.t + (1 - v / max) * ph).toFixed(1);
  const cells = data.cells[fieldKey] || [];
  const path = (arr, key) =>
    arr.map((c, i) => `${i ? 'L' : 'M'}${x(c.bucket)} ${y(c[key])}`).join(' ');
  let grid = '';
  for (let v = 0; v <= max; v += step) {
    grid += `<line class="sc-grid" x1="${m.l}" x2="${W - m.r}" y1="${y(v)}" y2="${y(v)}"/><text class="sc-ytick" x="${m.l - 8}" y="${y(v) + 4}" text-anchor="end">${v}</text>`;
  }
  const others = Object.entries(data.cells)
    .filter(([k]) => k !== fieldKey)
    .map(([, arr]) => `<path class="sc-other" d="${path(arr, 'p50')}"/>`)
    .join('');
  const band = cells.length
    ? `<path class="sc-band" d="${path(cells, 'p75')} ${cells
        .slice()
        .reverse()
        .map((c) => `L${x(c.bucket)} ${y(c.p25)}`)
        .join(' ')} Z"/><path class="sc-edge" d="${path(cells, 'p75')}"/><path class="sc-edge" d="${path(cells, 'p25')}"/><path class="sc-med" d="${path(cells, 'p50')}"/>`
    : '';
  const ticks = data.buckets
    .map((b) => {
      const k = Number(b.key);
      const c = cells.find((cc) => cc.bucket === b.key);
      const label = small ? `${k}${k === span ? '+' : ''}` : k === 0 ? '0 năm' : b.label;
      const n = !small && c ? `<text class="sc-n" x="${x(b.key)}" y="${H - m.b + 38}" text-anchor="middle">${c.n} tin</text>` : '';
      return `<text class="sc-xtick" x="${x(b.key)}" y="${H - m.b + 20}" text-anchor="middle">${escXml(label)}</text>${n}`;
    })
    .join('');
  const tips = [];
  const pts = cells
    .map((c, i) => {
      const b = data.buckets.find((bb) => bb.key === c.bucket) || { label: c.bucket };
      const px = x(c.bucket);
      const py = y(c.p50);
      const tw = 186;
      const th = 52;
      const tx = px + 14 + tw > W - 4 ? px - 14 - tw : px + 14;
      const ty = Math.min(Math.max(py - th - 10, 4), H - m.b - th);
      const l1 = `${b.label} · ${c.n} tin`;
      const l2 = `25–75%: ${formatVi(c.p25)}–${formatVi(c.p75)} tr`;
      tips.push(
        `<g class="sc-tip" data-i="${i}"><rect x="${tx}" y="${ty}" width="${tw}" height="${th}" rx="10"/><text x="${tx + 12}" y="${ty + 21}">${escXml(l1)}</text><text class="sc-tip2" x="${tx + 12}" y="${ty + 40}">${escXml(l2)}</text></g>`,
      );
      return `<g class="sc-pt" data-i="${i}"><title>${escXml(`${l1}. Trung vị ${formatVi(c.p50)} tr, ${l2}`)}</title><line class="sc-guide" x1="${px}" x2="${px}" y1="${m.t}" y2="${H - m.b}"/><circle class="sc-hit" cx="${px}" cy="${py}" r="18"/><circle class="sc-dot" cx="${px}" cy="${py}" r="5"/><text class="sc-val" x="${px}" y="${py - 12}" text-anchor="middle">${formatVi(c.p50)}</text></g>`;
    })
    .join('');
  const cap = small
    ? `<text class="sc-n" x="${W - m.r}" y="${H - 2}" text-anchor="end">số năm kinh nghiệm</text>`
    : '';
  return `<svg class="sc" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true" focusable="false"><style>${cells
    .map((_, i) => `.sc:has(.sc-pt[data-i="${i}"]:hover) .sc-tip[data-i="${i}"]{opacity:1}`)
    .join('')}</style>${grid}${others}${band}${ticks}${cap}${pts}${tips.join('')}</svg>`;
}

function niceStep(span) {
  const raw = span / 3;
  return [100, 200, 250, 300, 500, 1000, 2000].find((s) => s >= raw) || 5000;
}

export function monthlyCompare(cur, prev, { width = 760, height = 230, year = '', prevYear = '' } = {}) {
  const values = cur.map((m) => m.count);
  const old = prev.map((m) => m.count).filter((v) => v != null);
  const all = [...values, ...old];
  const step = niceStep(Math.max(...all) - Math.min(...all));
  const lo = Math.floor(Math.min(...all) / step) * step;
  const hi = Math.ceil(Math.max(...all) / step) * step;
  const top = 34;
  const bottom = height - 30;
  const padX = 12;
  const y = (v) => +(bottom - ((v - lo) / (hi - lo)) * (bottom - top)).toFixed(1);
  const n = cur.length;
  const x = (i) => +(padX + (i * (width - padX * 2)) / Math.max(1, n - 1)).toFixed(1);
  const pts = values.map((v, i) => ({ x: x(i), y: y(v) }));
  const prevPts = prev
    .map((m, i) => (m.count == null ? null : { x: x(i), y: y(m.count) }))
    .filter(Boolean);
  let grid = '';
  let axis = '';
  for (let v = lo; v <= hi; v += step) {
    grid += `<line x1="0" y1="${y(v)}" x2="${width}" y2="${y(v)}"/>`;
    axis += `<text x="0" y="${y(v) - 6}">${String(v).replace(/\B(?=(\d{3})+(?!\d))/g, '.')}</text>`;
  }
  const last = pts[pts.length - 1];
  const minI = values.indexOf(Math.min(...values));
  const tet =
    minI >= 0 && minI <= 1
      ? `<text class="note" x="${pts[minI].x}" y="${pts[minI].y - 14}" text-anchor="middle">Tết</text>`
      : '';
  const xl = cur
    .map((m, i) =>
      i % 2 === 0 || i === n - 1
        ? `<text x="${x(i)}" y="${height - 6}" text-anchor="${i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}">${escXml(m.label)}</text>`
        : '',
    )
    .join('');
  const legend = `<g class="legend"><line class="line" x1="${width - 190}" y1="10" x2="${width - 166}" y2="10" stroke-width="4"/><text x="${width - 160}" y="14">${escXml(year)}</text><line class="prev" x1="${width - 100}" y1="10" x2="${width - 76}" y2="10"/><text x="${width - 70}" y="14">${escXml(prevYear)}</text></g>`;
  return `<defs><linearGradient id="home-fill" x1="0" y1="0" x2="0" y2="1"><stop class="stop" offset="0" stop-opacity=".35"/><stop class="stop" offset="1" stop-opacity="0"/></linearGradient></defs><g class="grid" stroke-width="1">${grid}</g><g class="axis">${axis}</g>${legend}<path class="prev" d="${pathFrom(prevPts)}" fill="none"/><path d="${areaFrom(pts, bottom)}" fill="url(#home-fill)"/><path class="line" d="${pathFrom(pts)}" fill="none" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>${pts
    .slice(0, -1)
    .map((p) => `<circle class="dot" cx="${p.x}" cy="${p.y}" r="3.5"/>`)
    .join('')}${tet}<circle class="last" cx="${last.x}" cy="${last.y}" r="7"/><text class="last-label" x="${last.x - 14}" y="${last.y - 14}" text-anchor="end">${String(values[n - 1]).replace(/\B(?=(\d{3})+(?!\d))/g, '.')}</text><g class="axis axis--x">${xl}</g>`;
}
