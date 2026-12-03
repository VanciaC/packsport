import {
  cardAtout,
  cardSubtitle,
  formatRating,
  gaugeRatio,
  HIDDEN_VALUE,
  statTotals,
} from './cardDisplay';

describe('formatRating', () => {
  test.each([
    [7.14, '7.1'],
    [7.15, '7.2'], // half up, even though 7.15 is 7.1499999... in binary
    [7.55, '7.6'],
    [8, '8.0'],
    [10, '10.0'],
    [1, '1.0'],
    [6.25, '6.3'],
  ])('%d shows as %s', (value, expected) => {
    expect(formatRating(value)).toBe(expected);
  });

  test('hides a value with too few raters', () => {
    expect(formatRating(null)).toBe(HIDDEN_VALUE);
    expect(formatRating(undefined)).toBe(HIDDEN_VALUE);
  });
});

describe('cardAtout', () => {
  test('shows the chosen title', () => {
    expect(cardAtout('  Mur défensif ')).toBe('Mur défensif');
  });

  test('hides the line until there is a title', () => {
    expect(cardAtout(null)).toBeNull();
    expect(cardAtout(undefined)).toBeNull();
    expect(cardAtout('   ')).toBeNull();
  });
});

describe('cardSubtitle', () => {
  test('the handle, then the position in French', () => {
    expect(cardSubtitle('Zizou#K7Q', 'MIDFIELDER')).toBe('@Zizou#K7Q · Milieu');
  });

  test('then the strong foot', () => {
    expect(cardSubtitle('Zizou#K7Q', 'MIDFIELDER', 'LEFT')).toBe(
      '@Zizou#K7Q · Milieu · Pied gauche',
    );
    expect(cardSubtitle('Zizou#K7Q', null, 'BOTH')).toBe('@Zizou#K7Q · Deux pieds');
  });

  test('either one alone', () => {
    expect(cardSubtitle('Zizou#K7Q', null)).toBe('@Zizou#K7Q');
    expect(cardSubtitle(null, 'GOALKEEPER')).toBe('Gardien');
  });
});

describe('statTotals', () => {
  test('goals and assists with their names and icons, in the API order', () => {
    expect(
      statTotals([
        { code: 'GOALS', total: 7 },
        { code: 'ASSISTS', total: 3 },
      ]),
    ).toEqual([
      { code: 'GOALS', label: 'Buts', icon: 'ball', total: 7 },
      { code: 'ASSISTS', label: 'Passes déc.', icon: 'boot', total: 3 },
    ]);
  });

  test('an unknown stat keeps its code, nothing without stats', () => {
    expect(statTotals([{ code: 'ACES' }])).toEqual([
      { code: 'ACES', label: 'ACES', icon: null, total: 0 },
    ]);
    expect(statTotals(null)).toEqual([]);
  });
});

describe('gaugeRatio', () => {
  it('fills the ring with the rating out of 10', () => {
    expect(gaugeRatio(4.8)).toBeCloseTo(0.48);
    expect(gaugeRatio(10)).toBe(1);
  });

  it('stays within the ring', () => {
    expect(gaugeRatio(12)).toBe(1);
    expect(gaugeRatio(-1)).toBe(0);
  });

  it('is empty while the rating is hidden', () => {
    expect(gaugeRatio(null)).toBe(0);
    expect(gaugeRatio(undefined)).toBe(0);
  });
});
