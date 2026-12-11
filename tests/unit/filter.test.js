import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  buildIndex,
  filterJobs,
  paginate,
  pageSizeFor,
  pageList,
  filterLabel,
} from '../../shared/lib/filter.js';
import { readState, writeState } from '../../shared/lib/url-state.js';
import { normalizeVi } from '../../shared/lib/normalize-vi.js';

const jobs = JSON.parse(readFileSync(new URL('../../data/jobs-index.json', import.meta.url)));
const companies = JSON.parse(readFileSync(new URL('../../data/companies.json', import.meta.url)));
const index = buildIndex(jobs, companies);

describe('lọc việc làm', () => {
  it('bỏ dấu tiếng Việt', () => {
    expect(normalizeVi('Hà Nội')).toBe('ha noi');
    expect(normalizeVi('Đà Nẵng')).toBe('da nang');
    const a = filterJobs(index, { q: 'ha noi' });
    const b = filterJobs(index, { q: 'Hà Nội' });
    expect(a.length).toBeGreaterThan(0);
    expect(a.length).toBe(b.length);
    expect(a.every((j) => j.city === 'Hà Nội')).toBe(true);
  });

  it('bộ lọc Data ra 286 tin', () => {
    expect(filterJobs(index, { chips: ['data'] })).toHaveLength(286);
  });

  it('không lọc gì ra đủ 1.842 tin', () => {
    expect(filterJobs(index)).toHaveLength(1842);
  });

  it('kết hợp nhiều chip: cùng nhóm là hoặc, khác nhóm là và', () => {
    const data = filterJobs(index, { chips: ['data'] }).length;
    const ai = filterJobs(index, { chips: ['ai-ml'] }).length;
    expect(filterJobs(index, { chips: ['data', 'ai-ml'] })).toHaveLength(data + ai);
    const combo = filterJobs(index, { chips: ['data', 'senior', 'luong-25'] });
    expect(combo.length).toBeGreaterThan(0);
    expect(
      combo.every((j) => j.field === 'Data' && j.level === 'Senior' && j.salaryMin >= 25),
    ).toBe(true);
    expect(combo.length).toBeLessThan(data);
  });

  it('lọc thành phố và tìm theo kỹ năng, công ty', () => {
    const dn = filterJobs(index, { city: 'Đà Nẵng' });
    expect(dn.every((j) => j.city === 'Đà Nẵng')).toBe(true);
    expect(
      filterJobs(index, { q: 'mekong data' }).every((j) => j.company === 'Mekong Data Lab'),
    ).toBe(true);
    expect(
      filterJobs(index, { q: 'kafka' }).every(
        (j) => j.skills.includes('Kafka') || /kafka/i.test(j.title),
      ),
    ).toBe(true);
  });

  it('mặc định sắp xếp mới nhất, 8 tin Data đầu khớp thiết kế', () => {
    const top = filterJobs(index, { chips: ['data'] })
      .slice(0, 8)
      .map((j) => j.title);
    expect(top[0]).toBe('Senior Data Engineer (Spark/Airflow)');
    expect(top).toContain('Data Engineer Intern');
    expect(top).toHaveLength(8);
  });

  it('sắp xếp lương cao nhất', () => {
    const r = filterJobs(index, { sort: 'luong-cao' });
    for (let i = 1; i < 50; i++) expect(r[i - 1].salaryMax).toBeGreaterThanOrEqual(r[i].salaryMax);
  });
});

describe('phân trang', () => {
  it('a–b đúng', () => {
    expect(paginate(286, 1)).toMatchObject({ page: 1, pages: 36, from: 1, to: 8 });
    expect(paginate(286, 36)).toMatchObject({ page: 36, from: 281, to: 286 });
    expect(paginate(286, 99).page).toBe(36);
    expect(paginate(0, 1)).toMatchObject({ pages: 1, from: 0, to: 0 });
    expect(paginate(286, 1, 12)).toMatchObject({ pages: 24, to: 12 });
  });

  it('dãy số trang dạng 1 2 3 … N', () => {
    expect(pageList(1, 36)).toEqual([1, 2, 3, '…', 36]);
    expect(pageList(10, 36)).toEqual([1, '…', 9, 10, 11, '…', 36]);
    expect(pageList(36, 36)).toEqual([1, '…', 34, 35, 36]);
    expect(pageList(3, 4)).toEqual([1, 2, 3, 4]);
  });

  it('nhãn bộ lọc', () => {
    expect(filterLabel({ chips: ['data'] })).toBe('“Data”');
    expect(filterLabel({ q: 'react', chips: ['senior'] })).toBe('“react”, “Senior”');
  });
});

describe('trạng thái trên URL', () => {
  it('đọc và ghi không mất bộ lọc', () => {
    const s = {
      q: 'data engineer',
      city: 'Hà Nội',
      chips: ['senior', 'data'],
      sort: 'luong-cao',
      n: 24,
      page: 3,
      job: 'abc',
    };
    const back = readState(writeState(s));
    expect(back).toEqual({ ...s, chips: ['data', 'senior'] });
  });

  it('bỏ qua giá trị lạ và giữ mặc định gọn', () => {
    expect(writeState({})).toBe('');
    const s = readState('?chip=data,xyz,data&sort=abc&page=-2&city=Paris');
    expect(s).toEqual({
      q: '',
      city: '',
      chips: ['data'],
      sort: 'moi-nhat',
      n: 0,
      page: 1,
      job: '',
    });
  });
});

describe('số tin mỗi trang', () => {
  it('tự động lấp đủ hàng theo số cột', () => {
    expect(pageSizeFor(1)).toBe(8);
    expect(pageSizeFor(2)).toBe(8);
    expect(pageSizeFor(3)).toBe(9);
    expect(pageSizeFor(4)).toBe(8);
    expect(pageSizeFor(6)).toBe(12);
  });

  it('số người dùng chọn được làm tròn lên cho đủ hàng', () => {
    expect(pageSizeFor(4, 12)).toBe(12);
    expect(pageSizeFor(5, 24)).toBe(25);
    expect(pageSizeFor(1, 48)).toBe(48);
  });
});
