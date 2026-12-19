import { declarationText } from './declarations';

describe('declarationText (#350)', () => {
  it('says the goals and assists declared', () => {
    expect(declarationText({ GOALS: 2, ASSISTS: 1 })).toBe('2 buts · 1 passe déc.');
    expect(declarationText({ GOALS: 1 })).toBe('1 but');
    expect(declarationText({ GOALS: 0, ASSISTS: 2 })).toBe('2 passes déc.');
    expect(declarationText({ GOALS: 0 })).toBe('Aucun but');
  });

  it('says what the player does not remember (#373)', () => {
    expect(declarationText({ GOALS: null, ASSISTS: null })).toBe('Ne sait plus');
    expect(declarationText({ GOALS: 2, ASSISTS: null })).toBe('2 buts · passes ?');
    expect(declarationText({ GOALS: null })).toBe('buts ?');
  });
});
