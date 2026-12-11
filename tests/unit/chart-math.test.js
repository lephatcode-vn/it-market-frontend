import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  niceCeil,
  salaryScale,
  salaryBars,
  salaryInsight,
  skillBars,
  trendLabel,
  bubbleRadius,
  linePoints,
  pathFrom,
  areaFrom,
} from '../../shared/lib/chart-math.js';

const salary = JSON.parse(readFileSync(new URL('../../data/salary.json', import.meta.url)));
const skills = JSON.parse(readFileSync(new URL('../../data/skills.json', import.meta.url)));

describe('biểu đồ lương', () => {
  it('thang đo tối thiểu 70 và làm tròn lên khi vượt', () => {
    expect(niceCeil(61)).toBe(70);
    expect(salaryScale([{ p75: 40 }])).toBe(70);
    expect(salaryScale([{ p75: 83 }])).toBe(90);
  });

  it('tọa độ cột và dải với bộ số mẫu', () => {
    const { max, bars } = salaryBars([{ bucket: '0', p25: 7, p50: 14, p75: 21 }], { height: 260 });
    expect(max).toBe(70);
    expect(bars[0]).toEqual({
      bucket: '0',
      median: 14,
      bandBottom: 26,
      bandHeight: 52,
      coreHeight: 52,
    });
  });

  it('dải luôn bao trung vị và nằm trong khung', () => {
    for (const f of salary.fields) {
      const { bars } = salaryBars(salary.cells[f.key]);
      for (const b of bars) {
        expect(b.bandBottom).toBeLessThanOrEqual(b.coreHeight);
        expect(b.bandBottom + b.bandHeight).toBeGreaterThanOrEqual(b.coreHeight);
        expect(b.bandBottom + b.bandHeight).toBeLessThanOrEqual(260);
      }
    }
  });

  it('nhận xét tự động theo mẫu câu', () => {
    const r = salaryInsight('Data', salary.cells.Data);
    expect(r.start).toBe(10);
    expect(r.five).toBe(30);
    expect(r.text).toBe(
      'Data: lương trung vị tăng khoảng 3,0 lần sau 5 năm kinh nghiệm (từ 10 lên 30 triệu). Khoảng lương rộng dần theo thâm niên.',
    );
  });
});

describe('kỹ năng và bản đồ', () => {
  it('thanh kỹ năng theo tỉ lệ với kỹ năng đứng đầu', () => {
    const rows = skillBars(skills.top8);
    expect(rows[0]).toMatchObject({ name: 'SQL', width: 100, trendText: '+6%', tone: 'up' });
    expect(rows.find((r) => r.name === 'LLM')).toMatchObject({
      width: 49,
      trendText: '+61%',
      tone: 'rising',
    });
    expect(rows.find((r) => r.name === 'Java')).toMatchObject({ trendText: '−4%', tone: 'down' });
    expect(trendLabel(0)).toBe('+0%');
  });

  it('bán kính bong bóng theo căn bậc hai', () => {
    expect(bubbleRadius(100, 100, 30)).toBe(30);
    expect(bubbleRadius(25, 100, 30)).toBe(15);
    expect(bubbleRadius(1, 10000, 30)).toBe(6);
    expect(bubbleRadius(0, 100)).toBe(0);
  });

  it('đường gấp khúc và vùng', () => {
    const pts = linePoints([1200, 1500, 1800], { width: 200, height: 100, min: 1200, max: 1800 });
    expect(pts).toEqual([
      { x: 0, y: 100 },
      { x: 100, y: 50 },
      { x: 200, y: 0 },
    ]);
    expect(pathFrom(pts)).toBe('M0 100 L100 50 L200 0');
    expect(areaFrom(pts, 100)).toBe('M0 100 L100 50 L200 0 L200 100 L0 100 Z');
  });
});
