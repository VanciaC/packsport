import { declarationText, validationSummary } from './declarations';

describe('declarationText (#350)', () => {
  it('says the goals and assists declared', () => {
    expect(declarationText({ GOALS: 2, ASSISTS: 1 })).toBe('2 buts · 1 passe déc.');
    expect(declarationText({ GOALS: 1 })).toBe('1 but');
    expect(declarationText({ GOALS: 0, ASSISTS: 2 })).toBe('2 passes déc.');
    expect(declarationText({ GOALS: 0 })).toBe('Aucun but');
  });
});

describe('validationSummary (#350)', () => {
  it('counts the goals not shared out and the declarations waiting', () => {
    expect(
      validationSummary({
        score: { a: 6, b: 4 },
        playerStats: [{ stats: { GOALS: 2 } }, { stats: { GOALS: 1, ASSISTS: 1 } }],
        declarations: 2,
      }),
    ).toBe('3 buts sur 10 répartis · 2 déclarations en attente');
  });

  it('is nothing once everything is in, or before the score', () => {
    expect(
      validationSummary({
        score: { a: 1, b: 0 },
        playerStats: [{ stats: { GOALS: 1 } }],
        declarations: 0,
      }),
    ).toBeNull();
    expect(validationSummary({ score: null, playerStats: [], declarations: 3 })).toBeNull();
  });

  it('a single one in the singular', () => {
    expect(validationSummary({ score: { a: 1, b: 0 }, playerStats: [], declarations: 1 })).toBe(
      '0 but sur 1 répartis · 1 déclaration en attente',
    );
  });
});
