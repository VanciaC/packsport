import {
  expressAverage,
  expressScores,
  matchStats,
  usualOverall,
  usualScores,
} from './expressRating';
import { FAIR_PLAY_START_VALUE, START_VALUE } from './rateMatch';

const CATEGORIES = [
  { code: 'SPEED', inRadar: true },
  { code: 'PASSING', inRadar: true },
  { code: 'FAIR_PLAY', inRadar: false },
];

describe('usualScores', () => {
  it('starts from the card values, brought onto the half-point scale', () => {
    expect(usualScores(CATEGORIES, { SPEED: 7.3, PASSING: 5.8, FAIR_PLAY: 8.9 })).toEqual({
      SPEED: 7.5,
      PASSING: 6,
      FAIR_PLAY: 9,
    });
  });

  it('starts a category the card does not show from the default', () => {
    expect(usualScores(CATEGORIES, { SPEED: 8 })).toEqual({
      SPEED: 8,
      PASSING: START_VALUE,
      FAIR_PLAY: FAIR_PLAY_START_VALUE,
    });
    expect(usualScores(CATEGORIES, null)).toEqual({
      SPEED: START_VALUE,
      PASSING: START_VALUE,
      FAIR_PLAY: FAIR_PLAY_START_VALUE,
    });
  });
});

describe('expressScores', () => {
  const usual = { SPEED: 8, PASSING: 5, FAIR_PLAY: 9 };

  it('"Comme d\'hab" keeps each category at its own value, not one flat value', () => {
    expect(expressScores(CATEGORIES, usual, 'usual')).toEqual(usual);
  });

  it('"Mieux" and "Moins bien" move each radar category one point', () => {
    expect(expressScores(CATEGORIES, usual, 'better')).toEqual({
      SPEED: 9,
      PASSING: 6,
      FAIR_PLAY: 9,
    });
    expect(expressScores(CATEGORIES, usual, 'worse')).toEqual({
      SPEED: 7,
      PASSING: 4,
      FAIR_PLAY: 9,
    });
  });

  it('never leaves the scale', () => {
    expect(expressScores(CATEGORIES, { SPEED: 10, PASSING: 1 }, 'better').SPEED).toBe(10);
    expect(expressScores(CATEGORIES, { SPEED: 10, PASSING: 1 }, 'worse').PASSING).toBe(1);
  });

  it('gives only values the API accepts: 1 to 10 by half points', () => {
    const scores = expressScores(CATEGORIES, { SPEED: 7.26, PASSING: 3.74 }, 'better');
    for (const value of Object.values(scores)) {
      expect(value * 2).toBe(Math.round(value * 2));
    }
  });
});

describe('expressAverage', () => {
  it('shows the radar mean each button gives, fair play left out', () => {
    const usual = { SPEED: 8, PASSING: 5, FAIR_PLAY: 2 };
    expect(expressAverage(CATEGORIES, usual, 'usual')).toBe(6.5);
    expect(expressAverage(CATEGORIES, usual, 'better')).toBe(7.5);
    expect(expressAverage(CATEGORIES, usual, 'worse')).toBe(5.5);
  });
});

describe('usualOverall', () => {
  it('is the radar mean of the card values', () => {
    expect(usualOverall(CATEGORIES, { SPEED: 8.1, PASSING: 6.6, FAIR_PLAY: 2 })).toBe(7.4);
  });

  it('is null until the card shows every radar category', () => {
    expect(usualOverall(CATEGORIES, { SPEED: 8 })).toBeNull();
    expect(usualOverall(CATEGORIES, undefined)).toBeNull();
  });
});

describe('matchStats', () => {
  it('reads goals and assists, a missing one counting zero', () => {
    expect(matchStats({ GOALS: 2, ASSISTS: 1 })).toEqual({ goals: 2, assists: 1 });
    expect(matchStats({ GOALS: 3 })).toEqual({ goals: 3, assists: 0 });
  });

  it('is null when nothing was entered', () => {
    expect(matchStats(null)).toBeNull();
    expect(matchStats(undefined)).toBeNull();
    expect(matchStats({})).toBeNull();
  });
});
