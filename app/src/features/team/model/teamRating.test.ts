import {
  criterionName,
  formatTeamScore,
  ratersText,
  sidesInOrder,
  startingTeamScores,
} from './teamRating';

describe('criterionName', () => {
  it('names the football criteria in French', () => {
    expect(criterionName('SPIRIT', 'Team spirit')).toBe('État d’esprit');
    expect(criterionName('COHESION')).toBe('Cohésion');
  });

  it('keeps the name of a criterion it does not know', () => {
    expect(criterionName('PRESSING', 'Pressing')).toBe('Pressing');
  });
});

describe('startingTeamScores', () => {
  const categories = [{ code: 'COHESION' }, { code: 'SPIRIT' }];

  it('starts from what was given, else from 6', () => {
    expect(startingTeamScores(categories, { COHESION: 8.5 })).toEqual({ COHESION: 8.5, SPIRIT: 6 });
    expect(startingTeamScores(categories, null)).toEqual({ COHESION: 6, SPIRIT: 6 });
  });

  it('brings a value back onto the scale', () => {
    expect(startingTeamScores(categories, { COHESION: 7.3, SPIRIT: 12 })).toEqual({
      COHESION: 7.5,
      SPIRIT: 10,
    });
  });
});

describe('sidesInOrder', () => {
  const sides = [{ side: 'A' as const }, { side: 'B' as const }];

  it('puts my side first', () => {
    expect(sidesInOrder(sides, 'B').map((s) => s.side)).toEqual(['B', 'A']);
    expect(sidesInOrder(sides, 'A').map((s) => s.side)).toEqual(['A', 'B']);
  });

  it('keeps A then B for someone who did not play', () => {
    expect(sidesInOrder([...sides].reverse(), null).map((s) => s.side)).toEqual(['A', 'B']);
  });
});

describe('formatTeamScore', () => {
  it('writes one decimal with a comma, a dash while hidden', () => {
    expect(formatTeamScore(7.25)).toBe('7,3');
    expect(formatTeamScore(8)).toBe('8,0');
    expect(formatTeamScore(null)).toBe('–');
  });
});

describe('ratersText', () => {
  it('counts the voters', () => {
    expect(ratersText(0)).toBe('Pas encore de vote');
    expect(ratersText(1)).toBe('1 votant');
    expect(ratersText(4)).toBe('4 votants');
  });
});
