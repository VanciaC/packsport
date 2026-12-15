import {
  filterCounts,
  filterDirection,
  filterMatches,
  filterOptions,
  groupByMonth,
  matchKind,
} from './matchHistory';

const win = {
  playedAt: '2026-12-04T18:00:00Z',
  mySide: 'A' as const,
  score: [{ sideA: 3, sideB: 1 }],
};
const loss = {
  playedAt: '2026-12-01T18:00:00Z',
  mySide: 'B' as const,
  score: [{ sideA: 3, sideB: 1 }],
};
const draw = {
  playedAt: '2026-11-20T18:00:00Z',
  mySide: 'A' as const,
  score: [{ sideA: 2, sideB: 2 }],
};
const pending = { playedAt: '2026-12-11T18:00:00Z', mySide: 'A' as const, score: [] };
const lastYear = {
  playedAt: '2025-06-10T18:00:00Z',
  mySide: 'A' as const,
  score: [{ sideA: 0, sideB: 1 }],
};
const now = new Date('2026-12-05T10:00:00Z');

describe('matchKind', () => {
  it('tells the result for the player, or that the score is missing', () => {
    expect(matchKind(win)).toBe('win');
    expect(matchKind(loss)).toBe('loss');
    expect(matchKind(draw)).toBe('draw');
    expect(matchKind(pending)).toBe('pending');
  });
});

describe('filterMatches', () => {
  const all = [pending, win, loss, draw];

  it('keeps everything with "all"', () => {
    expect(filterMatches(all, 'all')).toEqual(all);
  });

  it('keeps one kind, in order', () => {
    expect(filterMatches(all, 'win')).toEqual([win]);
    expect(filterMatches(all, 'pending')).toEqual([pending]);
  });

  it('counts each filter', () => {
    expect(filterCounts(all)).toEqual({ all: 4, pending: 1, win: 1, draw: 1, loss: 1 });
  });
});

describe('filterOptions', () => {
  it('offers the filters that keep a match, with their counts', () => {
    expect(filterOptions([win, win, loss])).toEqual([
      { value: 'all', label: 'Tous', detail: '3' },
      { value: 'win', label: 'Victoires', detail: '2' },
      { value: 'loss', label: 'Défaites', detail: '1' },
    ]);
  });

  it('keeps "Tous" without any match', () => {
    expect(filterOptions([])).toEqual([{ value: 'all', label: 'Tous', detail: '0' }]);
  });
});

describe('filterDirection', () => {
  it('follows the order of the filters', () => {
    expect(filterDirection('all', 'loss')).toBe(1);
    expect(filterDirection('loss', 'win')).toBe(-1);
  });
});

describe('groupByMonth', () => {
  it('groups by month, the latest first, with each month’s record', () => {
    const groups = groupByMonth([pending, win, loss, draw, lastYear], now);

    expect(groups.map((group) => group.label)).toEqual(['Décembre', 'Novembre', 'Juin 2025']);
    expect(groups[0]!.matches).toEqual([pending, win, loss]);
    expect(groups[0]!.record).toEqual({ win: 1, draw: 0, loss: 1 });
    expect(groups[1]!.record).toEqual({ win: 0, draw: 1, loss: 0 });
  });

  it('puts the matches without a date last', () => {
    const groups = groupByMonth([{ ...win, playedAt: null }, draw], now);

    expect(groups.map((group) => group.key)).toEqual(['2026-11', 'none']);
  });
});
