import {
  changedStats,
  scoreProblem,
  sideGoals,
  statLabel,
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

  test('the score first, goals for everyone, not more than scored', () => {
    expect(statsProblem(lines, 'A', null)).toBe(
      'Enregistre d’abord le score : les stats viennent après.',
    );
    const assistOnly: StatLine[] = [
      { playerId: 'p3', side: 'B', stats: { GOALS: null, ASSISTS: 1 } },
    ];
    expect(statsProblem(assistOnly, 'B', { a: 3, b: 1 })).toBe(
      'Un joueur rempli a besoin de ses buts, même zéro.',
    );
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
  test('only the players whose stats changed, without blank assists', () => {
    expect(changedStats(lines, { p1: { GOALS: 2, ASSISTS: 1 } }, 'A')).toEqual([
      { playerId: 'p2', stats: { GOALS: 1 } },
    ]);
    expect(changedStats(lines, { p1: { GOALS: 2, ASSISTS: 1 }, p2: { GOALS: 1 } }, 'A')).toEqual(
      [],
    );
  });
});
