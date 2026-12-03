import {
  dateTickIndices,
  progressChange,
  progressPoints,
  progressScale,
  progressSeries,
  progressText,
  toggleMetric,
  type ProgressEntry,
} from './progress';

const at = (
  overall: number | null,
  speed: number | null = overall,
  locked = false,
): ProgressEntry => ({
  overall,
  locked,
  categories: [
    { code: 'SPEED', rating: speed },
    { code: 'PASSING', rating: 5 },
  ],
});

describe('progressSeries', () => {
  test('oldest first, for the overall rating or one category', () => {
    // The history is latest first.
    const entries = [at(7.4, 8), at(6.8, 6.5), at(6.0, 7)];
    expect(progressSeries(entries, 'OVERALL')).toEqual([6.0, 6.8, 7.4]);
    expect(progressSeries(entries, 'SPEED')).toEqual([7, 6.5, 8]);
  });

  test('leaves out locked matches and hidden values', () => {
    const entries = [at(9, 9, true), at(null), at(6.8), at(6.0, null)];
    expect(progressSeries(entries, 'OVERALL')).toEqual([6.0, 6.8]);
    expect(progressSeries(entries, 'SPEED')).toEqual([6.8]);
  });

  test('an unknown category has no value', () => {
    expect(progressSeries([at(7)], 'AGILITY')).toEqual([]);
  });
});

describe('progressChange', () => {
  test('latest minus first, without float noise', () => {
    expect(progressChange([6.0, 6.8, 7.4])).toBe(1.4);
    expect(progressChange([7.3, 7.1])).toBe(-0.2);
  });

  test('none under two values', () => {
    expect(progressChange([7])).toBeNull();
    expect(progressChange([])).toBeNull();
  });
});

describe('progressText', () => {
  test('says over which span', () => {
    expect(progressText(0.6, 'LAST_30_DAYS')).toBe('+0.6 sur 30 jours');
    expect(progressText(-0.2, 'SEASON')).toBe('−0.2 depuis le début de la saison');
    expect(progressText(0, 'ALL_TIME')).toBe('0.0 depuis ton premier match noté');
    expect(progressText(null, 'ALL_TIME')).toBe('Deux matchs notés et ta courbe apparaît');
  });
});

describe('progressPoints', () => {
  const entries = [
    {
      playedAt: '2026-11-20T19:00:00Z',
      overall: 6.2,
      categories: [
        { code: 'SPEED', rating: 6 },
        { code: 'SHOOTING', rating: null },
      ],
    },
    { playedAt: '2026-11-13T19:00:00Z', locked: true, overall: null },
    {
      playedAt: '2026-11-06T19:00:00Z',
      overall: 5.1,
      categories: [
        { code: 'SPEED', rating: 5 },
        { code: 'SHOOTING', rating: 4.5 },
      ],
    },
  ];

  it('goes oldest first, without the locked match, with every metric asked for', () => {
    expect(progressPoints(entries, ['OVERALL', 'SPEED', 'SHOOTING'])).toEqual([
      {
        playedAt: '2026-11-06T19:00:00Z',
        values: { OVERALL: 5.1, SPEED: 5, SHOOTING: 4.5 },
      },
      {
        playedAt: '2026-11-20T19:00:00Z',
        values: { OVERALL: 6.2, SPEED: 6, SHOOTING: null },
      },
    ]);
  });

  it('leaves out a match where every metric asked for is hidden', () => {
    expect(progressPoints(entries, ['SHOOTING']).map((point) => point.playedAt)).toEqual([
      '2026-11-06T19:00:00Z',
    ]);
  });
});

describe('progressScale', () => {
  it('fits whole points around the values, a line every point', () => {
    expect(progressScale([5.1, 6.2, 7.4])).toEqual({ low: 4, high: 8, ticks: [4, 5, 6, 7, 8] });
  });

  it('is at least two points high, so a small change shows', () => {
    expect(progressScale([7.5, 7.5])).toEqual({ low: 7, high: 9, ticks: [7, 8, 9] });
  });

  it('stays within 0 to 10', () => {
    expect(progressScale([9.8, 10]).high).toBe(10);
    expect(progressScale([0.5]).low).toBe(0);
  });

  it('puts a line every two points over a wide range', () => {
    expect(progressScale([2.6, 5, 8.6])).toEqual({ low: 1, high: 9, ticks: [1, 3, 5, 7, 9] });
  });

  it('shows the whole scale without values', () => {
    expect(progressScale([]).ticks).toEqual([0, 2, 4, 6, 8, 10]);
  });
});

describe('dateTickIndices', () => {
  it('labels every match when there is room', () => {
    expect(dateTickIndices(4, 6)).toEqual([0, 1, 2, 3]);
  });

  it('spreads at most max labels, first and last included', () => {
    expect(dateTickIndices(10, 4)).toEqual([0, 3, 6, 9]);
  });

  it('labels the one match, or nothing', () => {
    expect(dateTickIndices(1, 5)).toEqual([0]);
    expect(dateTickIndices(0, 5)).toEqual([]);
  });
});

describe('toggleMetric', () => {
  const overall = { visible: ['OVERALL'], focus: 'OVERALL' };

  it('adds a hidden metric, which then leads', () => {
    expect(toggleMetric(overall, 'TECHNIQUE')).toEqual({
      visible: ['OVERALL', 'TECHNIQUE'],
      focus: 'TECHNIQUE',
    });
  });

  it('takes a shown one away, the lead going to the last one left', () => {
    const both = { visible: ['OVERALL', 'TECHNIQUE', 'SHOOTING'], focus: 'SHOOTING' };
    expect(toggleMetric(both, 'SHOOTING')).toEqual({
      visible: ['OVERALL', 'TECHNIQUE'],
      focus: 'TECHNIQUE',
    });
  });

  it('keeps the lead when another line goes', () => {
    const both = { visible: ['OVERALL', 'TECHNIQUE'], focus: 'TECHNIQUE' };
    expect(toggleMetric(both, 'OVERALL')).toEqual({ visible: ['TECHNIQUE'], focus: 'TECHNIQUE' });
  });

  it('takes the last line away too, leaving no lead', () => {
    expect(toggleMetric(overall, 'OVERALL')).toEqual({ visible: [], focus: null });
  });

  it('brings a line back on an empty chart, which then leads', () => {
    expect(toggleMetric({ visible: [], focus: null }, 'OVERALL')).toEqual(overall);
  });
});
