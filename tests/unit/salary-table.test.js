import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  salaryTable,
  salaryTableHTML,
  nextSort,
  ariaSort,
  COUNT,
} from '../../shared/lib/salary-table.js';

const salary = JSON.parse(readFileSync(new URL('../../data/salary.json', import.meta.url)));

describe('bảng tra lương', () => {
  it('chia cột theo nhóm kinh nghiệm và phủ đủ mọi mốc', () => {
    const t = salaryTable(salary);
    expect(t.colGroups.map((g) => g.buckets.length)).toEqual([2, 3, 2]);
    expect(t.columns.map((c) => c.key)).toEqual(salary.buckets.map((b) => b.key));
    expect(t.span).toBe(2 + salary.buckets.length + 1);
  });

  it('chia hàng theo nhóm lĩnh vực và giữ đủ 6 lĩnh vực', () => {
    const t = salaryTable(salary);
    const keys = t.rowGroups.flatMap((g) => g.rows.map((r) => r.key));
    expect(keys.sort()).toEqual(salary.fields.map((f) => f.key).sort());
    expect(t.rowGroups.every((g) => g.rows.length === 3)).toBe(true);
  });

  it('số trong ô lấy đúng từ salary.json', () => {
    const t = salaryTable(salary);
    const row = t.rowGroups.flatMap((g) => g.rows).find((r) => r.key === 'Backend');
    const src = salary.cells.Backend.find((c) => c.bucket === '3');
    const cell = row.cells.find((c) => c.bucket === '3');
    expect(cell.p50).toBe(src.p50);
    expect(cell.range).toBe(`${src.p25}–${src.p75}`.replace(/\./g, ','));
    expect(row.n).toBe(salary.cells.Backend.reduce((s, c) => s + c.n, 0));
  });

  it('lĩnh vực cao nhất ở mọi cột có nhãn riêng, độ đậm trong khoảng 0–1', () => {
    const t = salaryTable(salary);
    const rows = t.rowGroups.flatMap((g) => g.rows);
    for (const col of t.columns) {
      const vals = rows.map((r) => r.cells.find((c) => c.bucket === col.key));
      const max = Math.max(...vals.map((v) => v.p50));
      expect(vals.filter((v) => v.isMax).every((v) => v.p50 === max)).toBe(true);
    }
    const leaders = rows.filter((r) => r.leader);
    expect(leaders.map((r) => r.key)).toEqual(['AI/ML']);
    expect(leaders[0].cells.some((c) => c.isMax)).toBe(false);
    expect(salaryTableHTML(salary)).toContain('Cao nhất mọi mốc');
    const heats = rows.flatMap((r) => r.cells.map((c) => c.heat));
    expect(Math.min(...heats)).toBe(0);
    expect(Math.max(...heats)).toBe(1);
  });

  it('dòng tổng là trung bình trung vị và tổng số tin', () => {
    const t = salaryTable(salary);
    const avg0 =
      salary.fields.reduce((s, f) => s + salary.cells[f.key][0].p50, 0) / salary.fields.length;
    expect(t.footer.cells[0].p50).toBeCloseTo(avg0, 1);
    const total = salary.fields.reduce(
      (s, f) => s + salary.cells[f.key].reduce((a, c) => a + c.n, 0),
      0,
    );
    expect(t.footer.total).toBe(total);
  });

  it('sắp xếp trong từng nhóm hàng, giảm rồi tăng rồi bỏ', () => {
    const desc = salaryTable(salary, { sort: '10', dir: 'desc' });
    for (const g of desc.rowGroups) {
      const v = g.rows.map((r) => r.cells.at(-1).p50);
      expect(v).toEqual([...v].sort((a, b) => b - a));
    }
    const asc = salaryTable(salary, { sort: COUNT, dir: 'asc' });
    for (const g of asc.rowGroups) {
      const v = g.rows.map((r) => r.n);
      expect(v).toEqual([...v].sort((a, b) => a - b));
    }
    let s = { sort: null, dir: 'desc' };
    s = nextSort(s, '3');
    expect(s).toEqual({ sort: '3', dir: 'desc' });
    s = nextSort(s, '3');
    expect(s).toEqual({ sort: '3', dir: 'asc' });
    s = nextSort(s, '3');
    expect(s.sort).toBe(null);
    expect(ariaSort(desc, '10')).toBe('descending');
    expect(ariaSort(desc, '0')).toBe('none');
  });

  it('HTML có caption, nhóm cột, ba phần bảng, scope và headers', () => {
    const html = salaryTableHTML(salary, { current: 'Data' });
    expect(html).toContain('<caption id="st-cap">');
    expect(html.match(/<colgroup/g)).toHaveLength(5);
    expect(html.match(/<tbody/g)).toHaveLength(2);
    expect(html).toContain('<thead>');
    expect(html).toContain('<tfoot>');
    expect(html).toContain('scope="rowgroup" rowspan="3"');
    expect(html).toContain('scope="colgroup" colspan="3"');
    expect(html).toContain('colspan="2" rowspan="2"');
    expect(html).toContain('headers="st-r-infra st-f-data st-g-new st-b0"');
    expect(html.match(/class="is-cur"/g)).toHaveLength(1);
  });
});
