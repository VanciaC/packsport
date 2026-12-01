import { recordSummary } from './record';

describe('recordSummary', () => {
  test('the rate over decided matches, averages over matches played', () => {
    expect(
      recordSummary({
        record: { wins: 3, draws: 1, losses: 1 },
        matchesPlayed: 6,
        stats: [
          { code: 'GOALS', total: 7 },
          { code: 'ASSISTS', total: 2 },
        ],
      }),
    ).toEqual({
      wins: 3,
      draws: 1,
      losses: 1,
      decided: 5,
      winRate: 60,
      goalsPerMatch: 1.2,
      assistsPerMatch: 0.3,
    });
  });

  test('nothing to compute without matches', () => {
    expect(recordSummary({})).toEqual({
      wins: 0,
      draws: 0,
      losses: 0,
      decided: 0,
      winRate: null,
      goalsPerMatch: null,
      assistsPerMatch: null,
    });
  });
});
