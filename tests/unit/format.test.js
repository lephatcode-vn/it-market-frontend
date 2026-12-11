import { describe, it, expect } from 'vitest';
import { timeAgo, timeAgoLong, formatNumber, formatSalary } from '../../shared/lib/format.js';

const now = new Date('2026-11-26T06:00:00+07:00').getTime();

describe('định dạng', () => {
  it('thời gian đăng theo ngày lịch Việt Nam', () => {
    expect(timeAgo('2026-11-26T05:30:00+07:00', now)).toBe('Vừa xong');
    expect(timeAgo('2026-11-26T04:00:00+07:00', now)).toBe('2 giờ');
    expect(timeAgo('2026-11-26T01:00:00+07:00', now)).toBe('5 giờ');
    expect(timeAgo('2026-11-25T08:00:00+07:00', now)).toBe('Hôm qua');
    expect(timeAgo('2026-11-24T05:00:00+07:00', now)).toBe('2 ngày');
    expect(timeAgo('2026-11-22T03:00:00+07:00', now)).toBe('4 ngày');
    expect(timeAgoLong('2026-11-24T05:00:00+07:00', now)).toBe('2 ngày trước');
  });

  it('số và lương', () => {
    expect(formatNumber(1842)).toBe('1.842');
    expect(formatSalary(35, 48)).toBe('35–48');
    expect(formatSalary(20, 20)).toBe('20');
  });
});
