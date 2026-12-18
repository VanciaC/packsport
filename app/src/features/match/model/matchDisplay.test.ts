import { matchStatus, outcome, sideLabel, totals } from './matchDisplay';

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

describe('matchStatus', () => {
  const now = new Date('2026-12-01T12:00:00Z');

  test('validated, by the creator or by the delay', () => {
    expect(matchStatus({ validatedAt: '2026-12-01T10:00:00Z', score: [{}] }, now)).toEqual({
      label: 'Score définitif',
      tone: 'done',
    });
  });

  test('#349: the score waits for the opponent team’s answer, then the delay', () => {
    const waiting = { score: [{}], validatesAt: '2026-12-04T12:00:00Z' };
    expect(matchStatus({ ...waiting, scoreAnswerBy: '2026-12-02T12:00:00Z' }, now)).toEqual({
      label: 'Score à confirmer',
      tone: 'pending',
    });
    expect(matchStatus({ ...waiting, scoreAnswerBy: '2026-12-01T11:00:00Z' }, now).label).toBe(
      'Validation auto dans 72 h',
    );
  });

  test('the score first', () => {
    expect(matchStatus({ score: null, validatesAt: '2026-12-03T12:00:00Z' }, now).tone).toBe(
      'todo',
    );
  });

  test('no countdown while the score is contested (#297)', () => {
    expect(
      matchStatus({ score: [{}], scoreContest: {}, validatesAt: '2026-12-03T11:30:00Z' }, now),
    ).toEqual({ label: 'Score contesté', tone: 'contested' });
  });

  test('how long until it validates itself', () => {
    expect(matchStatus({ score: [{}], validatesAt: '2026-12-03T11:30:00Z' }, now)).toEqual({
      label: 'Validation auto dans 48 h',
      tone: 'pending',
    });
  });
});
