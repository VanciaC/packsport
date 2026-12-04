import {
  formLetter,
  goalDifference,
  managerCount,
  manages,
  recordLine,
  resultWord,
  roleLabel,
  sortRoster,
  splitByRole,
} from './teamPage';

test('a result reads as a letter in the form strip and a word elsewhere', () => {
  expect(['WIN', 'DRAW', 'LOSS'].map((r) => formLetter(r as 'WIN'))).toEqual(['V', 'N', 'D']);
  expect(resultWord('LOSS')).toBe('Défaite');
});

test('the record shows only once a match has a score', () => {
  expect(recordLine({ wins: 0, draws: 0, losses: 0 })).toBeNull();
  expect(recordLine({})).toBeNull();
  expect(recordLine({ wins: 3, draws: 1, losses: 2 })).toBe('3V · 1N · 2D');
});

test('the goal difference always shows its sign', () => {
  expect(goalDifference(7, 3)).toBe('+4');
  expect(goalDifference(1, 3)).toBe('−2');
  expect(goalDifference(2, 2)).toBe('0');
  expect(goalDifference()).toBe('0');
});

test('the roster lists the captain, managers, players, then guests, by name', () => {
  const roster = sortRoster([
    { playerId: '1', displayName: 'Zoé', role: 'MEMBER' as const },
    { playerId: '2', displayName: 'Karim', role: 'MEMBER' as const, guest: true },
    { playerId: '3', displayName: 'Hugo', role: 'MANAGER' as const },
    { playerId: '4', displayName: 'Émile', role: 'MEMBER' as const },
    { playerId: '5', displayName: 'Alice', role: 'MANAGER' as const },
    { playerId: '6', displayName: 'Yanis', role: 'CAPTAIN' as const },
  ]);

  expect(roster.map((member) => member.displayName)).toEqual([
    'Yanis',
    'Alice',
    'Hugo',
    'Émile',
    'Zoé',
    'Karim',
  ]);
});

test('the captain and the managers run the team; one captain, managers counted apart', () => {
  expect(manages('CAPTAIN')).toBe(true);
  expect(manages('MANAGER')).toBe(true);
  expect(manages('MEMBER')).toBe(false);
  expect(manages(undefined)).toBe(false);
  expect(roleLabel('MANAGER')).toBe('Responsable');
  expect(roleLabel(null)).toBe('Membre');
  expect(
    managerCount([
      { role: 'CAPTAIN' as const },
      { role: 'MANAGER' as const },
      { role: 'MEMBER' as const },
    ]),
  ).toBe(1);
});

describe('splitByRole', () => {
  it('puts the teams I captain or manage first, the ones I play in apart', () => {
    const teams = [
      { id: 'a', myRole: 'MEMBER' as const },
      { id: 'b', myRole: 'CAPTAIN' as const },
      { id: 'c', myRole: 'MANAGER' as const },
    ];
    const { managed, played } = splitByRole(teams);
    expect(managed.map((team) => team.id)).toEqual(['b', 'c']);
    expect(played.map((team) => team.id)).toEqual(['a']);
  });
});
