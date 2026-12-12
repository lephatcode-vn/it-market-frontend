export const COL_GROUPS = [
  { key: 'new', label: 'Mới vào nghề', buckets: ['0', '1'] },
  { key: 'mid', label: 'Có kinh nghiệm', buckets: ['2', '3', '5'] },
  { key: 'senior', label: 'Lâu năm', buckets: ['7', '10'] },
];

export const ROW_GROUPS = [
  { key: 'product', label: 'Phát triển sản phẩm', fields: ['Frontend', 'Backend', 'Mobile'] },
  { key: 'infra', label: 'Dữ liệu & hạ tầng', fields: ['Data', 'AI/ML', 'DevOps'] },
];

export const COUNT = 'n';

const MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => MAP[c]);

const slug = (s) =>
  String(s)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');

const num = (n) => String(n).replace('.', ',');
const round1 = (n) => Math.round(n * 10) / 10;
const count = (n) => n.toLocaleString('vi-VN');

export function salaryTable(data, { sort = null, dir = 'desc', current = null } = {}) {
  const buckets = data.buckets.map((b) => b.key);
  const label = Object.fromEntries(data.buckets.map((b) => [b.key, b.label]));
  const fields = data.fields.filter((f) => Array.isArray(data.cells[f.key]));

  const colGroups = COL_GROUPS.map((g) => ({
    key: g.key,
    label: g.label,
    id: `st-g-${g.key}`,
    buckets: g.buckets.filter((b) => buckets.includes(b)),
  })).filter((g) => g.buckets.length);
  const grouped = new Set(colGroups.flatMap((g) => g.buckets));
  const rest = buckets.filter((b) => !grouped.has(b));
  if (rest.length) colGroups.push({ key: 'other', label: 'Khác', id: 'st-g-other', buckets: rest });

  const columns = colGroups.flatMap((g) =>
    g.buckets.map((b, i) => ({
      key: b,
      label: label[b],
      id: `st-b${slug(b)}`,
      groupId: g.id,
      start: i === 0,
    })),
  );

  const all = fields.flatMap((f) => data.cells[f.key].map((c) => c.p50));
  const lo = Math.min(...all);
  const hi = Math.max(...all);
  const heat = (v) => (hi > lo ? Math.round(((v - lo) / (hi - lo)) * 100) / 100 : 0);

  const maxOf = Object.fromEntries(
    columns.map((c) => [
      c.key,
      Math.max(
        ...fields.map((f) => data.cells[f.key].find((x) => x.bucket === c.key)?.p50 ?? -Infinity),
      ),
    ]),
  );

  const makeRow = (f) => {
    const byBucket = Object.fromEntries(data.cells[f.key].map((c) => [c.bucket, c]));
    const cells = columns.map((col) => {
      const c = byBucket[col.key];
      return {
        bucket: col.key,
        colId: col.id,
        groupId: col.groupId,
        start: col.start,
        p25: c.p25,
        p50: c.p50,
        p75: c.p75,
        n: c.n,
        text: num(c.p50),
        range: `${num(c.p25)}–${num(c.p75)}`,
        heat: heat(c.p50),
        isMax: c.p50 === maxOf[col.key],
      };
    });
    const n = cells.reduce((s, c) => s + c.n, 0);
    const leader = cells.length > 1 && cells.every((c) => c.isMax);
    if (leader) cells.forEach((c) => (c.isMax = false));
    return {
      key: f.key,
      label: f.label,
      id: `st-f-${slug(f.key)}`,
      current: f.key === current,
      leader,
      cells,
      n,
      nText: count(n),
    };
  };

  const value = (row) =>
    sort === COUNT ? row.n : (row.cells.find((c) => c.bucket === sort)?.p50 ?? 0);
  const order = (rows) =>
    sort
      ? [...rows].sort((a, b) => (dir === 'asc' ? value(a) - value(b) : value(b) - value(a)))
      : rows;

  const placed = new Set(ROW_GROUPS.flatMap((g) => g.fields));
  const rowGroups = [
    ...ROW_GROUPS.map((g) => ({ ...g, fields: g.fields })),
    { key: 'other', label: 'Khác', fields: fields.map((f) => f.key).filter((k) => !placed.has(k)) },
  ]
    .map((g) => ({
      key: g.key,
      label: g.label,
      id: `st-r-${g.key}`,
      rows: order(
        g.fields
          .map((k) => fields.find((f) => f.key === k))
          .filter(Boolean)
          .map(makeRow),
      ),
    }))
    .filter((g) => g.rows.length);

  const rows = rowGroups.flatMap((g) => g.rows);
  const avg = columns.map((col) => {
    const vals = rows.map((r) => r.cells.find((c) => c.bucket === col.key).p50);
    const v = round1(vals.reduce((s, x) => s + x, 0) / (vals.length || 1));
    return {
      bucket: col.key,
      colId: col.id,
      groupId: col.groupId,
      start: col.start,
      p50: v,
      text: num(v),
    };
  });

  return {
    period: data.period,
    unit: data.unit,
    method: data.method,
    sort,
    dir,
    colGroups,
    columns,
    rowGroups,
    footer: {
      label: `Trung bình ${rows.length} lĩnh vực`,
      cells: avg,
      total: rows.reduce((s, r) => s + r.n, 0),
      totalText: count(rows.reduce((s, r) => s + r.n, 0)),
    },
    span: 2 + columns.length + 1,
  };
}

export function nextSort(state, key) {
  if (state.sort !== key) return { sort: key, dir: 'desc' };
  if (state.dir === 'desc') return { sort: key, dir: 'asc' };
  return { sort: null, dir: 'desc' };
}

export function ariaSort(model, key) {
  if (model.sort !== key) return 'none';
  return model.dir === 'asc' ? 'ascending' : 'descending';
}

const ARROWS = {
  none: 'M8 10l4-4 4 4M8 14l4 4 4-4',
  descending: 'M12 5v14M6 13l6 6 6-6',
  ascending: 'M12 19V5M6 11l6-6 6 6',
};

export function sortIcon(state) {
  return `<svg class="an-tb__arrow" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="${ARROWS[state]}"/></svg>`;
}

function sortButton(model, key, text) {
  const state = ariaSort(model, key);
  return `<button type="button" class="an-tb__sort" data-sort="${esc(key)}">${text}${sortIcon(state)}</button>`;
}

export function salaryTableHTML(data, opts = {}, fieldIcon = () => '') {
  const m = salaryTable(data, opts);
  const colgroups = [
    '<colgroup><col class="an-tb__c-grp"><col class="an-tb__c-field"></colgroup>',
    ...m.colGroups.map(
      (g) =>
        `<colgroup class="an-tb__cg an-tb__cg--${g.key}"><col span="${g.buckets.length}"></colgroup>`,
    ),
    '<colgroup><col class="an-tb__c-count"></colgroup>',
  ].join('');

  const head1 = `<tr><th scope="colgroup" colspan="2" rowspan="2" id="st-field" class="an-tb__corner">Lĩnh vực</th>${m.colGroups
    .map(
      (g) =>
        `<th scope="colgroup" colspan="${g.buckets.length}" id="${g.id}" class="an-tb__grp an-tb__grp--${g.key}">${esc(g.label)}</th>`,
    )
    .join(
      '',
    )}<th scope="col" rowspan="2" id="st-count" class="an-tb__gh" aria-sort="${ariaSort(m, COUNT)}">${sortButton(
    m,
    COUNT,
    'Số tin',
  )}</th></tr>`;

  const head2 = `<tr>${m.columns
    .map(
      (c) =>
        `<th scope="col" id="${c.id}" headers="${c.groupId}"${c.start ? ' class="is-gs"' : ''} aria-sort="${ariaSort(m, c.key)}">${sortButton(m, c.key, esc(c.label))}</th>`,
    )
    .join('')}</tr>`;

  const bodies = m.rowGroups
    .map(
      (g) =>
        `<tbody class="an-tb__body">${g.rows
          .map(
            (r, i) =>
              `<tr${r.current ? ' class="is-cur"' : ''}>${
                i === 0
                  ? `<th scope="rowgroup" rowspan="${g.rows.length}" id="${g.id}" class="an-tb__rg"><span>${esc(g.label)}</span></th>`
                  : ''
              }<th scope="row" id="${r.id}" class="an-tb__field">${fieldIcon(r.key)}<span>${esc(r.label)}</span>${
                r.leader ? '<span class="an-tb__lead">Cao nhất mọi mốc</span>' : ''
              }${r.current ? '<span class="an-tb__cur">Đang xem</span>' : ''}</th>${r.cells
                .map(
                  (c) =>
                    `<td headers="${g.id} ${r.id} ${c.groupId} ${c.colId}" class="an-tb__n${c.start ? ' is-gs' : ''}${c.isMax ? ' is-max' : ''}" style="--h:${c.heat}"><span class="an-tb__v">${c.text}${
                      c.isMax
                        ? '<span class="an-tb__top" aria-hidden="true">▲</span><span class="sr-only"> (cao nhất)</span>'
                        : ''
                    }</span><span class="an-tb__r">${c.range}</span></td>`,
                )
                .join(
                  '',
                )}<td headers="${g.id} ${r.id} st-count" class="an-tb__g">${r.nText}</td></tr>`,
          )
          .join('')}</tbody>`,
    )
    .join('');

  const foot = `<tfoot><tr><th scope="row" colspan="2" id="st-avg">${esc(m.footer.label)}</th>${m.footer.cells
    .map(
      (c) =>
        `<td headers="st-avg ${c.groupId} ${c.colId}"${c.start ? ' class="is-gs"' : ''}>${c.text}</td>`,
    )
    .join(
      '',
    )}<td headers="st-avg st-count" class="an-tb__g"><small>tổng</small> ${m.footer.totalText}</td></tr><tr><td colspan="${m.span}" class="an-tb__src"><span>Nguồn: ${m.footer.totalText} tin có ghi lương, ${esc(
    String(m.period).toLowerCase(),
  )}. ${esc(m.method)}.</span></td></tr></tfoot>`;

  return `<table class="an-tb"><caption id="st-cap"><b>Bảng 1. Lương trung vị theo lĩnh vực và năm kinh nghiệm</b><span>Đơn vị: ${esc(
    m.unit,
  )}. Số nhỏ dưới mỗi ô là khoảng 25–75% số tin.</span></caption>${colgroups}<thead>${head1}${head2}</thead>${bodies}${foot}</table>`;
}
