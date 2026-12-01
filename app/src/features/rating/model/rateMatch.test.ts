import {
  closesIn,
  deadline,
  FAIR_PLAY_START_VALUE,
  firstToRate,
  nextToRate,
  radarAverage,
  scoreLine,
  snapToScale,
  START_VALUE,
  startingScores,
  teamName,
  verdict,
} from './rateMatch';

const CATEGORIES = [
  { code: 'SPEED', inRadar: true },
  { code: 'PASSING', inRadar: true },
  { code: 'FAIR_PLAY', inRadar: false },
];

describe('startingScores', () => {
  it('starts radar categories at 6 and fair play at 7', () => {
    expect(startingScores(CATEGORIES)).toEqual({
      SPEED: START_VALUE,
      PASSING: START_VALUE,
      FAIR_PLAY: FAIR_PLAY_START_VALUE,
    });
  });

  it('prefills what the player already gave', () => {
    expect(startingScores(CATEGORIES, { SPEED: 8.5, PASSING: 4, FAIR_PLAY: 10 })).toEqual({
      SPEED: 8.5,
      PASSING: 4,
      FAIR_PLAY: 10,
    });
  });

  it('keeps the default for a category added since the rating was given', () => {
    expect(startingScores(CATEGORIES, { SPEED: 8 }).PASSING).toBe(START_VALUE);
  });
});

describe('snapToScale', () => {
  it('rounds to the half point and stays within 1..10', () => {
    expect(snapToScale(7.3)).toBe(7.5);
    expect(snapToScale(7.2)).toBe(7);
    expect(snapToScale(0)).toBe(1);
    expect(snapToScale(12)).toBe(10);
  });
});

describe('verdict', () => {
  it.each([
    [1, 'À la peine'],
    [3.5, 'En dessous'],
    [5, 'Correct'],
    [6.5, 'Solide'],
    [8, 'Très bon'],
    [9, 'Énorme'],
    [10, 'Énorme'],
  ])('%s reads "%s"', (value, expected) => {
    expect(verdict(value)).toBe(expected);
  });
});

describe('radarAverage', () => {
  it('leaves fair play out', () => {
    expect(radarAverage(CATEGORIES, { SPEED: 8, PASSING: 5, FAIR_PLAY: 1 })).toBe(6.5);
  });

  it('rounds to one decimal', () => {
    const three = [...CATEGORIES, { code: 'SHOOTING', inRadar: true }];
    expect(radarAverage(three, { SPEED: 7, PASSING: 7, SHOOTING: 6, FAIR_PLAY: 7 })).toBe(6.7);
  });
});

describe('nextToRate', () => {
  it('goes to the next teammate still to do', () => {
    expect(nextToRate(['rated', 'todo', 'todo'], 0)).toBe(1);
  });

  it('jumps over rated and skipped teammates, then wraps around', () => {
    expect(nextToRate(['todo', 'rated', 'skipped', 'todo'], 3)).toBe(0);
  });

  it('ends the flow when nobody is left', () => {
    expect(nextToRate(['rated', 'skipped', 'rated'], 1)).toBeNull();
  });
});

describe('firstToRate', () => {
  it('starts on the first teammate not rated yet', () => {
    expect(firstToRate(['rated', 'rated', 'todo'])).toBe(2);
  });

  it('starts on the first one when all are rated, to change a rating', () => {
    expect(firstToRate(['rated', 'rated'])).toBe(0);
  });
});

describe('closesIn', () => {
  const now = new Date('2026-12-01T10:00:00Z');

  it('counts whole hours', () => {
    expect(closesIn('2026-12-02T08:30:00Z', now)).toBe('Notes fermées dans 22 h');
  });

  it('counts minutes in the last hour', () => {
    expect(closesIn('2026-12-01T10:45:00Z', now)).toBe('Notes fermées dans 45 min');
  });

  it('never goes below zero', () => {
    expect(closesIn('2026-12-01T09:00:00Z', now)).toBe('Notes fermées dans 0 min');
  });
});

describe('scoreLine', () => {
  it('shows the player side first', () => {
    expect(scoreLine([{ mine: 5, other: 3 }])).toBe('5 – 3');
  });

  it('joins periods', () => {
    expect(
      scoreLine([
        { mine: 21, other: 18 },
        { mine: 19, other: 21 },
      ]),
    ).toBe('21 – 18 · 19 – 21');
  });
});

describe('teamName', () => {
  it('keeps a free name', () => {
    expect(teamName('Les Gones', true)).toBe('Les Gones');
  });

  it('gives a default name to each side', () => {
    expect(teamName(null, true)).toBe('Ton équipe');
    expect(teamName('  ', false)).toBe('Adversaires');
  });
});

describe('deadline', () => {
  const now = new Date('2026-12-01T12:00:00Z');

  test('hours left, calm', () => {
    expect(deadline('2026-12-04T11:30:00Z', now)).toEqual({
      left: '71 h',
      urgent: false,
      closed: false,
    });
  });

  test('under 12 h it is urgent, under an hour in minutes', () => {
    expect(deadline('2026-12-01T20:00:00Z', now).urgent).toBe(true);
    expect(deadline('2026-12-01T12:45:00Z', now)).toEqual({
      left: '45 min',
      urgent: true,
      closed: false,
    });
  });

  test('closed once the time is over', () => {
    expect(deadline('2026-12-01T11:00:00Z', now)).toEqual({
      left: '0 min',
      urgent: true,
      closed: true,
    });
  });
});
