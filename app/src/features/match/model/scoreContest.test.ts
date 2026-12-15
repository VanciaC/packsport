import { goalsText, proposalProblem } from './scoreContest';

describe('score contest (#297)', () => {
  it('sends a whole score that differs from the one refused', () => {
    expect(proposalProblem({ a: 4, b: 3 }, { a: 4, b: 2 }, true)).toBeNull();
    expect(proposalProblem({ a: null, b: 3 }, { a: 4, b: 2 }, true)).toMatch('deux équipes');
  });

  it('says why the same score is not an answer', () => {
    expect(proposalProblem({ a: 4, b: 2 }, { a: 4, b: 2 }, true)).toMatch('enregistré');
    expect(proposalProblem({ a: 4, b: 2 }, { a: 4, b: 2 }, false)).toMatch('propose');
  });

  it('reads with the side of the player first', () => {
    expect(goalsText({ a: 4, b: 3 }, 'A')).toBe('4 – 3');
    expect(goalsText({ a: 4, b: 3 }, 'B')).toBe('3 – 4');
  });
});
