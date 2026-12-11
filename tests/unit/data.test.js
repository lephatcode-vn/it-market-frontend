import { describe, it, expect, beforeAll } from 'vitest';
import { createHash } from 'node:crypto';
import { generate, config } from '../../data-gen/generate.mjs';
import { aggregate } from '../../data-gen/aggregate.mjs';
import { runChecks } from '../../data-gen/validate.mjs';
import { distribute } from '../../data-gen/lib/distribute.mjs';
import { percentile, snapKeepRound } from '../../data-gen/lib/salary.mjs';

const hash = (obj) => createHash('sha256').update(JSON.stringify(obj)).digest('hex');

let first;

beforeAll(() => {
  first = generate();
}, 60000);

describe('thư viện dữ liệu', () => {
  it('chia số nguyên giữ đúng tổng', () => {
    expect(distribute(10, [1, 1, 1])).toEqual([4, 3, 3]);
    expect(distribute(1842, [0.46, 0.32, 0.12, 0.1]).reduce((a, b) => a + b, 0)).toBe(1842);
  });

  it('phân vị theo hạng gần nhất', () => {
    expect(percentile([5, 1, 3, 2, 4], 0.5)).toBe(3);
    expect(percentile([1, 2, 3, 4], 0.25)).toBe(1);
  });

  it('làm tròn trung vị giữ đúng số hiển thị', () => {
    expect(snapKeepRound(41.4)).toBe(41);
    expect(snapKeepRound(12.6)).toBe(12.5);
    expect(Math.round(snapKeepRound(23.4))).toBe(23);
  });
});

describe('dữ liệu tạo sinh', () => {
  it('cùng seed sinh ra giống hệt', () => {
    const second = generate();
    expect(hash(second)).toBe(hash(first));
  }, 60000);

  it('tổng từng tháng đúng bảng', () => {
    const counts = {};
    for (const j of first.jobs)
      counts[j.postedAt.slice(0, 7)] = (counts[j.postedAt.slice(0, 7)] ?? 0) + 1;
    expect(counts).toEqual(config.months);
  });

  it('mọi tin có công ty tồn tại', () => {
    const ids = new Set(first.companies.map((c) => c.id));
    expect(first.jobs.every((j) => ids.has(j.companyId))).toBe(true);
  });

  it('lương hợp lệ', () => {
    for (const j of first.jobs) {
      expect(j.salaryMin).toBeLessThanOrEqual(j.salaryMax);
      expect(j.salaryMin).toBeGreaterThanOrEqual(1);
      expect(j.salaryMax).toBeLessThanOrEqual(120);
    }
  });

  it('ngày đăng nằm trong 12/2024 → 26/11/2026', () => {
    const lo = new Date('2024-12-01T00:00:00+07:00').getTime();
    const hi = new Date('2026-11-26T06:00:00+07:00').getTime();
    expect(
      first.jobs.every((j) => {
        const t = new Date(j.postedAt).getTime();
        return t >= lo && t <= hi;
      }),
    ).toBe(true);
  });

  it('kỹ năng không trùng trong một tin', () => {
    expect(first.jobs.every((j) => new Set(j.skills).size === j.skills.length)).toBe(true);
  });

  it('bản ghi cố định giữ đúng nội dung', () => {
    for (const f of config.fixedJobs) {
      const j = first.jobs.find((x) => x.title === f.title && x.fixed);
      expect(j).toBeTruthy();
      expect([j.salaryMin, j.salaryMax]).toEqual(f.salary);
      expect(j.summary).toBe(f.summary);
      expect(j.responsibilities).toEqual(f.responsibilities);
      expect(j.skillReqs.map((s) => [s.name, s.score])).toEqual(f.skillReqs);
    }
  });

  it('tổng hợp ra đúng các con số của thiết kế', () => {
    const r = aggregate(first.jobs, first.companies);
    expect(r.index.length).toBe(1842);
    expect(r.index.filter((j) => j.field === 'Data').length).toBe(286);
    expect(r.home.salary.median).toBe(24);
    expect(r.skills.top8.map((s) => s.n)).toEqual([612, 557, 490, 384, 338, 301, 276, 240]);
  });

  it('validate.mjs sạch', () => {
    const failed = runChecks(first.jobs, first.companies).filter((x) => !x.ok);
    expect(failed).toEqual([]);
  });
});
