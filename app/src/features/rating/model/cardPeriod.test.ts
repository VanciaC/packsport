import { CARD_PERIODS, cardBasis, evolutionText, periodRange, signed } from './cardPeriod';

describe('CARD_PERIODS', () => {
  test('lists the periods of RG-18 and the last match, all time first', () => {
    expect(CARD_PERIODS.map((period) => period.value)).toEqual([
      'ALL_TIME',
      'SEASON',
      'LAST_30_DAYS',
      'LAST_MATCH',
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

  test('dates the last match, in Paris time', () => {
    // 23:30 UTC on 22 November is already the 23rd in Paris.
    expect(cardBasis(1, 'LAST_MATCH', '2026-11-22T23:30:00Z')).toBe(
      'Ton dernier match noté, le 23 nov.',
    );
    expect(cardBasis(0, 'LAST_MATCH', null)).toBe('Aucun match noté pour l’instant');
  });
});

describe('evolutionText', () => {
  test('over 30 days, with its sign', () => {
    expect(evolutionText(0.4, 'ALL_TIME')).toBe('+0.4 en 30 jours');
    expect(evolutionText(-1.5, 'SEASON')).toBe('−1.5 en 30 jours');
    expect(evolutionText(null, 'ALL_TIME')).toBe('Pas encore d’évolution sur 30 jours');
  });

  test('against the 30 days before for the last 30 days', () => {
    expect(evolutionText(1.2, 'LAST_30_DAYS')).toBe('+1.2 par rapport aux 30 jours d’avant');
    expect(evolutionText(null, 'LAST_30_DAYS')).toBe('Pas assez de notes les 30 jours d’avant');
  });

  test('against the previous match for the last match', () => {
    expect(evolutionText(2, 'LAST_MATCH')).toBe('+2.0 par rapport au match d’avant');
    expect(evolutionText(null, 'LAST_MATCH')).toBe('Pas de match d’avant à comparer');
  });
});

describe('signed', () => {
  test('always writes the sign, with a real minus', () => {
    expect(signed(1.44)).toBe('+1.4');
    expect(signed(-0.5)).toBe('−0.5');
    expect(signed(0.04)).toBe('0.0');
  });
});

describe('periodRange', () => {
  test('a season runs from the 1st of September to the 31st of August', () => {
    // Midnight in Paris on 1 September 2026 is 22:00 UTC the day before (summer time).
    expect(periodRange('SEASON', '2026-08-31T22:00:00Z')).toEqual({
      from: '1 sept. 2026',
      to: '31 août 2027',
    });
  });

  test('the last 30 days end today', () => {
    expect(
      periodRange('LAST_30_DAYS', '2026-11-01T10:00:00Z', new Date('2026-12-01T10:00:00Z')),
    ).toEqual({ from: '1 nov. 2026', to: '1 déc. 2026' });
  });

  test('the last match is one day', () => {
    expect(periodRange('LAST_MATCH', '2026-11-22T23:30:00Z')).toEqual({ on: '23 nov. 2026' });
  });

  test('nothing for all time or without a start', () => {
    expect(periodRange('ALL_TIME', '2026-08-31T22:00:00Z')).toBeNull();
    expect(periodRange('SEASON', null)).toBeNull();
  });
});
