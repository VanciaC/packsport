import { CARD_PERIODS, cardBasis } from './cardPeriod';

describe('CARD_PERIODS', () => {
  test('lists the three periods of RG-18, all time first', () => {
    expect(CARD_PERIODS.map((period) => period.value)).toEqual([
      'ALL_TIME',
      'SEASON',
      'LAST_30_DAYS',
    ]);
  });
});

describe('cardBasis', () => {
  test('counts the matches of the period', () => {
    expect(cardBasis(23, 'ALL_TIME')).toBe('Calculée sur 23 matchs notés');
    expect(cardBasis(4, 'SEASON')).toBe('Calculée sur 4 matchs notés cette saison');
    expect(cardBasis(1, 'LAST_30_DAYS')).toBe('Calculée sur 1 match noté ces 30 derniers jours');
    expect(cardBasis(0, 'SEASON')).toBe('Calculée sur 0 match noté cette saison');
  });
});
