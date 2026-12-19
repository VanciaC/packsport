import {
  changedStats,
  scoreProblem,
  sideGoals,
  statBudget,
  statIcon,
  statMax,
  statLabel,
  statShortLabel,
  statsProblem,
  type StatLine,
} from './matchSheet';

const lines: StatLine[] = [
  { playerId: 'p1', side: 'A', stats: { GOALS: 2, ASSISTS: 1 } },
  { playerId: 'p2', side: 'A', stats: { GOALS: 1, ASSISTS: null } },
  { playerId: 'p3', side: 'B', stats: { GOALS: null, ASSISTS: null } },
];

describe('statLabel', () => {
  test('French names, the API’s for an unknown code', () => {
    expect(statLabel('GOALS')).toBe('Buts');
    expect(statLabel('ACES', 'Aces')).toBe('Aces');
  });
});

describe('scoreProblem', () => {
  test('both sides needed, zero allowed', () => {
    expect(scoreProblem({ a: 0, b: 0 })).toBeNull();
    expect(scoreProblem({ a: 3, b: null })).toBe('Indique les buts des deux équipes.');
  });
});

describe('statsProblem', () => {
  test('null when the side fits its score', () => {
    expect(sideGoals(lines, 'A')).toBe(3);
    expect(statsProblem(lines, 'A', { a: 3, b: 1 })).toBeNull();
  });

  test('the score first, not more than scored', () => {
    expect(statsProblem(lines, 'A', null)).toBe(
      'Enregistre d’abord le score : les stats viennent après.',
    );
    // #373: an assist alone is enough, goals are optional.
    const assistOnly: StatLine[] = [
      { playerId: 'p3', side: 'B', stats: { GOALS: null, ASSISTS: 1 } },
    ];
    expect(statsProblem(assistOnly, 'B', { a: 3, b: 1 })).toBeNull();
    expect(statsProblem(lines, 'A', { a: 2, b: 1 })).toBe(
      '3 buts pour tes joueurs, mais l’équipe n’en a marqué que 2.',
    );
  });
});

describe('a side filled in part', () => {
  test('players left empty are neither checked nor sent', () => {
    expect(statsProblem(lines, 'B', { a: 3, b: 1 })).toBeNull();
    expect(changedStats(lines, {}, 'B')).toEqual([]);
  });
});

describe('changedStats', () => {
  test('only the players whose stats changed, a blank stat sent as unknown (#373)', () => {
    expect(changedStats(lines, { p1: { GOALS: 2, ASSISTS: 1 } }, 'A')).toEqual([
      { playerId: 'p2', stats: { GOALS: 1, ASSISTS: null } },
    ]);
    // A missing stat and an unknown one are the same.
    expect(changedStats(lines, { p1: { GOALS: 2, ASSISTS: 1 }, p2: { GOALS: 1 } }, 'A')).toEqual(
      [],
    );
  });

  test('"Je sais plus" is sent, all unknown, once', () => {
    const forgotten: StatLine[] = [
      { playerId: 'p3', side: 'B', stats: { GOALS: null, ASSISTS: null }, filled: true },
    ];
    expect(changedStats(forgotten, {}, 'B')).toEqual([
      { playerId: 'p3', stats: { GOALS: null, ASSISTS: null } },
    ]);
    expect(changedStats(forgotten, { p3: { GOALS: null, ASSISTS: null } }, 'B')).toEqual([]);
  });
});

describe('goals and assists within the side score', () => {
  const line = (goals: number | null, assists: number | null): StatLine => ({
    playerId: 'p1',
    side: 'A',
    stats: { GOALS: goals, ASSISTS: assists },
  });

  test('a player cannot assist their own goal: 7 goals scored, 7 + 7 is refused, 4 + 3 fits', () => {
    expect(statsProblem([line(7, 7)], 'A', { a: 7, b: 0 })).toBe(
      'Un joueur a plus de buts et de passes que les 7 buts de l’équipe : on ne fait pas la passe de son propre but.',
    );
    expect(statsProblem([line(4, 3)], 'A', { a: 7, b: 0 })).toBeNull();
    expect(statsProblem([line(7, null)], 'A', { a: 7, b: 0 })).toBeNull();
  });

  test('a side cannot have more assists than goals scored', () => {
    const two: StatLine[] = [
      { playerId: 'p1', side: 'A', stats: { GOALS: 0, ASSISTS: 2 } },
      { playerId: 'p2', side: 'A', stats: { GOALS: 0, ASSISTS: 1 } },
    ];
    expect(statsProblem(two, 'A', { a: 2, b: 0 })).toBe(
      '3 passes décisives pour tes joueurs, mais l’équipe n’a marqué que 2 buts.',
    );
  });

  test('the + stops where the player’s other stat leaves room', () => {
    expect(statMax('GOALS', [line(null, 3)], 'p1', 7)).toBe(4);
    expect(statMax('ASSISTS', [line(4, null)], 'p1', 7)).toBe(3);
    expect(statMax('ASSISTS', [line(7, null)], 'p1', 7)).toBe(0);
  });

  test('and where the teammates’ assists, like their goals, leave room', () => {
    const side: StatLine[] = [
      { playerId: 'p1', side: 'A', stats: { GOALS: 0, ASSISTS: null } },
      { playerId: 'p2', side: 'A', stats: { GOALS: 1, ASSISTS: 3 } },
      { playerId: 'p3', side: 'B', stats: { GOALS: 0, ASSISTS: 5 } },
    ];
    // 4 scored, 3 assists already given by p2: 1 left (side B does not count).
    expect(statMax('ASSISTS', side, 'p1', 4)).toBe(1);
    // 1 goal already scored by p2: 3 left.
    expect(statMax('GOALS', side, 'p1', 4)).toBe(3);
  });

  test('never below zero, even with stats saved before a lower score', () => {
    expect(statMax('ASSISTS', [line(9, null)], 'p1', 7)).toBe(0);
  });

  test('other stats are not bounded by the score', () => {
    expect(statMax('ACES', [line(1, 1)], 'p1', 2)).toBe(99);
  });
});

describe('statBudget (#294)', () => {
  test('counts goals and assists given to the side against its score', () => {
    expect(statBudget(lines, 'A', 5)).toEqual([
      { code: 'GOALS', used: 3, total: 5 },
      { code: 'ASSISTS', used: 1, total: 5 },
    ]);
  });
});

describe('statIcon', () => {
  test('gives the known stats an icon', () => {
    expect(statIcon('GOALS')).toBe('ball');
    expect(statIcon('ASSISTS')).toBe('boot');
    expect(statIcon('SAVES')).toBeNull();
  });
});

describe('statShortLabel', () => {
  test('shortens the assists only', () => {
    expect(statShortLabel('ASSISTS')).toBe('P. déc.');
    expect(statShortLabel('GOALS')).toBe('Buts');
  });
});
