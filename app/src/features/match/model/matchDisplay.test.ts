import { outcome, sideLabel, totals } from './matchDisplay';

describe('sideLabel', () => {
  test('the side’s own name, else Équipe A or B', () => {
    expect(sideLabel('Les Rouges', 'A')).toBe('Les Rouges');
    expect(sideLabel(null, 'B')).toBe('Équipe B');
    expect(sideLabel('  ', 'A')).toBe('Équipe A');
  });
});

describe('totals and outcome', () => {
  test('adds the periods', () => {
    expect(totals([{ sideA: 3, sideB: 2 }])).toEqual({ a: 3, b: 2 });
    expect(totals(null)).toBeNull();
  });

  test('from the player’s side', () => {
    expect(outcome([{ sideA: 3, sideB: 2 }], 'A')).toBe('Victoire');
    expect(outcome([{ sideA: 3, sideB: 2 }], 'B')).toBe('Défaite');
    expect(outcome([{ sideA: 1, sideB: 1 }], 'B')).toBe('Nul');
    expect(outcome([{ sideA: 3, sideB: 2 }], null)).toBeNull();
    expect(outcome(null, 'A')).toBeNull();
  });
});
