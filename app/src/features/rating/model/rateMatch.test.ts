import {
  afterSave,
  closesIn,
  FAIR_PLAY_START_VALUE,
  firstToRate,
  initialStatus,
  matchOutcome,
  nextToRate,
  playedOn,
  radarAverage,
  sheetState,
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

describe('initialStatus', () => {
  it('starts from what the API remembers', () => {
    expect(initialStatus({ given: { SPEED: 7 } })).toBe('rated');
    expect(initialStatus({ skipped: true })).toBe('skipped');
    expect(initialStatus({ given: null, skipped: false })).toBe('todo');
  });

  it('an opponent not rated is optional, never to do', () => {
    expect(initialStatus({ given: null }, true)).toBe('optional');
    expect(initialStatus({ given: { SPEED: 7 } }, true)).toBe('rated');
    expect(initialStatus({ skipped: true }, true)).toBe('skipped');
  });

  it('a rating wins over a skip', () => {
    expect(initialStatus({ given: { SPEED: 7 }, skipped: true })).toBe('rated');
  });
});

describe('optional opponents', () => {
  it('are never waited for', () => {
    expect(nextToRate(['rated', 'rated', 'optional', 'optional'], 0)).toBeNull();
    expect(firstToRate(['rated', 'optional'])).toBe(0);
  });

  it('come after the last teammate, going through the squad', () => {
    expect(afterSave(['rated', 'rated', 'optional'], 1)).toBe(2);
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

describe('afterSave', () => {
  test('goes to the next teammate still to do', () => {
    expect(afterSave(['rated', 'todo', 'rated', 'todo'], 1)).toBe(3);
  });

  test('wraps around to a teammate still to do', () => {
    expect(afterSave(['todo', 'rated', 'rated'], 2)).toBe(0);
  });

  test('with everyone rated, goes on to the next teammate to change their ratings', () => {
    expect(afterSave(['rated', 'rated', 'skipped'], 0)).toBe(1);
  });

  test('with everyone rated, stays on the last teammate', () => {
    expect(afterSave(['rated', 'rated', 'rated'], 2)).toBeNull();
  });
});

describe('matchOutcome', () => {
  test('one period: the goals decide', () => {
    expect(matchOutcome([{ mine: 9, other: 1 }])).toBe('win');
    expect(matchOutcome([{ mine: 2, other: 4 }])).toBe('loss');
    expect(matchOutcome([{ mine: 3, other: 3 }])).toBe('draw');
  });

  test('several periods: the periods won decide, not the points', () => {
    expect(
      matchOutcome([
        { mine: 21, other: 10 },
        { mine: 19, other: 21 },
        { mine: 20, other: 22 },
      ]),
    ).toBe('loss');
    expect(
      matchOutcome([
        { mine: 21, other: 18 },
        { mine: 18, other: 21 },
      ]),
    ).toBe('draw');
  });

  test('a missing value counts as 0', () => {
    expect(matchOutcome([{ mine: 1 }])).toBe('win');
  });

  test('no score, no outcome', () => {
    expect(matchOutcome([])).toBeNull();
  });
});

describe('playedOn', () => {
  test('the day of the match, in French', () => {
    expect(playedOn('2026-11-19T19:30:00')).toMatch(/jeu\.? 19 nov/);
  });

  test('empty without a date', () => {
    expect(playedOn(undefined)).toBe('');
  });
});

describe('sheetState', () => {
  it('lets a first rating be validated as it is', () => {
    expect(sheetState(false, false, false)).toEqual({ locked: false, canValidate: true });
  });

  it('locks a validated rating until "Modifier"', () => {
    expect(sheetState(true, false, false)).toEqual({ locked: true, canValidate: false });
    expect(sheetState(true, false, true)).toEqual({ locked: true, canValidate: false });
  });

  it('waits for a change once unlocked', () => {
    expect(sheetState(true, true, false)).toEqual({ locked: false, canValidate: false });
    expect(sheetState(true, true, true)).toEqual({ locked: false, canValidate: true });
  });
});
