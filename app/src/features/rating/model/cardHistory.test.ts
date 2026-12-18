import { HIDDEN_VALUE } from './cardDisplay';
import {
  changeText,
  historyCount,
  historyRow,
  historySummary,
  ratingChanges,
  type HistoryEntry,
} from './cardHistory';

const entry: HistoryEntry = {
  matchId: 'm1',
  playedAt: '2026-11-18T19:00:00Z',
  side: 'B',
  ownName: null,
  opponentName: 'Les Bleus',
  score: [{ sideA: 2, sideB: 3 }],
  result: 'WIN',
  overall: 7.4,
  locked: false,
};

describe('historyCount', () => {
  test('counts the matches over the period', () => {
    expect(historyCount(4, 'LAST_30_DAYS')).toBe('4 matchs sur 30 jours');
    expect(historyCount(1, 'SEASON')).toBe('1 match cette saison');
    expect(historyCount(12, 'ALL_TIME')).toBe('12 matchs joués');
    expect(historyCount(1, 'ALL_TIME')).toBe('1 match joué');
    expect(historyCount(0, 'ALL_TIME')).toBe('0 match joué');
  });
});

describe('historyRow', () => {
  test('puts the player side first and names the opponent', () => {
    const row = historyRow(entry);
    expect(row.date).toBe('18 nov.');
    expect(row.opponent).toBe('contre Les Bleus');
    expect(row.score).toBe('3 – 2');
    expect(row.result).toEqual({ label: 'Victoire', tone: 'win' });
    expect(row.rating).toBe('7.4');
    expect(row.spoken).toBe('18 nov., contre Les Bleus, Victoire, 3 – 2, note 7.4 sur 10');
  });

  test('a side without a free name gets the default one', () => {
    expect(historyRow({ ...entry, opponentName: null }).opponent).toBe('contre Équipe A');
    expect(historyRow({ ...entry, side: 'A', opponentName: ' ' }).opponent).toBe('contre Équipe B');
  });

  test('a hidden rating and a locked match show a dash', () => {
    expect(historyRow({ ...entry, overall: null }).rating).toBe(HIDDEN_VALUE);
    expect(historyRow({ ...entry, overall: null, raters: 3 }).spoken).toContain(
      'pas encore assez de notes',
    );
    const locked = historyRow({ ...entry, overall: null, locked: true });
    expect(locked.rating).toBe(HIDDEN_VALUE);
    expect(locked.locked).toBe(true);
    expect(locked.spoken).toContain('notes verrouillées');
  });

  test('a match without its rating says what it waits for (#343)', () => {
    const none = historyRow({ ...entry, overall: null, raters: 0 });
    expect(none.waiting).toBe('Pas encore de note');
    expect(none.hasCard).toBe(false);
    const one = historyRow({ ...entry, overall: null, raters: 1 });
    expect(one.waiting).toBe('1 votant sur 3');
    expect(one.hasCard).toBe(true);
    expect(one.spoken).toContain('en attente de notes, 1 votant sur 3');
    expect(historyRow({ ...entry, overall: null, raters: 2 }).waiting).toBe('2 votants sur 3');
    // Three raters, a criterion short of them.
    expect(historyRow({ ...entry, overall: null, raters: 3 }).waiting).toBe(
      'Pas encore assez de notes',
    );
  });

  test('a shown rating or a locked match waits for nothing', () => {
    const shown = historyRow({ ...entry, raters: 4 });
    expect(shown.waiting).toBeNull();
    expect(shown.hasCard).toBe(true);
    const locked = historyRow({ ...entry, overall: null, locked: true, raters: 0 });
    expect(locked.waiting).toBeNull();
    expect(locked.hasCard).toBe(false);
  });

  test('no score, no result', () => {
    const row = historyRow({ ...entry, score: [], result: null });
    expect(row.score).toBeNull();
    expect(row.result).toBeNull();
  });
});

describe('ratingChanges', () => {
  const at = (overall: number | null, locked = false): HistoryEntry => ({
    ...entry,
    overall,
    locked,
  });

  test('compares each match with the one rated before it', () => {
    // Latest first: 7.4 after 7.0 after 6.5.
    expect(ratingChanges([at(7.4), at(7.0), at(6.5)])).toEqual([0.4, 0.5, null]);
  });

  test('skips the hidden and locked ratings', () => {
    expect(ratingChanges([at(7.4), at(null), at(8.0, true), at(6.9)])).toEqual([
      0.5,
      null,
      null,
      null,
    ]);
  });

  test('writes the change', () => {
    expect(changeText(0.4)).toBe('+0.4 sur le match d’avant');
    expect(changeText(-1.2)).toBe('−1.2 sur le match d’avant');
    expect(changeText(null)).toBeNull();
  });
});

describe('historySummary', () => {
  const at = (overall: number | null, locked = false): HistoryEntry => ({
    ...entry,
    overall,
    locked,
  });

  test('counts every match, averages the shown ratings, oldest first for the bars', () => {
    expect(historySummary([at(8.0), at(null), at(6.5), at(7.0, true)])).toEqual({
      count: 4,
      average: 7.3,
      best: 8.0,
      ratings: [6.5, 8.0],
    });
  });

  test('no shown rating, no average', () => {
    expect(historySummary([at(null)])).toEqual({
      count: 1,
      average: null,
      best: null,
      ratings: [],
    });
    expect(historySummary([])).toEqual({ count: 0, average: null, best: null, ratings: [] });
  });
});
