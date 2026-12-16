import type { HistoryEntry } from './cardHistory';
import type { RadarLine } from './myCard';
import {
  anonymousLine,
  bestIndexes,
  bestMatch,
  overallTrend,
  profileLines,
  recordLine,
  weakestIndexes,
} from './packCard';
import type { RecordSummary } from './record';

function line(name: string, value: number | null, shown = value !== null): RadarLine {
  return {
    code: name.toUpperCase(),
    name,
    short: name.slice(0, 3).toUpperCase(),
    value,
    rating: value,
    raterCount: shown ? 3 : 1,
    shown,
    selfValue: null,
    selfRating: null,
    gapRating: null,
    change: null,
  };
}

describe('overallTrend', () => {
  it('says what the rating is compared with, period by period', () => {
    expect(overallTrend(7, 0.34, 'ALL_TIME')).toEqual({
      change: '0.3',
      tone: 'up',
      legend: 'de mieux qu’il y a 30 jours',
      spoken: '0.3 de mieux qu’il y a 30 jours',
    });
    expect(overallTrend(7, -0.2, 'SEASON')).toMatchObject({
      change: '0.2',
      tone: 'down',
      legend: 'de moins qu’il y a 30 jours',
    });
    expect(overallTrend(7, 1.2, 'LAST_30_DAYS')?.legend).toBe('de mieux que les 30 jours d’avant');
    expect(overallTrend(7, 0.1, 'LAST_MATCH')?.legend).toBe('de mieux qu’au match d’avant');
    expect(overallTrend(7, 0.1, 'MATCH')?.legend).toBe('de mieux qu’au match d’avant');
  });

  it('is steady when the change rounds to 0.0', () => {
    expect(overallTrend(7, 0.04, 'ALL_TIME')).toMatchObject({ change: null, tone: 'steady' });
    expect(overallTrend(7, -0.04, 'LAST_MATCH')?.legend).toBe('Stable depuis le match d’avant');
  });

  it('says why there is nothing to compare, without a change', () => {
    expect(overallTrend(7, null, 'LAST_30_DAYS')).toMatchObject({
      change: null,
      tone: 'none',
      legend: 'Pas assez de notes les 30 jours d’avant',
    });
    expect(overallTrend(7, undefined, 'LAST_MATCH')?.legend).toBe(
      'Pas de match d’avant à comparer',
    );
  });

  it('is nothing without an overall rating', () => {
    expect(overallTrend(null, null, 'ALL_TIME')).toBeNull();
  });
});

describe('bestIndexes and weakestIndexes', () => {
  const lines = [
    line('Vitesse', 7.8),
    line('Frappe', 6.4),
    line('Défense', 6.1),
    line('Passe', 7.8),
  ];

  test('the highest and the lowest shown value, every one that shares it', () => {
    expect(bestIndexes(lines)).toEqual([0, 3]);
    expect(weakestIndexes(lines)).toEqual([2]);
  });

  test('a tie is what the card writes, not the raw value', () => {
    expect(bestIndexes([line('Vitesse', 5.84), line('Passe', 5.76), line('Frappe', 5.7)])).toEqual([
      0, 1,
    ]);
  });

  test('a hidden category is never picked (RG-09)', () => {
    const withHidden = [line('Vitesse', 9, false), line('Frappe', 6.4), line('Défense', null)];
    expect(bestIndexes(withHidden)).toEqual([1]);
    expect(weakestIndexes(withHidden)).toEqual([1]);
  });

  test('none while nothing is shown', () => {
    expect(bestIndexes([line('Vitesse', null)])).toEqual([]);
    expect(weakestIndexes([])).toEqual([]);
  });
});

describe('profileLines', () => {
  test('the strong point, then the one to work on, each on its line', () => {
    expect(profileLines([line('Vitesse', 7.8), line('Défense', 6.1), line('Passe', 6.9)])).toEqual([
      'Point fort : Vitesse',
      'À travailler : Défense',
    ]);
  });

  test('every tied category is named', () => {
    const tied = [line('Vitesse', 9), line('Frappe', 9), line('Défense', 8), line('Technique', 8)];
    expect(profileLines(tied)).toEqual([
      'Points forts : Vitesse, Frappe',
      'À travailler : Défense, Technique',
    ]);
  });

  test('the same rating everywhere: no strong point', () => {
    expect(profileLines([line('Vitesse', 5.8), line('Passe', 5.8), line('Tir', null)])).toEqual([
      'Profil équilibré : 5.8 partout',
    ]);
  });

  test('one category shown: the strong point alone', () => {
    expect(profileLines([line('Vitesse', 7.8), line('Défense', null)])).toEqual([
      'Point fort : Vitesse',
    ]);
  });

  test('nothing shown yet', () => {
    expect(profileLines([line('Vitesse', null)])).toEqual(['Pas encore assez de notes']);
  });
});

describe('recordLine', () => {
  const summary = (wins: number, draws: number, losses: number): RecordSummary => {
    const decided = wins + draws + losses;
    return {
      wins,
      draws,
      losses,
      decided,
      winRate: decided > 0 ? Math.round((wins / decided) * 100) : null,
      goalsPerMatch: null,
      assistsPerMatch: null,
    };
  };

  test('the win rate and the record', () => {
    expect(recordLine(summary(2, 1, 3))).toBe('33 % de victoires · 2 V · 1 N · 3 D');
  });

  test('no result yet', () => {
    expect(recordLine(summary(0, 0, 0))).toBe('Pas encore de résultat');
  });
});

describe('anonymousLine', () => {
  test('the raters who did not sign', () => {
    expect(anonymousLine(11, 3)).toBe('+ 8 votes anonymes');
    expect(anonymousLine(4, 3)).toBe('+ 1 vote anonyme');
  });

  test('none when everyone signed, or without raters', () => {
    expect(anonymousLine(3, 3)).toBeNull();
    expect(anonymousLine(undefined, 0)).toBeNull();
  });
});

describe('bestMatch', () => {
  const entry = (overrides: Partial<HistoryEntry>): HistoryEntry => ({
    matchId: 'm',
    playedAt: '2026-11-26T19:00:00Z',
    location: 'UrbanSoccer Lyon',
    overall: 7,
    locked: false,
    ...overrides,
  });

  test('the highest overall, with its day, place and rating', () => {
    expect(
      bestMatch([
        entry({ matchId: 'a', overall: 6.8, playedAt: '2026-11-12T19:00:00Z' }),
        entry({ matchId: 'b', overall: 7.94 }),
        entry({ matchId: 'c', overall: 7.1, playedAt: '2026-12-03T19:00:00Z' }),
      ]),
    ).toEqual({
      matchId: 'b',
      day: '26',
      month: 'nov',
      year: '2026',
      place: 'UrbanSoccer Lyon',
      chips: [],
      rating: '7.9',
      spoken:
        'Ton meilleur match : le 26 nov 2026, à UrbanSoccer Lyon, 7.9 de moyenne. Ouvre ta carte de ce match',
    });
  });

  test('what the player did, as chips: result and score, goals, assists, the title', () => {
    const best = bestMatch(
      [
        entry({
          side: 'B',
          score: [{ sideA: 3, sideB: 5 }],
          result: 'WIN',
          stats: [
            { code: 'GOALS', value: 2 },
            { code: 'ASSISTS', value: 1 },
          ],
          manOfTheMatch: true,
        }),
      ],
      'WOMAN',
    );
    expect(best?.chips).toEqual(['Victoire 5 – 3', '2 buts', '1 passe déc.', 'Femme du match']);
  });

  test('no chip for a stat at zero or a title not won', () => {
    const best = bestMatch([
      entry({
        result: 'DRAW',
        score: [{ sideA: 2, sideB: 2 }],
        stats: [{ code: 'GOALS', value: 0 }],
        manOfTheMatch: false,
      }),
    ]);
    expect(best?.chips).toEqual(['Nul 2 – 2']);
  });

  test('the year, so a December match read in January is clear', () => {
    const best = bestMatch([entry({ playedAt: '2026-12-31T23:30:00Z' })]);
    // Paris time: already the 1st of January.
    expect([best?.day, best?.month, best?.year]).toEqual(['1', 'janv', '2027']);
  });

  test('the latest one on a tie', () => {
    const best = bestMatch([
      entry({ matchId: 'old', overall: 7.5, playedAt: '2026-10-01T19:00:00Z' }),
      entry({ matchId: 'new', overall: 7.5, playedAt: '2026-11-01T19:00:00Z' }),
    ]);
    expect(best?.matchId).toBe('new');
  });

  test('a locked match (RG-04) or one without a rating does not count', () => {
    const best = bestMatch([
      entry({ matchId: 'locked', overall: 9, locked: true }),
      entry({ matchId: 'hidden', overall: null }),
      entry({ matchId: 'ok', overall: 6 }),
    ]);
    expect(best?.matchId).toBe('ok');
  });

  test('without a place: none, and the spoken line skips it', () => {
    const best = bestMatch([entry({ location: '  ' })]);
    expect(best?.place).toBeNull();
    expect(best?.spoken).toBe(
      'Ton meilleur match : le 26 nov 2026, 7.0 de moyenne. Ouvre ta carte de ce match',
    );
  });

  test('none when no match counts', () => {
    expect(bestMatch([])).toBeNull();
    expect(bestMatch([entry({ locked: true })])).toBeNull();
  });
});
