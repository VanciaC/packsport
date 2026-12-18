import type { RadarLine } from './myCard';
import { lineTrend, radarHighlights } from './radarHighlights';

const line = (
  code: string,
  value: number | null,
  change: number | null,
  shown = true,
): RadarLine => ({
  code,
  name: code,
  short: code,
  value,
  rating: value,
  raterCount: shown ? 5 : 1,
  shown,
  selfValue: null,
  selfRating: null,
  gapRating: null,
  change,
});

describe('lineTrend (#360)', () => {
  it('up, down, or flat when it cannot be measured or barely moved', () => {
    expect(lineTrend(1.4)).toBe('up');
    expect(lineTrend(-0.5)).toBe('down');
    expect(lineTrend(0)).toBe('flat');
    expect(lineTrend(null)).toBe('flat');
  });
});

describe('radarHighlights (#360)', () => {
  const lines = [
    line('SPEED', 5.8, 1.4),
    line('PASS', 7.2, -0.3),
    line('SHOT', 6.9, 0.2),
    line('DEF', 4.1, -1.1),
    line('GK', 9, 2, false),
  ];

  it('the two best ratings shown are the strengths', () => {
    expect(radarHighlights(lines).strengths.map((h) => h.line.code)).toEqual(['PASS', 'SHOT']);
  });

  it('the biggest rises and falls, each with its branch', () => {
    const { rising, falling } = radarHighlights(lines);
    expect(rising.map((h) => [h.line.code, h.index])).toEqual([
      ['SPEED', 0],
      ['SHOT', 2],
    ]);
    expect(falling.map((h) => h.line.code)).toEqual(['DEF', 'PASS']);
  });

  it('nothing before three raters', () => {
    expect(radarHighlights([line('A', null, null, false), line('B', 6, 1, false)])).toEqual({
      strengths: [],
      rising: [],
      falling: [],
    });
  });
});
