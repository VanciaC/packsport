import { evolutionText, formatGap, hasSelfView, radarLines } from './myCard';

const card = {
  categories: [
    {
      code: 'SPEED',
      name: 'Speed',
      value: 7.75,
      rating: 7.8,
      change: 0.4,
      raterCount: 4,
      shown: true,
    },
    { code: 'DEFENDING', name: 'Defending', raterCount: 2, shown: false },
  ],
};

describe('radarLines', () => {
  test('follows the card, with French names', () => {
    const lines = radarLines(card);
    expect(lines.map((line) => [line.code, line.name, line.short])).toEqual([
      ['SPEED', 'Vitesse', 'VIT'],
      ['DEFENDING', 'Défense', 'DÉF'],
    ]);
    expect(lines[0]).toMatchObject({ value: 7.75, rating: 7.8, raterCount: 4, shown: true });
  });

  test('a category under three raters has no value and is not shown', () => {
    expect(radarLines(card)[1]).toMatchObject({ value: null, rating: null, shown: false });
  });

  test('adds the self view, matched by code', () => {
    const comparison = {
      categories: [
        { code: 'DEFENDING', selfValue: 6.5, selfRating: 6.5 },
        { code: 'SPEED', selfValue: 8.5, selfRating: 8.5, gapRating: 0.7 },
      ],
    };
    const [speed, defending] = radarLines(card, comparison);
    expect(speed).toMatchObject({ selfValue: 8.5, selfRating: 8.5, gapRating: 0.7 });
    expect(defending).toMatchObject({ selfValue: 6.5, gapRating: null });
  });

  test('without a comparison, every self value is null', () => {
    const lines = radarLines(card, null);
    expect(lines.every((line) => line.selfValue === null)).toBe(true);
    expect(hasSelfView(lines)).toBe(false);
  });

  test('one self value is enough to offer the self view', () => {
    const lines = radarLines(card, { categories: [{ code: 'SPEED', selfValue: 3 }] });
    expect(hasSelfView(lines)).toBe(true);
  });
});

describe('formatGap', () => {
  test.each([
    [1.4, '+1.4'],
    [-0.5, '−0.5'],
    [0, '0.0'],
    [-0.04, '0.0'],
  ])('%d shows as %s', (gap, expected) => {
    expect(formatGap(gap)).toBe(expected);
  });
});

describe('evolution over 30 days', () => {
  test('comes from the card', () => {
    const [speed, defending] = radarLines(card);
    expect(speed?.change).toBe(0.4);
    expect(defending?.change).toBeNull();
  });

  test('reads with its sign, or says there is none yet', () => {
    expect(evolutionText(0.4)).toBe('+0.4 en 30 jours');
    expect(evolutionText(-1.5)).toBe('−1.5 en 30 jours');
    expect(evolutionText(0)).toBe('0.0 en 30 jours');
    expect(evolutionText(null)).toBe('Pas encore d’évolution sur 30 jours');
  });
});
